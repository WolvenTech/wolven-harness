import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { execGit } from '../git.js';
import type { DoctorContext } from './index.js';

const MAX_TEXT_BYTES = 1024 * 1024;
const MAX_LISTING_BYTES = 256 * 1024 * 1024;
const MAX_WALK_FILES = 2000;
const MAX_WALK_DEPTH = 8;
const STAT_BATCH = 256;

/** The folder whose code is scored: `codeRepo` when set, else the open folder. */
export function projectRoot(ctx: DoctorContext): string {
  return ctx.config.codeRepo === undefined ? ctx.root : path.resolve(ctx.root, ctx.config.codeRepo);
}

const listings = new WeakMap<DoctorContext, Promise<string[] | undefined>>();

/** The listed files still in the working tree, links included, without opening any. */
async function presentFiles(cwd: string, files: string[]): Promise<string[]> {
  const present: string[] = [];
  // why: one stat per file at once would exhaust file handles in a large repository.
  for (let start = 0; start < files.length; start += STAT_BATCH) {
    const batch = files.slice(start, start + STAT_BATCH);
    const found = await Promise.all(
      batch.map((file) =>
        lstat(path.join(cwd, file)).then(
          () => true,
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

/** Tracked and unignored files of the project, listed once per run; `undefined` when git cannot list them. */
export function projectFiles(ctx: DoctorContext): Promise<string[] | undefined> {
  let listing = listings.get(ctx);
  if (listing === undefined) {
    listing = listFiles(projectRoot(ctx));
    listings.set(ctx, listing);
  }
  return listing;
}

/** True when a resolved path names a file that may hold credentials, so it must not be opened. */
function isSecretShaped(file: string): boolean {
  const segments = file.toLowerCase().split(path.sep);
  const base = segments.at(-1) ?? '';
  return (
    /^(\.env.*|\.npmrc|\.netrc|id_rsa.*|id_ed25519.*|.*\.(pem|key|p12|pfx|keystore))$/.test(base) ||
    segments.includes('.ssh') ||
    segments.includes('.aws') ||
    segments.some((segment, i) => segment === '.config' && segments[i + 1] === 'gcloud')
  );
}

/** A regular file that is not secret-shaped: its resolved path, and whether it is over the text limit. */
export async function safeFile(file: string): Promise<{ real: string; oversized: boolean } | undefined> {
  try {
    const real = await realpath(file);
    if (isSecretShaped(real)) return undefined;
    const info = await stat(real);
    return info.isFile() ? { real, oversized: info.size > MAX_TEXT_BYTES } : undefined;
  } catch {
    return undefined;
  }
}

/** The resolved path of a file that is safe to open, or `undefined`. */
export async function safeRealPath(file: string): Promise<string | undefined> {
  const found = await safeFile(file);
  return found === undefined || found.oversized ? undefined : found.real;
}

/** A text file's content, or `undefined` when it is missing, binary, oversized or secret-shaped. */
export async function readSafe(file: string): Promise<string | undefined> {
  const real = await safeRealPath(file);
  if (real === undefined) return undefined;
  try {
    const text = await readFile(real, 'utf8');
    return text.includes('\0') ? undefined : text;
  } catch {
    return undefined;
  }
}

/** Every file path under `dir`, following links once; empty when the folder is absent. */
export async function walk(dir: string): Promise<string[]> {
  const found: string[] = [];
  const visited = new Set<string>();

  async function visit(folder: string, depth: number): Promise<void> {
    if (depth > MAX_WALK_DEPTH || found.length >= MAX_WALK_FILES) return;
    try {
      const real = await realpath(folder);
      if (visited.has(real) || isSecretShaped(real)) return;
      visited.add(real);
      for (const name of (await readdir(folder)).sort()) {
        if (name === 'node_modules' || name === '.git') continue;
        const full = path.join(folder, name);
        const info = await stat(full).catch(() => undefined);
        if (info?.isDirectory()) await visit(full, depth + 1);
        else if (info?.isFile()) found.push(full);
      }
    } catch {
      // why: an absent or unreadable folder contributes no files.
    }
  }

  await visit(dir, 0);
  return found;
}
