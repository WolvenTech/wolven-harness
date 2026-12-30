import type { Dirent } from 'node:fs';
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathExists } from '../path-exists.js';
import type { AdrCollection } from './adr.js';
import { mapQuietInstallPaths } from './path-map.js';
import { renderQmdIndex, renderWolven } from './render-wolven.js';
import { SET_PATHS, SKILL_SETS, type SkillSet } from './skill-sets.js';
import type { Context, StepResult } from './types.js';

/** Relative path (posix, `/`-joined) of the one file `setup` must never create or edit. */
const AGENTS_MD = 'AGENTS.md';
const WOLVEN_MD = 'WOLVEN.md';
const QMD_INDEX = '.qmd/index.yml';

/**
 * Template files installed under a different name. why: npm drops every
 * `.gitignore` from a published tarball, so the template ships without the dot.
 */
export const INSTALLED_AS: Record<string, string> = {
  '.qmd/gitignore': '.qmd/.gitignore',
  'docs/maps/gitignore': 'docs/maps/.gitignore',
  '.wolven-harness/gitignore': '.gitignore',
};

/** True for installed files whose `docs/` and `.agents/` mentions a quiet install maps; hooks are not mapped. */
export function isQuietMapped(installed: string): boolean {
  return installed.startsWith('.agents/skills/') || installed.startsWith('.agents/rules/');
}

export function toPosix(relFsPath: string): string {
  return relFsPath.split(path.sep).join('/');
}

/** A template path and its installed path, both relative to their respective roots. */
export interface SelectedTemplateFile {
  source: string;
  installed: string;
}

/**
 * True when some ancestor directory component of `relPosix` (under `root`)
 * already exists as a non-directory (a file or a symlink), which would
 * block creating the target's parent directories.
 */
async function isBlockedByAncestor(root: string, relPosix: string): Promise<boolean> {
  const parts = relPosix.split('/');
  parts.pop(); // drop the filename itself; only directory components matter here
  let cur = root;
  for (const part of parts) {
    cur = path.join(cur, part);
    try {
      const st = await lstat(cur);
      if (!st.isDirectory()) return true;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw err;
    }
  }
  return false;
}

/** Recursively lists every regular file under `dir`, relative to `dir`, posix-joined. */
async function walkFiles(dir: string): Promise<string[]> {
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }

  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await walkFiles(full);
      files.push(...nested.map((n) => toPosix(path.join(entry.name, n))));
    } else if (entry.isFile()) {
      files.push(entry.name);
    }
    // invariant: a symlink in templatesDir is not a file to copy, so the walk skips it.
  }
  return files;
}

/** Selects template files using the same skill and set rules as `setup`. */
export async function selectTemplateFiles(
  templatesDir: string,
  skillFolders?: readonly string[],
  sets?: readonly SkillSet[],
  options: { skillsOnly?: boolean; quiet?: boolean } = {},
): Promise<SelectedTemplateFile[]> {
  const selected: SelectedTemplateFile[] = [];

  for (const relFsPath of await walkFiles(templatesDir)) {
    const source = toPosix(relFsPath);
    if (source === '.wolven-harness/gitignore' && !options.quiet) continue;
    const installed = options.quiet && source === WOLVEN_MD ? AGENTS_MD : (INSTALLED_AS[source] ?? source);

    if (options.skillsOnly === true && !installed.startsWith('.agents/skills/')) continue;
    const skillName = /^\.agents\/skills\/([^/]+)\//.exec(installed)?.[1];
    if (skillFolders !== undefined && skillName !== undefined && !skillFolders.includes(skillName)) continue;

    const unchosen =
      sets !== undefined &&
      SKILL_SETS.some((set) => !sets.includes(set) && SET_PATHS[set].some((p) => installed.startsWith(p)));
    if (unchosen) continue;

    selected.push({ source, installed });
  }

  return selected;
}

export type TemplateWriter = (file: string, content: string) => Promise<void>;

/**
 * Walks `ctx.templatesDir` and creates each template file at its matching
 * path under `ctx.root`, but only when that path (and every directory
 * component leading to it) is missing — an existing path, whatever it is,
 * is left byte-identical and reported under `skipped`. `AGENTS.md` is
 * hard-refused in the template manifest; quiet installs render their own
 * harness-owned `AGENTS.md` from `WOLVEN.md`. A template listed in `INSTALLED_AS` is written under its mapped name. `WOLVEN.md`'s content comes from `renderWolven(ctx)` rather
 * than being copied verbatim. When `skillFolders` is given, only those
 * skill folders under `.agents/skills/` are considered; the rest are neither
 * created nor reported. When `sets` is given, a template under a set's
 * `SET_PATHS` is skipped unless that set is chosen, and set-marked lines in
 * `WOLVEN.md` and `.qmd/index.yml` follow the same choice.
 * With `options.skillsOnly`, every template outside `.agents/skills/` is
 * left out, for the mode that runs outside a git top-level.
 */
export async function applyTemplates(
  ctx: Context,
  skillFolders?: readonly string[],
  sets?: readonly SkillSet[],
  options: {
    skillsOnly?: boolean;
    quiet?: boolean;
    write?: TemplateWriter;
    adrCollections?: readonly AdrCollection[];
  } = {},
): Promise<StepResult> {
  const created: string[] = [];
  const skipped: string[] = [];

  const templateFiles = await selectTemplateFiles(ctx.templatesDir, skillFolders, sets, options);

  if (options.quiet)
    templateFiles.sort((a, b) => Number(b.installed === '.gitignore') - Number(a.installed === '.gitignore'));
  const write = options.write ?? ((file, content) => writeFile(file, content, 'utf8'));

  for (const { source, installed: rel } of templateFiles) {
    if (source === AGENTS_MD) {
      // invariant: a template cannot replace client instructions; only the quiet router owns AGENTS.md.
      skipped.push(rel);
      continue;
    }

    const targetPath = path.join(ctx.root, ...rel.split('/'));

    if ((await isBlockedByAncestor(ctx.root, rel)) || (await pathExists(targetPath))) {
      skipped.push(rel);
      continue;
    }

    await mkdir(path.dirname(targetPath), { recursive: true });

    const raw = () => readFile(path.join(ctx.templatesDir, ...source.split('/')), 'utf8');
    const content =
      source === WOLVEN_MD
        ? await renderWolven(ctx, skillFolders, sets, options.quiet)
        : rel === QMD_INDEX
          ? renderQmdIndex(await raw(), sets, options.quiet, options.adrCollections ?? [])
          : await raw();

    const mapped = options.quiet && isQuietMapped(rel) ? mapQuietInstallPaths(content) : content;
    await write(targetPath, mapped);
    created.push(rel);
  }

  created.sort();
  skipped.sort();
  return { created, skipped };
}
