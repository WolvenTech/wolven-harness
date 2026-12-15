import type { Dirent } from 'node:fs';
import { lstat, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { type KnownForms, readKnownForms, sha256, withoutQmdModels } from '../known-forms.js';

const QMD_INDEX = '.qmd/index.yml';
const BLOCK_START = '<!-- wolven-harness:start -->';
const BLOCK_END = '<!-- wolven-harness:end -->';

/** The databases QMD writes beside its index, as the shipped `.qmd/.gitignore` lists them. */
const QMD_DATABASE = /^\.qmd\/(?:index\.sqlite|index\.yml\.lock\.sqlite|\.qmd-embed\.lock\.sqlite)[^/]*$/;

/** Folders reported whole, because their contents are never harness files and can be huge. */
const OPAQUE_FOLDERS = new Set(['.git', 'node_modules']);

/** Absolute paths in a harness folder, split by whether the harness wrote them. */
export interface SortedFiles {
  /** Harness files, or a folder when everything in it is the harness's. */
  owned: string[];
  /** Every other file, named one by one. */
  kept: string[];
}

/** True when the quiet router file is the harness block and nothing else. */
function isQuietRouter(text: string): boolean {
  const body = text.trim();
  return (
    body.startsWith(BLOCK_START) &&
    body.endsWith(BLOCK_END) &&
    body.indexOf(BLOCK_START, 1) === -1 &&
    body.indexOf(BLOCK_END) === body.length - BLOCK_END.length
  );
}

/** True when the text has the shape of the record `harness-init` writes after wiring. */
function isWiringRecord(text: string): boolean {
  try {
    const record = JSON.parse(text) as { entries?: unknown } | null;
    return (
      Array.isArray(record?.entries) &&
      record.entries.every(
        (entry: { path?: unknown; outcome?: unknown } | null) =>
          typeof entry?.path === 'string' && typeof entry.outcome === 'string',
      )
    );
  } catch {
    return false;
  }
}

/** True when the file at `rel` under `home` has content the harness shipped or generated. */
async function isHarnessFile(home: string, rel: string, known: KnownForms): Promise<boolean> {
  // why: the databases have no fixed content, so they belong to whoever owns the index beside them.
  if (QMD_DATABASE.test(rel)) return isHarnessFile(home, QMD_INDEX, known);

  const forms = Object.hasOwn(known.forms, rel) ? known.forms[rel] : undefined;
  if (forms === undefined && rel !== 'AGENTS.md' && rel !== 'wiring.json') return false;

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(home, ...rel.split('/')));
  } catch {
    return false;
  }
  if (rel === 'AGENTS.md') return isQuietRouter(bytes.toString('utf8'));
  if (rel === 'wiring.json') return isWiringRecord(bytes.toString('utf8'));
  if (forms?.includes(sha256(bytes))) return true;

  const bare = rel === QMD_INDEX ? withoutQmdModels(bytes) : undefined;
  return bare !== undefined && (forms?.includes(sha256(bare)) ?? false);
}

/** Sorts one path under `home`, folding a folder into one entry when all of it is the harness's. */
async function sortPath(home: string, rel: string, known: KnownForms): Promise<SortedFiles> {
  const full = path.join(home, ...rel.split('/'));
  let entries: Dirent[];
  try {
    const stat = await lstat(full);
    if (stat.isFile()) {
      return (await isHarnessFile(home, rel, known)) ? { owned: [full], kept: [] } : { owned: [], kept: [full] };
    }
    if (!stat.isDirectory() || OPAQUE_FOLDERS.has(path.basename(full))) return { owned: [], kept: [full] };
    entries = await readdir(full, { withFileTypes: true });
  } catch (error: unknown) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    return { owned: [], kept: missing ? [] : [full] };
  }

  const sorted: SortedFiles = { owned: [], kept: [] };
  for (const entry of entries) {
    if (entry.name === '.DS_Store') continue;
    const child = await sortPath(home, `${rel}/${entry.name}`, known);
    sorted.owned.push(...child.owned);
    sorted.kept.push(...child.kept);
  }
  // invariant: a folder is listed for deletion only when nothing inside it is kept.
  return sorted.owned.length > 0 && sorted.kept.length === 0 ? { owned: [full], kept: [] } : sorted;
}

/**
 * Sorts the given `/`-joined paths under a harness home by content.
 * hazard: a harness home can be a folder the project already used, so a file
 * the harness does not recognise, edited harness files included, is kept.
 */
export async function sortHarnessFiles(home: string, rels: readonly string[]): Promise<SortedFiles> {
  const known = await readKnownForms();
  const sorted: SortedFiles = { owned: [], kept: [] };
  for (const rel of rels) {
    const { owned, kept } = await sortPath(home, rel, known);
    sorted.owned.push(...owned);
    sorted.kept.push(...kept);
  }
  return sorted;
}
