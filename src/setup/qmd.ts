import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import type { Exec } from './tlc.js';

/** The one-line install command `setup` prints when `qmd` is absent from `PATH`. */
export const QMD_INSTALL_HINT =
  'qmd is not on PATH; install it with `npm install -g @tobilu/qmd`, then run `qmd update`';

/** True when `name` resolves to an executable file in one of the injected `PATH` folders. */
async function findOnPath(name: string, env: NodeJS.ProcessEnv): Promise<string | undefined> {
  const raw = env.PATH;
  if (raw === undefined || raw.length === 0) return undefined;

  for (const dir of raw.split(path.delimiter)) {
    if (dir.length === 0) continue;
    const candidate = path.join(dir, name);
    try {
      if (!(await stat(candidate)).isFile()) continue;
      await access(candidate, 1 /* X_OK */);
      return candidate;
    } catch {
      // why: a missing or non-executable candidate is not this tool; the next PATH entry may be.
    }
  }
  return undefined;
}

export interface QmdOutcome {
  /** True when `qmd` was found on PATH. */
  present: boolean;
  /** The command that ran, or the install hint that printed. */
  message: string;
}

/**
 * Checks for `qmd` on `PATH` without ever running a global binary install:
 * when present, runs `qmd update` so `doctor` passes immediately; when absent,
 * returns the one-line install command. `exec` is injectable for tests.
 */
export async function checkQmd(env: NodeJS.ProcessEnv, opts: { exec?: Exec } = {}): Promise<QmdOutcome> {
  const exec =
    opts.exec ??
    (async (cmd, args) => {
      const { execFile } = await import('node:child_process');
      const { promisify } = await import('node:util');
      const result = await promisify(execFile)(cmd, args, { encoding: 'utf8', env });
      return { stdout: String(result.stdout), stderr: String(result.stderr) };
    });

  if ((await findOnPath('qmd', env)) === undefined) {
    return { present: false, message: QMD_INSTALL_HINT };
  }

  try {
    await exec('qmd', ['update']);
    return { present: true, message: 'qmd update ran to index the harness docs' };
  } catch {
    // why: an index refresh failure is non-blocking; doctor reports the missing index later.
    return { present: true, message: 'qmd is on PATH but `qmd update` failed; run it by hand' };
  }
}
