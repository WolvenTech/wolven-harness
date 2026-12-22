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

/** A path on one line with long runs that hold a digit removed, so a file name cannot forge output or leak a key. */
function printable(file: string): string {
  return file.replace(/[A-Za-z0-9_-]{20,}/g, (run) => (/\d/.test(run) ? '[redacted]' : run)).replace(/\p{Cc}/gu, '?');
}

/**
 * Env files git does not ignore in the open folder, the project and the harness home, each once, as paths
 * from the open folder. A folder git cannot list is skipped.
 */
export async function unignoredEnvFiles(ctx: DoctorContext): Promise<string[]> {
  const found = new Set<string>();
  for (const folder of new Set([ctx.root, projectRoot(ctx), ctx.harnessHome])) {
    for (const file of (await folderFiles(ctx, folder)) ?? []) {
      if (isEnvFile(file)) found.add(path.resolve(folder, file));
    }
  }
  return [...found].map((file) => path.relative(ctx.root, file).split(path.sep).join('/'));
}

/** `doctor-secrets`: env files git does not ignore, judged by name and never opened. */
export async function runSecretChecks(ctx: DoctorContext): Promise<DoctorFinding[]> {
  return (await unignoredEnvFiles(ctx)).map((file) => ({
    level: 'warn',
    code: 'doctor-secrets',
    message: `${printable(file)} is an env file that git does not ignore`,
  }));
}
