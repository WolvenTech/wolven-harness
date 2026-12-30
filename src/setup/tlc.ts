import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/** The upstream tarball `setup` fetches TLC spec skills from, per ADR-009. */
export const TLC_TARBALL_URL = 'https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main';

/** The two TLC spec skills `setup` fetches, in install order. */
export const TLC_SKILLS = ['tlc-spec-lean', 'tlc-spec-driven'] as const;

/** The upstream attribution file `setup` writes beside the fetched skills. */
export const TLC_LICENSE = 'LICENSE';

/** Injected process runner, so tests can stub `tar` and `python3` without touching the real PATH. */
export type Exec = (
  cmd: string,
  args: string[],
  opts?: { cwd?: string; maxBuffer?: number; env?: NodeJS.ProcessEnv },
) => Promise<{ stdout: string; stderr: string }>;

/** Injected fetcher, so tests can feed a real or failing archive without the network. */
export type FetchBytes = (url: string) => Promise<ArrayBuffer>;

const MAX_BUFFER = 64 * 1024 * 1024;

async function realExec(
  cmd: string,
  args: string[],
  opts: { cwd?: string; maxBuffer?: number } = {},
): Promise<{ stdout: string; stderr: string }> {
  const result = await execFileAsync(cmd, args, { encoding: 'utf8', maxBuffer: opts.maxBuffer ?? MAX_BUFFER, ...opts });
  return { stdout: String(result.stdout), stderr: String(result.stderr) };
}

async function realFetch(url: string): Promise<ArrayBuffer> {
  // why: Phase 2 is best-effort, so a stalled network must not hang setup; fail fast and warn.
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`fetch ${url} returned ${response.status}`);
  return response.arrayBuffer();
}

/** One Python release line from `python3 --version`, e.g. `Python 3.15.2`. */
export function parsePythonVersion(stdout: string): [number, number] | undefined {
  const match = /^Python\s+(\d+)\.(\d+)/.exec(stdout.trim());
  if (match === null) return undefined;
  return [Number(match[1]), Number(match[2])];
}

/** True when the `python3` on the selected PATH is 3.8 or newer. */
async function hasSupportedPython(exec: Exec, env: NodeJS.ProcessEnv): Promise<boolean> {
  try {
    const { stdout } = await exec('python3', ['--version'], { env });
    const version = parsePythonVersion(stdout);
    return version !== undefined && (version[0] > 3 || (version[0] === 3 && version[1] >= 8));
  } catch {
    return false;
  }
}

/** Entry paths inside the tarball for the two skills and the root `LICENSE`. */
interface TlcEntries {
  skills: Record<string, string>;
  license: string | undefined;
  rootPrefix: string;
}

/**
 * Lists the archive with `tar -tzf` and finds, regardless of the root prefix,
 * `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and a root `LICENSE`.
 */
async function listEntries(exec: Exec, tarball: string): Promise<string[]> {
  const { stdout } = await exec('tar', ['-tzf', tarball]);
  return stdout.split('\n').filter((line) => line.length > 0);
}

function locate(entries: string[]): TlcEntries {
  const skills: Record<string, string> = {};
  let license: string | undefined;

  for (const entry of entries) {
    for (const skill of TLC_SKILLS) {
      const suffix = `/${skill}/SKILL.md`;
      if (entry.endsWith(suffix) && entry.slice(0, -suffix.length).indexOf('/') === -1) {
        skills[skill] = entry;
      }
    }
    const segments = entry.split('/');
    if (segments.length === 2 && segments[1] === TLC_LICENSE) {
      license = entry;
    }
  }

  if (Object.keys(skills).length !== TLC_SKILLS.length) {
    throw new Error(`tarball is missing ${TLC_SKILLS.filter((s) => skills[s] === undefined).join(', ')}`);
  }

  // why: the root prefix is shared, so deriving it from one entry strips it without hardcoding `--strip-components`.
  const first = skills[TLC_SKILLS[0]];
  const rootPrefix = first.slice(0, first.indexOf('/'));
  return { skills, license, rootPrefix };
}

export interface TlcFetchOutcome {
  /** Paths written under `dest`, relative to it, in write order. */
  extracted: string[];
  /** Non-blocking warnings (missing `python3`, offline, upstream shape change). */
  warnings: string[];
  /** True when the fetch produced nothing (offline or an upstream failure). */
  failed: boolean;
}

/**
 * Fetches `tlc-spec-lean` and `tlc-spec-driven` plus the upstream `LICENSE`
 * from the TLC GitHub tarball and extracts only those into `dest`, using
 * Node's built-in `fetch` and `tar`. A network or shape failure warns and
 * returns an empty outcome without corrupting `dest`; a missing `python3`
 * (3.8+) warns non-blockingly. No npm dependency is added.
 */
export async function fetchTlcSkills(
  dest: string,
  opts: { env?: NodeJS.ProcessEnv; exec?: Exec; fetchBytes?: FetchBytes } = {},
): Promise<TlcFetchOutcome> {
  const exec = opts.exec ?? realExec;
  const fetchBytes = opts.fetchBytes ?? realFetch;
  const env = opts.env ?? process.env;
  const warnings: string[] = [];

  const work = await mkdtemp(path.join(tmpdir(), 'tlc-fetch-'));
  try {
    let bytes: ArrayBuffer;
    try {
      bytes = await fetchBytes(TLC_TARBALL_URL);
    } catch {
      return { extracted: [], warnings: ['could not fetch the TLC skills; run setup again when online'], failed: true };
    }

    const tarball = path.join(work, 'tlc.tar.gz');
    await writeFile(tarball, Buffer.from(bytes));

    let entries: string[];
    try {
      entries = await listEntries(exec, tarball);
    } catch {
      return {
        extracted: [],
        warnings: ['could not read the TLC tarball; the upstream layout may have changed'],
        failed: true,
      };
    }

    let located: TlcEntries;
    try {
      located = locate(entries);
    } catch (err) {
      return { extracted: [], warnings: [(err as Error).message], failed: true };
    }

    const targets = [
      ...TLC_SKILLS.map((skill) => located.skills[skill]),
      ...(located.license === undefined ? [] : [located.license]),
    ];
    await exec('tar', ['-xzf', tarball, '-C', work, ...targets]);

    await mkdir(dest, { recursive: true });
    const extracted: string[] = [];
    for (const target of targets) {
      const source = path.join(work, target);
      const rel = target.slice(located.rootPrefix.length + 1);
      const out = path.join(dest, rel);
      await mkdir(path.dirname(out), { recursive: true });
      await writeFile(out, await readFile(source));
      extracted.push(rel);
    }

    if (!(await hasSupportedPython(exec, env))) {
      warnings.push('python3 3.8 or newer is not on PATH; the TLC spec checks need it');
    }

    return { extracted, warnings, failed: false };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}
