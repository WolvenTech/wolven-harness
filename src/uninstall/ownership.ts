import type { Dirent } from 'node:fs';
import { lstat, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { type KnownForms, readKnownForms, sha256, withoutQmdModels } from '../known-forms.js';

const QMD_INDEX = '.qmd/index.yml';
const WIRING = 'wiring.json';

/** Every outcome `harness-init` records in `wiring.json`. */
const WIRING_OUTCOMES = new Set(['linked', 'merged', 'prefixed', 'skipped', 'unwired']);

/** The databases QMD writes beside its index, as the shipped `.qmd/.gitignore` lists them. */
const QMD_DATABASE = /^\.qmd\/(?:index\.sqlite|index\.yml\.lock\.sqlite|\.qmd-embed\.lock\.sqlite)[^/]*$/;

/** Folders reported whole, because their contents are never harness files and can be huge. */
const OPAQUE_FOLDERS = new Set(['.git', 'node_modules']);

/** Absolute paths in a harness folder, split by whether the harness wrote them. */
export interface SortedFiles {
  /** Harness files, one by one. */
  owned: string[];
  /** The outermost folders that hold harness files and nothing else. */
  wholeFolders: string[];
  /** Every other file, named one by one. */
  kept: string[];
}

/** True when `value` is an object with exactly the given keys. */
function hasExactKeys(value: unknown, keys: readonly string[]): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

/**
 * True when the text is exactly the record `harness-init` writes after wiring.
 * why: the record has no fixed bytes, so any extra field, unknown outcome or empty list keeps the file.
 */
function isWiringRecord(text: string): boolean {
  try {
    const record: unknown = JSON.parse(text);
    return (
      hasExactKeys(record, ['entries']) &&
      Array.isArray(record.entries) &&
      record.entries.length > 0 &&
      record.entries.every(
        (entry: unknown) =>
          hasExactKeys(entry, ['path', 'outcome']) &&
          typeof entry.path === 'string' &&
          typeof entry.outcome === 'string' &&
          WIRING_OUTCOMES.has(entry.outcome),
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
  // why: harness-init writes the record only to this folder, and its content alone proves no origin elsewhere.
  const maybeWiring = rel === WIRING && path.basename(home) === '.wolven-harness';
  if (forms === undefined && !maybeWiring) return false;

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(home, ...rel.split('/')));
  } catch {
    return false;
  }
  if (maybeWiring) return isWiringRecord(bytes.toString('utf8'));
  if (forms?.includes(sha256(bytes))) return true;

  const bare = rel === QMD_INDEX ? withoutQmdModels(bytes) : undefined;
  return bare !== undefined && (forms?.includes(sha256(bare)) ?? false);
}

/** A `SortedFiles` with empty lists for whatever `part` leaves out. */
function sorted(part: Partial<SortedFiles> = {}): SortedFiles {
  return { owned: [], wholeFolders: [], kept: [], ...part };
}

/** Sorts each path under `home` and joins the results. */
async function sortPaths(home: string, rels: readonly string[], known: KnownForms): Promise<SortedFiles> {
  const all = sorted();
  for (const rel of rels) {
    const one = await sortPath(home, rel, known);
    all.owned.push(...one.owned);
    all.wholeFolders.push(...one.wholeFolders);
    all.kept.push(...one.kept);
  }
  return all;
}

/** Sorts one path under `home`, noting a folder when all of it is the harness's. */
async function sortPath(home: string, rel: string, known: KnownForms): Promise<SortedFiles> {
  const full = path.join(home, ...rel.split('/'));
  let entries: Dirent[];
  try {
    const stat = await lstat(full);
    if (stat.isFile()) {
      return (await isHarnessFile(home, rel, known)) ? sorted({ owned: [full] }) : sorted({ kept: [full] });
    }
    if (!stat.isDirectory() || OPAQUE_FOLDERS.has(path.basename(full))) return sorted({ kept: [full] });
    entries = await readdir(full, { withFileTypes: true });
  } catch (error: unknown) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    return sorted({ kept: missing ? [] : [full] });
  }

  const children = entries.filter((entry) => entry.name !== '.DS_Store').map((entry) => `${rel}/${entry.name}`);
  const folder = await sortPaths(home, children, known);
  return folder.owned.length > 0 && folder.kept.length === 0 ? { ...folder, wholeFolders: [full] } : folder;
}

/**
 * Sorts the given `/`-joined paths under a harness home by content.
 * hazard: a harness home can be a folder the project already used, so a file
 * the harness does not recognise, edited harness files included, is kept.
 */
export async function sortHarnessFiles(home: string, rels: readonly string[]): Promise<SortedFiles> {
  return sortPaths(home, rels, await readKnownForms());
}
