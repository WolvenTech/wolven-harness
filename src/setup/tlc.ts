import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const TLC_TARBALL = 'https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main';

/** A Phase 2 external step's outcome: `ok` wrote files, `skipped` degraded without blocking setup. */
export interface TlcFetchResult {
  status: 'ok' | 'skipped';
  /** Absolute paths written under `targetRoot`. */
  written: string[];
  warning?: string;
}

/** True when a python3 (3.8+) is on PATH. */
export async function checkPython3(env: Record<string, string | undefined> = process.env): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync('python3', ['--version'], { env });
    const match = /Python\s+(\d+)\.(\d+)/.exec(stdout);
    if (match === null) return false;
    const major = Number(match[1]);
    const minor = Number(match[2]);
    return major > 3 || (major === 3 && minor >= 8);
  } catch {
    return false;
  }
}

/**
 * Fetches `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md` and the root
 * `LICENSE` from the upstream tarball into `<targetRoot>/.agents/skills/` and
 * `<targetRoot>/LICENSE`, discovering the archive's root prefix dynamically.
 * Returns `skipped` with a warning on any failure so Phase 2 never blocks setup.
 */
export async function fetchTlcSkills(
  targetRoot: string,
  opts: { fetchImpl?: typeof fetch; python3Check?: () => Promise<boolean> } = {},
): Promise<TlcFetchResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const python3Check = opts.python3Check ?? checkPython3;
  const warnings: string[] = [];

  if (!(await python3Check())) {
    warnings.push('python3 (3.8+) is not on PATH, so the tlc-spec skills were skipped; install it to enable them');
  }

  const work = await mkdtemp(path.join(tmpdir(), 'tlc-'));
  try {
    const res = await fetchImpl(TLC_TARBALL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const archive = path.join(work, 'tlc.tar.gz');
    await writeFile(archive, Buffer.from(await res.arrayBuffer()));

    const { stdout } = await execFileAsync('tar', ['-tzf', archive]);
    const entries = stdout.split('\n').filter(Boolean);
    const find = (suffix: string): string | undefined => entries.find((entry) => entry.endsWith(suffix));
    const lean = find('tlc-spec-lean/SKILL.md');
    const driven = find('tlc-spec-driven/SKILL.md');
    const license = find('/LICENSE');
    if (lean === undefined || driven === undefined || license === undefined) {
      throw new Error('tarball is missing tlc-spec-lean, tlc-spec-driven, or the root LICENSE');
    }

    await execFileAsync('tar', ['-xzf', archive, '-C', work, lean, driven, license]);
    const written: string[] = [];
    const place = async (source: string, dest: string): Promise<void> => {
      await mkdir(path.dirname(dest), { recursive: true });
      await copyFile(path.join(work, source), dest);
      written.push(dest);
    };
    await place(lean, path.join(targetRoot, '.agents', 'skills', 'tlc-spec-lean', 'SKILL.md'));
    await place(driven, path.join(targetRoot, '.agents', 'skills', 'tlc-spec-driven', 'SKILL.md'));
    await place(license, path.join(targetRoot, 'LICENSE'));

    return { status: 'ok', written, warning: warnings.length > 0 ? warnings.join(' ') : undefined };
  } catch (err) {
    warnings.push(`could not fetch the tlc-spec skills (${(err as Error).message}); setup continued without them`);
    return { status: 'skipped', written: [], warning: warnings.join(' ') };
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Runs `qmd update` from `root` when `qmd` is on PATH; returns the 1-line
 * install hint when it is absent. Never runs a global binary install.
 */
export async function checkQmd(
  root: string,
  env: Record<string, string | undefined> = process.env,
): Promise<string | undefined> {
  try {
    await execFileAsync('qmd', ['--version'], { env });
    await execFileAsync('qmd', ['update'], { cwd: root, env });
    return undefined;
  } catch {
    return 'qmd is not on PATH; install it with "npm install -g @tobilu/qmd" and run "qmd update" to enable search';
  }
}
