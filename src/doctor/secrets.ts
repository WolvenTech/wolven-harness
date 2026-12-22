import path from 'node:path';
import { projectFiles, projectRoot } from './files.js';
import type { DoctorContext } from './index.js';
import type { DoctorFinding } from './report.js';

/** True when the file name alone marks an env file that holds real values. */
export function isEnvFile(file: string): boolean {
  const base = path.posix.basename(file).toLowerCase();
  if (base !== '.env' && !base.startsWith('.env.')) return false;
  return !/\.(example|sample|template|dist|defaults)$/.test(base);
}

/** A path on one line with long runs that hold a digit removed, so a file name cannot forge output or leak a key. */
function printable(file: string): string {
  return file.replace(/[A-Za-z0-9_-]{20,}/g, (run) => (/\d/.test(run) ? '[redacted]' : run)).replace(/\p{Cc}/gu, '?');
}

/** `doctor-secrets`: env files git does not ignore, judged by name and never opened. */
export async function runSecretChecks(ctx: DoctorContext): Promise<DoctorFinding[]> {
  const listed = (await projectFiles(ctx)) ?? [];
  const prefix = path.relative(ctx.root, projectRoot(ctx)).split(path.sep).join('/');
  return listed.filter(isEnvFile).map((file) => ({
    level: 'warn',
    code: 'doctor-secrets',
    message: `${printable(path.posix.join(prefix, file))} is an env file that git does not ignore`,
  }));
}
