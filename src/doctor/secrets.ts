import { realpath } from 'node:fs/promises';
import path from 'node:path';
import { folderFiles, projectRoot } from './files.js';
import type { DoctorContext } from './index.js';
import type { DoctorFinding } from './report.js';

/** True when the file name alone marks an env file that holds real values. */
export function isEnvFile(file: string): boolean {
  const base = path.posix.basename(file).toLowerCase();
  // why: `.env.example` is the one example name the shipped secret guard lets an agent read.
  return (base === '.env' || base.startsWith('.env.')) && base !== '.env.example';
}

/** An env file name whose ending is one or two plain words, such as `.env.development.local`. */
const PLAIN_ENV_NAME = /^\.env(\.[a-z][a-z_-]{0,14}){0,2}$/i;

/** A path on one line with key-like parts removed, so a file name cannot forge output or leak a key. */
function printable(file: string): string {
  const folders = file.split('/');
  const name = folders.pop() ?? '';
  const shown = folders.map((folder) => (folder.length >= 20 && /\p{N}/u.test(folder) ? '[redacted]' : folder));
  return [...shown, PLAIN_ENV_NAME.test(name) ? name : '.env.[redacted]']
    .join('/')
    .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '?');
}

/**
 * Env files git does not ignore in the open folder, the project and the harness home, each once, as paths
 * from the open folder. A folder git cannot list is skipped.
 */
export async function unignoredEnvFiles(ctx: DoctorContext): Promise<string[]> {
  const found = new Map<string, string>();
  for (const folder of new Set([ctx.root, projectRoot(ctx), ctx.harnessHome])) {
    for (const file of (await folderFiles(ctx, folder)) ?? []) {
      if (!isEnvFile(file)) continue;
      const full = path.resolve(folder, file);
      // why: only the folder is resolved, so linked folders name one entry and a dangling env link still counts.
      const parent = await realpath(path.dirname(full)).catch(() => path.dirname(full));
      const entry = path.join(parent, path.basename(full));
      if (!found.has(entry)) found.set(entry, full);
    }
  }
  return [...found.values()].map((file) => path.relative(ctx.root, file).split(path.sep).join('/'));
}

/** `doctor-secrets`: env files git does not ignore, judged by name and never opened. */
export async function runSecretChecks(ctx: DoctorContext): Promise<DoctorFinding[]> {
  return (await unignoredEnvFiles(ctx)).map((file) => ({
    level: 'warn',
    code: 'doctor-secrets',
    message: `${printable(file)} is an env file that git does not ignore`,
  }));
}
