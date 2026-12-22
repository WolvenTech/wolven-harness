import { lstat, readFile, readlink, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { execGit } from '../git.js';
import type { DoctorContext } from './index.js';

const MAX_TEXT_BYTES = 1024 * 1024;
const MAX_LISTING_BYTES = 256 * 1024 * 1024;
const STAT_BATCH = 256;
const MAX_LINK_HOPS = 40;

/** The folder whose code is scored: `codeRepo` when set, else the open folder. */
export function projectRoot(ctx: DoctorContext): string {
  return ctx.config.codeRepo === undefined ? ctx.root : path.resolve(ctx.root, ctx.config.codeRepo);
}

const listings = new WeakMap<DoctorContext, Map<string, Promise<string[] | undefined>>>();

/** The listed files still in the working tree, links included, without opening any. */
async function presentFiles(cwd: string, files: string[]): Promise<string[]> {
  const present: string[] = [];
  // why: one stat per file at once would exhaust file handles in a large repository.
  for (let start = 0; start < files.length; start += STAT_BATCH) {
    const batch = files.slice(start, start + STAT_BATCH);
    const found = await Promise.all(
      batch.map((file) =>
        lstat(path.join(cwd, file)).then(
          (info) => info.isFile() || info.isSymbolicLink(),
          () => false,
        ),
      ),
    );
    present.push(...batch.filter((_, index) => found[index]));
  }
  return present;
}

async function listFiles(cwd: string): Promise<string[] | undefined> {
  try {
    const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard'];
    const { stdout } = await execGit(cwd, args, MAX_LISTING_BYTES);
    return await presentFiles(cwd, [...new Set(stdout.split('\0').filter((file) => file !== ''))]);
  } catch {
    return undefined;
  }
}

/** Tracked and unignored files of `folder`, listed once per run; `undefined` when git cannot list them. */
export function folderFiles(ctx: DoctorContext, folder: string): Promise<string[] | undefined> {
  const cached = listings.get(ctx) ?? new Map<string, Promise<string[] | undefined>>();
  listings.set(ctx, cached);
  const listing = cached.get(folder) ?? listFiles(folder);
  cached.set(folder, listing);
  return listing;
}

export function projectFiles(ctx: DoctorContext): Promise<string[] | undefined> {
  return folderFiles(ctx, projectRoot(ctx));
}

/** True when a path names a file that may hold credentials, so it must not be opened. */
function isSecretShaped(file: string): boolean {
  const segments = file.toLowerCase().split(path.sep);
  const base = segments.at(-1) ?? '';
  return (
    /^(\.env.*|\.npmrc|\.netrc|id_rsa.*|id_ed25519.*|.*\.(pem|key|p12|pfx|keystore))$/s.test(base) ||
    segments.includes('.ssh') ||
    segments.includes('.aws') ||
    segments.some((segment, i) => segment === '.config' && segments[i + 1] === 'gcloud')
  );
}

/** True when `file`, or any link in its own chain, has a secret-shaped path, or the chain is too long to follow. */
async function hasSecretHop(file: string): Promise<boolean> {
  let hop = file;
  for (let count = 0; count <= MAX_LINK_HOPS; count++) {
    const parent = await realpath(path.dirname(hop));
    const entry = path.join(parent, path.basename(hop));
    if (isSecretShaped(hop) || isSecretShaped(entry)) return true;
    const target = await readlink(entry).catch(() => undefined);
    if (target === undefined) return false;
    // why: joining as text keeps `..`, which the file system applies after it follows a linked folder.
    hop = path.isAbsolute(target) ? target : `${parent}${path.sep}${target}`;
  }
  return true;
}

/** The resolved path of a file that is safe to open: regular, within the text limit, with no secret-shaped hop. */
async function safeRealPath(file: string): Promise<string | undefined> {
  try {
    const real = await realpath(file);
    if (isSecretShaped(real) || (await hasSecretHop(file))) return undefined;
    const info = await stat(real);
    return info.isFile() && info.size <= MAX_TEXT_BYTES ? real : undefined;
  } catch {
    return undefined;
  }
}

/** A text file's content, or `undefined` when it is missing, binary, oversized or secret-shaped. */
export async function readSafe(file: string): Promise<string | undefined> {
  const real = await safeRealPath(file);
  if (real === undefined) return undefined;
  try {
    const text = await readFile(real, 'utf8');
    return text.includes('\0') ? undefined : text.replace(/^\uFEFF/, '');
  } catch {
    return undefined;
  }
}
