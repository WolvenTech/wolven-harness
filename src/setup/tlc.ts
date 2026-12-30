import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { pathExists } from '../path-exists.js';

const execFileAsync = promisify(execFile);

/** The upstream tarball `setup` fetches for the two TLC spec skills. */
export const TLC_TARBALL_URL = 'https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main';

/** The two skills `setup` extracts, plus the upstream `LICENSE`. */
export const TLC_SKILLS = ['tlc-spec-lean', 'tlc-spec-driven'] as const;
export const TLC_LICENSE = 'LICENSE';

type ExecFile = (
  cmd: string,
  args: string[],
  opts: { cwd?: string; maxBuffer?: number },
) => Promise<{
  stdout: string;
  stderr: string;
}>;

/** Injectable seams so tests can mock `fetch` and `tar` without a network or a real tarball. */
export interface TlcDeps {
  fetchImpl?: typeof fetch;
  execFileImpl?: ExecFile;
  makeTempDir?: (prefix: string) => Promise<string>;
}

export interface TlcOutcome {
  ok: boolean;
  /** Skill and license paths installed under `skillsDir`, posix-joined. */
  installed: string[];
  /** Non-blocking warnings (missing `tar`/`python3`, failed fetch, …). */
  warnings: string[];
}

/** True when `python3` resolves to version 3.8+ (TLC scripts need it). */
async function checkPython3(execFileImpl: ExecFile): Promise<string | undefined> {
  let out: { stdout: string };
  try {
    out = await execFileImpl('python3', ['--version'], {});
  } catch {
    return 'python3 (3.8+) is not on PATH; the TLC spec skills can install but their validation scripts will not run.';
  }
  const version = /Python\s+(\d+)\.(\d+)/.exec(out.stdout);
  const major = Number(version?.[1]);
  const minor = Number(version?.[2]);
  if (Number.isNaN(major) || Number.isNaN(minor) || major < 3 || (major === 3 && minor < 8)) {
    return `python3 ${out.stdout.trim() || 'version unknown'} is below 3.8; the TLC spec skills can install but their validation scripts will not run.`;
  }
  return undefined;
}

/**
 * Moves `src` to `dest`, falling back to a copy when they sit on different
 * filesystems. why: extraction stages in the OS temp dir, which on Linux can
 * be a separate tmpfs, so a plain rename throws EXDEV.
 */
async function moveReplace(src: string, dest: string): Promise<void> {
  try {
    await fs.rename(src, dest);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EXDEV') throw err;
    await fs.cp(src, dest, { recursive: true });
    await fs.rm(src, { recursive: true, force: true });
  }
}

/** Replaces a directory with `src`, restoring the previous contents on failure. */
async function swapDir(src: string, dest: string): Promise<void> {
  const backup = `${dest}.wolven-backup`;
  const hadDest = await pathExists(dest);
  if (hadDest) await fs.rename(dest, backup);
  try {
    await moveReplace(src, dest);
  } catch (err) {
    if (hadDest) await fs.rename(backup, dest).catch(() => undefined);
    throw err;
  }
  if (hadDest) await fs.rm(backup, { recursive: true, force: true });
}

/** Replaces a single file with `src`. */
async function swapFile(src: string, dest: string): Promise<void> {
  const backup = `${dest}.wolven-backup`;
  const hadDest = await pathExists(dest);
  if (hadDest) await fs.rename(dest, backup);
  try {
    await moveReplace(src, dest);
  } catch (err) {
    if (hadDest) await fs.rename(backup, dest).catch(() => undefined);
    throw err;
  }
  if (hadDest) await fs.rm(backup, { force: true });
}

/**
 * Fetches `tlc-spec-lean` and `tlc-spec-driven` from the upstream tarball and
 * atomically swaps the two full skill directories plus root `LICENSE` into
 * `skillsDir`. Extraction is staged in full before any target is touched, so
 * a failure leaves the previous skills intact. Returns warnings (never
 * throws) for a missing `tar`, a missing/too-old `python3`, or a failed
 * fetch/extract.
 */
export async function fetchTlcSkills(skillsDir: string, deps: TlcDeps = {}): Promise<TlcOutcome> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const execFileImpl = deps.execFileImpl ?? execFileAsync;
  const makeTempDir = deps.makeTempDir ?? ((prefix: string) => mkdtemp(prefix));
  const warnings: string[] = [];

  const pythonWarning = await checkPython3(execFileImpl);
  if (pythonWarning !== undefined) warnings.push(pythonWarning);

  let listing: { stdout: string };
  try {
    listing = await execFileImpl('tar', ['--version'], {});
  } catch {
    warnings.push('tar is not on PATH, so the TLC spec skills were not fetched; install tar and re-run setup.');
    return { ok: false, installed: [], warnings };
  }
  void listing;

  // why: stage beside the destination so the swap rename stays on one filesystem, not os.tmpdir().
  await fs.mkdir(skillsDir, { recursive: true });
  const work = await makeTempDir(path.join(path.dirname(skillsDir), '.wolven-tlc-'));
  const tarball = path.join(work, 'tlc.tar.gz');

  try {
    let response: Awaited<ReturnType<typeof fetch>>;
    try {
      response = await fetchImpl(TLC_TARBALL_URL);
    } catch (err) {
      warnings.push(
        `Could not fetch the TLC skills (${err instanceof Error ? err.message : String(err)}); re-run setup online to retry.`,
      );
      return { ok: false, installed: [], warnings };
    }
    if (!response.ok) {
      warnings.push(`The TLC skills fetch returned HTTP ${response.status}; re-run setup to retry.`);
      return { ok: false, installed: [], warnings };
    }
    await fs.writeFile(tarball, Buffer.from(await response.arrayBuffer()));

    const listed = await execFileImpl('tar', ['-tzf', tarball], { maxBuffer: 64 * 1024 * 1024 });
    const entries = listed.stdout.split('\n').filter((line) => line.length > 0);
    const prefix = discoverPrefix(entries);
    if (prefix === undefined) {
      warnings.push('The TLC tarball layout could not be matched; the skills were left unchanged.');
      return { ok: false, installed: [], warnings };
    }

    const stage = path.join(work, 'extracted');
    await fs.mkdir(stage, { recursive: true });
    const members = [`${prefix}/${TLC_SKILLS[0]}`, `${prefix}/${TLC_SKILLS[1]}`, `${prefix}/${TLC_LICENSE}`];
    await execFileImpl('tar', ['-xzf', tarball, '-C', stage, ...members], { maxBuffer: 64 * 1024 * 1024 });

    const extractedRoot = path.join(stage, prefix);
    for (const skill of TLC_SKILLS) {
      const src = path.join(extractedRoot, skill);
      if (!(await pathExists(src))) {
        warnings.push(`The TLC tarball did not contain ${skill}; the skills were left unchanged.`);
        return { ok: false, installed: [], warnings };
      }
      await swapDir(src, path.join(skillsDir, skill));
    }
    const licenseSrc = path.join(extractedRoot, TLC_LICENSE);
    if (await pathExists(licenseSrc)) {
      await swapFile(licenseSrc, path.join(skillsDir, TLC_LICENSE));
    }

    return {
      ok: true,
      installed: [...TLC_SKILLS, TLC_LICENSE],
      warnings,
    };
  } catch (err) {
    warnings.push(
      `The TLC skills could not be installed (${err instanceof Error ? err.message : String(err)}); the previous skills were left in place.`,
    );
    return { ok: false, installed: [], warnings };
  } finally {
    await fs.rm(work, { recursive: true, force: true }).catch(() => undefined);
  }
}

/**
 * Locates the tarball's top-level prefix by finding `tlc-spec-lean/SKILL.md`,
 * `tlc-spec-driven/SKILL.md`, and a root `LICENSE`; returns the prefix or
 * `undefined` when the layout does not match.
 */
export function discoverPrefix(entries: readonly string[]): string | undefined {
  const lean = entries.find((entry) => entry.endsWith(`/${TLC_SKILLS[0]}/SKILL.md`));
  if (lean === undefined) return undefined;
  const prefix = lean.slice(0, lean.length - `/${TLC_SKILLS[0]}/SKILL.md`.length);
  const driven = `${prefix}/${TLC_SKILLS[1]}/SKILL.md`;
  const license = `${prefix}/${TLC_LICENSE}`;
  return entries.includes(driven) && entries.includes(license) ? prefix : undefined;
}
