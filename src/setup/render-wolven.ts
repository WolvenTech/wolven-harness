import type { Dirent } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { classifyFrontmatter, skillIdentity } from '../frontmatter.js';
import { mapQuietInstallPaths } from './path-map.js';
import { isSkillSet, type SkillSet } from './skill-sets.js';
import type { Context } from './types.js';

const SKILLS_TABLE_PLACEHOLDER = '{{skills_table}}';

interface SkillFrontmatter {
  name: string;
  description: string;
}

/**
 * Reads a `SKILL.md` file's frontmatter and returns its `name` and
 * `description` when both are non-empty strings. Missing file, missing
 * frontmatter, or missing fields all resolve to `undefined` rather than
 * throwing — a malformed skill folder is skipped, not fatal.
 */
async function readSkillFrontmatter(skillMdPath: string): Promise<SkillFrontmatter | undefined> {
  try {
    return parseSkillFrontmatter(await readFile(skillMdPath, 'utf8'));
  } catch {
    return undefined;
  }
}

/** The `name` and `description` a `SKILL.md` text declares, when both are non-empty strings. */
export function parseSkillFrontmatter(raw: string): SkillFrontmatter | undefined {
  const classified = classifyFrontmatter(raw);
  if (classified.kind !== 'ok') return undefined;
  const { name, description } = skillIdentity(classified.value);
  if (!name || !description) return undefined;

  return { name, description };
}

const SET_MARKER = /\s*(?:<!-- set:([a-z]+) -->|# set:([a-z]+))$/;

/**
 * Applies the set-marker rule: a line ending in `<!-- set:NAME -->` or
 * `# set:NAME` is written without the marker when NAME is in `sets` (or
 * `sets` is undefined, meaning every set), and dropped otherwise.
 */
export function applySetMarkers(text: string, sets?: readonly SkillSet[]): string {
  const out: string[] = [];
  for (const line of text.split('\n')) {
    const m = SET_MARKER.exec(line);
    const name = m?.[1] ?? m?.[2];
    if (m === null || name === undefined) {
      out.push(line);
    } else if (sets === undefined || (isSkillSet(name) && sets.includes(name))) {
      out.push(line.slice(0, m.index));
    }
  }
  return out.join('\n');
}

/** Folder basenames a repo commonly keeps ADR-shaped records in, besides `docs/adrs`. */
const ADR_FOLDER_NAMES = new Set(['adr', 'adrs', 'decisions']);

/** A folder basename holding 3- or 4-digit-numbered decision files. */
const NUMBERED_ADR = /^(?:adr-?)?\d{3,4}-.*\.md$/i;

/**
 * Detects pre-existing client ADR folders at the repository root (`adr`,
 * `adrs`, `decisions`, `docs/adr`, `docs/decisions`, or a `docs/` child of
 * numbered decision files), returning repo-root-relative posix paths. The
 * harness's own `docs/adrs` and the quiet `.wolven-harness/` home are skipped.
 */
export async function detectClientAdrFolders(root: string): Promise<string[]> {
  const found: string[] = [];
  const list = async (dir: string): Promise<import('node:fs').Dirent[]> => {
    try {
      return await readdir(dir, { withFileTypes: true });
    } catch {
      return [];
    }
  };

  const rootEntries = await list(root);
  for (const entry of rootEntries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    if (entry.name === 'docs') {
      for (const sub of await list(path.join(root, 'docs'))) {
        if (!sub.isDirectory()) continue;
        const rel = `docs/${sub.name}`;
        if (rel === 'docs/adrs') continue;
        const base = sub.name.toLowerCase();
        const numbered = (await list(path.join(root, 'docs', sub.name))).some(
          (f) => f.isFile() && NUMBERED_ADR.test(f.name),
        );
        if (ADR_FOLDER_NAMES.has(base) || numbered) found.push(rel);
      }
      continue;
    }
    if (ADR_FOLDER_NAMES.has(entry.name.toLowerCase())) {
      found.push(entry.name);
      continue;
    }
    const numbered = (await list(path.join(root, entry.name))).some((f) => f.isFile() && NUMBERED_ADR.test(f.name));
    if (numbered) found.push(entry.name);
  }

  return found.sort();
}

/** The YAML block adding one QMD collection per detected client ADR folder. */
function clientAdrCollections(folders: readonly string[], quiet: boolean): string {
  if (folders.length === 0) return '';
  const rows = folders.map((folder, i) => {
    const pathPrefix = quiet ? '..' : '.';
    return `  client-adrs-${i + 1}:\n    path: ${pathPrefix}/${folder}\n    pattern: "*.md"`;
  });
  return `${rows.join('\n')}\n`;
}

/**
 * Renders `.qmd/index.yml` from its template for setup, drift and known forms.
 * A quiet install indexes `./.wolven-harness/docs/...`, so a client `docs/` is never a collection.
 */
export function renderQmdIndex(
  template: string,
  sets?: readonly SkillSet[],
  quiet = false,
  clientAdrFolders: readonly string[] = [],
): string {
  const rendered = applySetMarkers(template, sets);
  const withClient =
    clientAdrFolders.length > 0 ? `${rendered.trimEnd()}\n${clientAdrCollections(clientAdrFolders, quiet)}` : rendered;
  return quiet ? withClient.replace(/^(\s*path: )\.\/docs\//gm, '$1./.wolven-harness/docs/') : withClient;
}

/**
 * Walks `templatesDir/.agents/skills/*` for each skill folder's
 * `SKILL.md`, and returns every skill's frontmatter. A new
 * skill folder is picked up automatically — no code change needed here.
 */
async function collectSkills(templatesDir: string, only?: readonly string[]): Promise<SkillFrontmatter[]> {
  const skillsDir = path.join(templatesDir, '.agents', 'skills');

  let entries: Dirent[];
  try {
    entries = await readdir(skillsDir, { withFileTypes: true });
  } catch {
    return [];
  }

  const skills: SkillFrontmatter[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (only !== undefined && !only.includes(entry.name)) continue;
    const fm = await readSkillFrontmatter(path.join(skillsDir, entry.name, 'SKILL.md'));
    if (fm) skills.push(fm);
  }

  return skills;
}

function renderSkillsTable(unsorted: readonly SkillFrontmatter[]): string {
  const skills = [...unsorted].sort((a, b) => a.name.localeCompare(b.name));
  const header = '| Skill | Description |\n| --- | --- |';
  const rows = skills.map((s) => `| ${s.name} | ${s.description} |`);
  return [header, ...rows].join('\n');
}

/**
 * Renders the `WOLVEN.md` template text with the given skills, for setup and known forms.
 * A quiet install gets only the marked block, with its paths under `.wolven-harness/`.
 */
export function renderRouter(
  template: string,
  skills: readonly SkillFrontmatter[],
  sets?: readonly SkillSet[],
  quiet = false,
): string {
  const rendered = applySetMarkers(template.split(SKILLS_TABLE_PLACEHOLDER).join(renderSkillsTable(skills)), sets);
  if (!quiet) return rendered;
  return mapQuietInstallPaths(rendered.slice(rendered.indexOf('<!-- wolven-harness:start -->'))).replaceAll(
    '`.harness-score.json`',
    '`.wolven-harness/.harness-score.json`',
  );
}

/**
 * Renders `WOLVEN.md` from `ctx.templatesDir/WOLVEN.md`: builds a skills
 * table from every installed skill's `SKILL.md` frontmatter under the same
 * templates dir (each skill folder under `.agents/skills`), and substitutes
 * it for the `{{skills_table}}` placeholder. When `only` is given, the
 * table lists just those skill folders.
 */
export async function renderWolven(
  ctx: Context,
  only?: readonly string[],
  sets?: readonly SkillSet[],
  quiet = false,
): Promise<string> {
  const templatePath = path.join(ctx.templatesDir, 'WOLVEN.md');
  const template = await readFile(templatePath, 'utf8');

  return renderRouter(template, await collectSkills(ctx.templatesDir, only), sets, quiet);
}

/**
 * Renders the marked block (`<!-- wolven-harness:start -->` …
 * `<!-- wolven-harness:end -->`) for the root `AGENTS.md`, with quiet-install
 * paths mapped under `.wolven-harness/`. This is the Layer 1 router + skills
 * table read inline, kept well under the 32 KiB project-doc cap.
 */
export async function renderAgentsBlock(
  ctx: Context,
  only?: readonly string[],
  sets?: readonly SkillSet[],
): Promise<string> {
  return renderWolven(ctx, only, sets, true);
}
