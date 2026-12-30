import { type Dirent, existsSync } from 'node:fs';
import { lstat, readdir, readFile, readlink } from 'node:fs/promises';
import path from 'node:path';
import { type KnownForms, readKnownForms, sha256, withoutQmdModels } from '../known-forms.js';
import { homeInsideRoot } from '../setup/config.js';
import { isKnownHarnessSkill, resolveTemplatesSkillsDir } from './legacy-skills.js';

const QMD_INDEX = '.qmd/index.yml';
const WIRING = 'wiring.json';

/** Every outcome `harness-init` records in `wiring.json`. */
const WIRING_OUTCOMES = new Set(['linked', 'merged', 'prefixed', 'skipped', 'unwired']);

/** The databases QMD writes beside its index, as the shipped `.qmd/.gitignore` lists them. */
const QMD_DATABASE = /^\.qmd\/(?:index\.sqlite|index\.yml\.lock\.sqlite|\.qmd-embed\.lock\.sqlite)[^/]*$/;

/** Folders reported whole, because their contents are never harness files and can be huge. */
const OPAQUE_FOLDERS = new Set(['.git', 'node_modules']);

/** A harness home, the repository root it serves, and the shipped forms to compare with. */
interface Place {
  home: string;
  root: string;
  known: KnownForms;
}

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
 * The paths the record `harness-init` writes after wiring says it linked, or
 * `undefined` when the text is anything but exactly that record.
 */
function recordedLinks(text: string): string[] | undefined {
  try {
    const record: unknown = JSON.parse(text);
    if (!hasExactKeys(record, ['entries']) || !Array.isArray(record.entries)) return undefined;
    const links: string[] = [];
    for (const entry of record.entries as unknown[]) {
      if (!hasExactKeys(entry, ['path', 'outcome'])) return undefined;
      const { path: at, outcome } = entry;
      if (typeof at !== 'string' || typeof outcome !== 'string' || !WIRING_OUTCOMES.has(outcome)) return undefined;
      if (outcome === 'linked') links.push(at);
    }
    return links;
  } catch {
    return undefined;
  }
}

/**
 * True when the text is a wiring record and one link it names really leads to something the harness shipped.
 * why: a project's file can have the same shape, and its own links can lead into a shared
 * home, so only a link to recognised harness content proves `harness-init` wrote the record.
 */
async function isWiringRecord(place: Place, text: string): Promise<boolean> {
  const { home, root } = place;
  for (const link of recordedLinks(text) ?? []) {
    const at = path.resolve(root, link);
    try {
      const target = homeInsideRoot(home, path.resolve(path.dirname(at), await readlink(at)));
      if (target === undefined || target === WIRING) continue;
      const { owned, kept } = await sortPath(place, target.split(path.sep).join('/'));
      if (owned.length > 0 && kept.length === 0) return true;
    } catch {
      // why: a path that is missing or not a symlink proves nothing, so the next one is tried.
    }
  }
  return false;
}

/** True when the file at `rel` under `home` has content the harness shipped or generated. */
async function isHarnessFile(place: Place, rel: string): Promise<boolean> {
  const { home, known } = place;
  // why: the databases have no fixed content, so they belong to whoever owns the index beside them.
  if (QMD_DATABASE.test(rel)) return isHarnessFile(place, QMD_INDEX);

  // why: a retired skill has no content hash in known-forms, so its frozen-manifest folder name is the identity.
  const retiredSkill = rel.match(/^\.agents\/skills\/([^/]+)\/SKILL\.md$/);
  if (
    retiredSkill &&
    isKnownHarnessSkill(retiredSkill[1]) &&
    !existsSync(path.join(resolveTemplatesSkillsDir(), retiredSkill[1]))
  ) {
    return true;
  }

  const forms = Object.hasOwn(known.forms, rel) ? known.forms[rel] : undefined;
  if (forms === undefined && rel !== WIRING) return false;

  let bytes: Buffer;
  try {
    bytes = await readFile(path.join(home, ...rel.split('/')));
  } catch {
    return false;
  }
  if (rel === WIRING) return isWiringRecord(place, bytes.toString('utf8'));
  if (forms?.includes(sha256(bytes))) return true;

  const bare = rel === QMD_INDEX ? withoutQmdModels(bytes) : undefined;
  return bare !== undefined && (forms?.includes(sha256(bare)) ?? false);
}

/** A `SortedFiles` with empty lists for whatever `part` leaves out. */
function sorted(part: Partial<SortedFiles> = {}): SortedFiles {
  return { owned: [], wholeFolders: [], kept: [], ...part };
}

/** Sorts each path under `home` and joins the results. */
async function sortPaths(place: Place, rels: readonly string[]): Promise<SortedFiles> {
  const all = sorted();
  for (const rel of rels) {
    const one = await sortPath(place, rel);
    all.owned.push(...one.owned);
    all.wholeFolders.push(...one.wholeFolders);
    all.kept.push(...one.kept);
  }
  return all;
}

/** Sorts one path under `home`, noting a folder when all of it is the harness's. */
async function sortPath(place: Place, rel: string): Promise<SortedFiles> {
  const full = path.join(place.home, ...rel.split('/'));
  let entries: Dirent[];
  try {
    const stat = await lstat(full);
    if (stat.isFile()) {
      return (await isHarnessFile(place, rel)) ? sorted({ owned: [full] }) : sorted({ kept: [full] });
    }
    if (!stat.isDirectory() || OPAQUE_FOLDERS.has(path.basename(full))) return sorted({ kept: [full] });
    entries = await readdir(full, { withFileTypes: true });
  } catch (error: unknown) {
    const missing = (error as NodeJS.ErrnoException).code === 'ENOENT';
    return sorted({ kept: missing ? [] : [full] });
  }

  const children = entries.filter((entry) => entry.name !== '.DS_Store').map((entry) => `${rel}/${entry.name}`);
  const folder = await sortPaths(place, children);
  return folder.owned.length > 0 && folder.kept.length === 0 ? { ...folder, wholeFolders: [full] } : folder;
}

/**
 * Sorts the given `/`-joined paths under a harness home by content.
 * hazard: a harness home can be a folder the project already used, so a file
 * the harness does not recognise, edited harness files included, is kept.
 */
export async function sortHarnessFiles(home: string, root: string, rels: readonly string[]): Promise<SortedFiles> {
  return sortPaths({ home, root, known: await readKnownForms() }, rels);
}
