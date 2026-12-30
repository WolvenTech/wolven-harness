import type { Dirent } from 'node:fs';
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathExists } from '../path-exists.js';
import { mapQuietInstallPaths } from './path-map.js';
import { detectClientAdrFolders, renderQmdIndex, renderWolven } from './render-wolven.js';
import { SET_PATHS, SKILL_SETS, type SkillSet } from './skill-sets.js';
import type { Context, StepResult } from './types.js';
import { SetupError } from './types.js';

/** Relative path (posix, `/`-joined) of the one file `setup` must never create or edit. */
const AGENTS_MD = 'AGENTS.md';
const WOLVEN_MD = 'WOLVEN.md';
const QMD_INDEX = '.qmd/index.yml';

export const AGENTS_BLOCK_START = '<!-- wolven-harness:start -->';
export const AGENTS_BLOCK_END = '<!-- wolven-harness:end -->';

/** Char offsets of every line that (trimmed) equals `marker`. */
function markerLineOffsets(text: string, marker: string): number[] {
  const offsets: number[] = [];
  let pos = 0;
  for (const line of text.split('\n')) {
    if (line.trim() === marker) offsets.push(pos);
    pos += line.length + 1;
  }
  return offsets;
}

/**
 * Inserts or updates `block` (the marked harness block, markers included)
 * inside `text`, preserving every byte outside the marker pair. A file with
 * no markers gets the block appended; a file with exactly one paired start
 * before end gets the block swapped in place. Unpaired, reversed, or
 * duplicated markers throw `SetupError` and change nothing.
 */
export function upsertAgentsBlock(text: string, block: string): string {
  const canonical = `${block.trimEnd()}\n`;
  const starts = markerLineOffsets(text, AGENTS_BLOCK_START);
  const ends = markerLineOffsets(text, AGENTS_BLOCK_END);

  if (starts.length === 0 && ends.length === 0) {
    if (text === '') return canonical;
    const sep = text.endsWith('\n') ? '\n' : '\n\n';
    return `${text}${sep}${canonical}`;
  }

  if (starts.length !== 1 || ends.length !== 1 || starts[0] > ends[0]) {
    throw new SetupError(
      'AGENTS.md has unpaired, reversed, or duplicated wolven-harness markers; setup left it untouched.',
      'Keep exactly one "<!-- wolven-harness:start -->" before one "<!-- wolven-harness:end -->".',
    );
  }

  const endLineEnd = text.indexOf('\n', ends[0]);
  const endOffset = endLineEnd === -1 ? text.length : endLineEnd + 1;
  return `${text.slice(0, starts[0])}${canonical}${text.slice(endOffset)}`;
}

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
 * Inserts or updates the marked harness block in root `AGENTS.md` via
 * `upsertAgentsBlock`. A missing `AGENTS.md` is created with just the block;
 * a file whose markers are unpaired, reversed, or duplicated throws and is
 * left byte-identical.
 */
export async function applyAgentsBlock(
  ctx: Context,
  block: string,
  write: TemplateWriter = (file, content) => writeFile(file, content, 'utf8'),
): Promise<StepResult> {
  const full = path.join(ctx.root, AGENTS_MD);
  let existing = '';
  try {
    existing = await readFile(full, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }
  const next = upsertAgentsBlock(existing, block);
  if (next === existing) return { created: [], skipped: [AGENTS_MD] };
  await write(full, next);
  return { created: [AGENTS_MD], skipped: [] };
}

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
  options: { skillsOnly?: boolean; quiet?: boolean; write?: TemplateWriter } = {},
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
          ? renderQmdIndex(await raw(), sets, options.quiet, await detectClientAdrFolders(ctx.io.cwd))
          : await raw();

    const mapped = options.quiet && isQuietMapped(rel) ? mapQuietInstallPaths(content) : content;
    await write(targetPath, mapped);
    created.push(rel);
  }

  created.sort();
  skipped.sort();
  return { created, skipped };
}
