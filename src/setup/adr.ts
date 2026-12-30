import { pathExists } from '../path-exists.js';

/** The profile ADR folder, always indexed by the shipped `.qmd/index.yml`. */
export const PROFILE_ADR_FOLDER = 'docs/adrs';

/** Common non-profile ADR folder names a consumer may already use, checked at the repo root and under `docs/`. */
const ADR_FOLDER_CANDIDATES = ['docs/adr', 'docs/decisions', 'adr', 'adrs', 'decision-records', 'decisions'] as const;

/** One detected client ADR folder to index beside the profile collection. */
export interface AdrCollection {
  /** A slug for the QMD collection name, unique and URL-safe. */
  name: string;
  /** The folder path, relative to the repo root, with a `./` prefix for QMD. */
  path: string;
}

/** A unique collection slug from the folder path: `docs/adr` -> `adr`, `decision-records` -> `decision-records`. */
function slugFor(folder: string): string {
  const base = folder.split('/').pop() ?? folder;
  return base.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
}

/**
 * Finds pre-existing client ADR folders (any of the common names, excluding
 * the profile `docs/adrs/`) so `setup` can index them in `.qmd/index.yml`
 * without moving or copying them. Returns them in a stable order.
 */
export async function detectAdrFolders(root: string): Promise<AdrCollection[]> {
  const found: AdrCollection[] = [];
  const seen = new Set<string>();

  for (const folder of ADR_FOLDER_CANDIDATES) {
    if (!(await pathExists(`${root}/${folder}`))) continue;

    let slug = slugFor(folder);
    let n = 2;
    while (seen.has(slug)) slug = `${slugFor(folder)}-${n++}`;
    seen.add(slug);
    found.push({ name: slug, path: `./${folder}` });
  }

  return found;
}
