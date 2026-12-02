import { lstat, readdir, readFile, readlink, stat } from 'node:fs/promises';
import path from 'node:path';
import { execGit } from '../git.js';
import { readConfig } from '../setup/config.js';
import { claudeGuardCommand, runtimeRow } from '../setup/runtimes.js';
import type { RepoContext } from './repo.js';
import type { Finding } from './report.js';

const HOOKS_DIR = '.agents/hooks';
const SCRIPT_EXTENSIONS = /\.(?:[cm]?[jt]s|sh|bash|zsh|fish|py|rb|pl|ps1)$/;
const WORKTREE_INCLUDE = '.worktreeinclude';
const claude = runtimeRow('claude');
const { entryPath, hookConfigPath, skillsPath } = claude.quietInstall;
if (!entryPath || !hookConfigPath || !claude.hookConfig || claude.rules.kind !== 'link') {
  throw new Error(`${claude.name} must declare its worktree paths in the runtime registry`);
}
const CLAUDE_ENTRY = entryPath;
const CLAUDE_RULES = claude.rules.path;
const CLAUDE_SKILLS = skillsPath;
const CLAUDE_LOCAL_SETTINGS = hookConfigPath;
const CLAUDE_SETTINGS = [claude.hookConfig.path, CLAUDE_LOCAL_SETTINGS];
const SECRET_GUARD = 'secret-path-guard.mjs';
const PARITY_HOOK = 'worktree-parity.mjs';
const SHELL_WORD = String.raw`("[^"]*"|'[^']*'|[^\s;&|]+)`;
const NODE_INVOCATION = new RegExp(
  String.raw`(?:^|[;&|]|\bthen\s)\s*(?:[^\s;&|]+/)?node\s+(?:--\s+)?${SHELL_WORD}`,
  'g',
);
const SCRIPT_ASSIGNMENT = new RegExp(String.raw`^\s*f=${SHELL_WORD}\s*;`);

function isMissing(error: unknown): boolean {
  const { code } = error as NodeJS.ErrnoException;
  return code === 'ENOENT' || code === 'ENOTDIR';
}

async function entryType(file: string) {
  try {
    return await lstat(file);
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
}

async function readOptional(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    if (isMissing(error)) return undefined;
    throw error;
  }
}

/** A repository awaiting its first commit has no hook history. */
async function hasHookHistory(root: string, folder: string): Promise<boolean> {
  try {
    await execGit(root, ['rev-parse', '--verify', '--quiet', 'HEAD']);
  } catch (error) {
    if ((error as { code?: number }).code === 1) return false;
    throw error;
  }
  const { stdout } = await execGit(root, ['--literal-pathspecs', 'log', '-1', '--format=%H', '--', folder]);
  return stdout.trim() !== '';
}

/** Checks whether Git can deliver the installed hook scripts to new worktrees. */
async function checkHooksTracked(ctx: RepoContext, gitRoot: string): Promise<Finding[]> {
  try {
    if (!(await stat(path.join(ctx.root, HOOKS_DIR))).isDirectory()) return [];
  } catch (err) {
    if (isMissing(err)) return [];
    throw err;
  }

  const folder = ctx.homePrefix ? `${ctx.homePrefix}/${HOOKS_DIR}/` : `${HOOKS_DIR}/`;
  const { stdout } = await execGit(gitRoot, ['--literal-pathspecs', 'ls-files', '-z', '--', folder]);
  if (stdout.split('\0').some((file) => SCRIPT_EXTENSIONS.test(file))) return [];

  return [
    {
      level: (await hasHookHistory(gitRoot, folder)) ? 'error' : 'warn',
      rule: 'worktree-hooks-untracked',
      file: folder,
      message: 'no hook scripts tracked by git. Commit the hook scripts in this folder so new worktrees receive them.',
    },
  ];
}

/** Finds links to harness skills without following Claude's full-install skills directory symlink. */
async function linkedSkills(root: string, home: string): Promise<string[]> {
  const folder = path.join(root, CLAUDE_SKILLS);
  if (!(await entryType(folder))?.isDirectory()) return [];
  const entries = await readdir(folder, { withFileTypes: true });
  const sources = path.join(home, '.agents/skills');
  const links: string[] = [];
  for (const entry of entries) {
    if (!entry.isSymbolicLink()) continue;
    const dest = path.resolve(folder, await readlink(path.join(folder, entry.name)));
    if (path.dirname(dest) === sources) links.push(`${CLAUDE_SKILLS}/${entry.name}`);
  }
  return links.sort();
}

async function isGitIgnored(root: string, entry: string): Promise<boolean> {
  if (entry === '..' || entry.startsWith('../') || entry.includes('\0')) return false;
  try {
    await execGit(root, ['check-ignore', '-q', '--', entry]);
    return true;
  } catch (error) {
    const { code, stderr } = error as { code?: number; stderr?: string };
    if (code === 1 || (code === 128 && stderr?.includes('is beyond a symbolic link'))) return false;
    throw error;
  }
}

/** Only ignored paths are copied, and absent local files are normal in CI. */
async function checkWorktreeInclude(root: string, home: string): Promise<Finding[]> {
  const include = await readOptional(path.join(root, WORKTREE_INCLUDE));
  const [entry, settings] = await Promise.all([
    entryType(path.join(root, CLAUDE_ENTRY)),
    entryType(path.join(root, CLAUDE_LOCAL_SETTINGS)),
  ]);
  // why: a Claude install can have a bootstrap skill link before harness-init wires the local entry points.
  if (include === undefined && !settings && !entry?.isSymbolicLink()) return [];
  const entries = new Map<string, string>();
  for (const line of (include ?? '').split('\n')) {
    const raw = line.trim();
    if (raw && !raw.startsWith('#')) entries.set(path.posix.normalize(raw.replace(/^\/+/, '')), raw);
  }

  const localPaths = await linkedSkills(root, home);
  if (entry) localPaths.push(CLAUDE_ENTRY);
  if (settings) localPaths.push(CLAUDE_LOCAL_SETTINGS);
  if ((await entryType(path.join(root, CLAUDE_RULES)))?.isDirectory()) localPaths.push(`${CLAUDE_RULES}/`);

  const problems: string[] = [];
  for (const [rel, raw] of entries) {
    if (!(await isGitIgnored(root, rel)))
      problems.push(`Remove ${raw}: git does not ignore it, so worktree tools will not copy it.`);
  }
  for (const local of localPaths) {
    const listed = [...entries.keys()].some(
      (pattern) => path.posix.matchesGlob(local, pattern) || (pattern.endsWith('/') && local.startsWith(pattern)),
    );
    if (!listed) problems.push(`Add ${local} so worktree tools can copy it.`);
  }
  return problems.map((message) => ({
    level: 'error',
    rule: 'worktreeinclude-drift',
    file: WORKTREE_INCLUDE,
    message,
  }));
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function settingsCommands(settings: unknown): string[] {
  const commands: string[] = [];
  for (const groups of Object.values(asRecord(asRecord(settings).hooks))) {
    if (!Array.isArray(groups)) continue;
    for (const group of groups) {
      const hooks = asRecord(group).hooks;
      if (!Array.isArray(hooks)) continue;
      for (const hook of hooks) {
        const { type, command } = asRecord(hook);
        if (type === 'command' && typeof command === 'string') commands.push(command);
      }
    }
  }
  return commands;
}

function scriptForCommand(command: string, root: string, folders: string[]): string | undefined {
  const unquote = (token: string) => token.replace(/^(["'])(.*)\1$/, '$2');
  for (const [, argument] of command.matchAll(NODE_INVOCATION)) {
    const token = unquote(argument);
    const assigned = token === '$f' ? SCRIPT_ASSIGNMENT.exec(command)?.[1] : undefined;
    const script = (assigned ? unquote(assigned) : token).replace(
      /^\$(?:CLAUDE_PROJECT_DIR|\{CLAUDE_PROJECT_DIR\})\//,
      '',
    );
    if (/[$`"'\\\r\n]/.test(script)) continue;
    const rel = path.relative(root, path.resolve(root, script)).split(path.sep).join('/');
    if (folders.includes(path.posix.dirname(rel)) && [SECRET_GUARD, PARITY_HOOK].includes(path.posix.basename(rel))) {
      return rel;
    }
  }
  return undefined;
}

function guardedCommand(script: string): string {
  if (path.posix.basename(script) === SECRET_GUARD) return claudeGuardCommand(script);
  const folder = script.slice(0, -`/${HOOKS_DIR}/${PARITY_HOOK}`.length);
  const home = script.startsWith(`${HOOKS_DIR}/`) ? `${HOOKS_DIR}/` : `${folder}/`;
  const systemMessage = `This worktree is missing ${home}, so the harness hooks cannot run here. Next: copy ${home} from your main checkout.`;
  return `f="$CLAUDE_PROJECT_DIR/${script}"; if [ -f "$f" ]; then node "$f"; else echo '${JSON.stringify({ systemMessage })}'; fi; exit 0`;
}

type ClaudeHookSettings =
  | { file: string; kind: 'invalid-json' }
  | { file: string; kind: 'command'; command: string; script: string; guarded: string };

/** Reads only Claude settings and returns the harness commands that validate and doctor can inspect. */
export async function readClaudeHookSettings(root: string, homePrefix?: string): Promise<ClaudeHookSettings[]> {
  const folders = [HOOKS_DIR, `.wolven-harness/${HOOKS_DIR}`];
  if (homePrefix) folders.push(`${homePrefix}/${HOOKS_DIR}`);
  const rows: ClaudeHookSettings[] = [];
  for (const file of CLAUDE_SETTINGS) {
    const raw = await readOptional(path.join(root, file));
    if (raw === undefined) continue;
    let settings: unknown;
    try {
      settings = JSON.parse(raw);
    } catch {
      rows.push({ file, kind: 'invalid-json' });
      continue;
    }
    for (const command of settingsCommands(settings)) {
      const script = scriptForCommand(command, root, folders);
      if (script) rows.push({ file, kind: 'command', command, script, guarded: guardedCommand(script) });
    }
  }
  return rows;
}

async function hookTargetExists(root: string, script: string): Promise<boolean> {
  try {
    return (await stat(path.join(root, script))).isFile();
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

async function checkHookCommands(root: string, homePrefix?: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  for (const row of await readClaudeHookSettings(root, homePrefix)) {
    const { file } = row;
    if (row.kind === 'invalid-json') {
      findings.push({
        level: 'error',
        rule: 'hook-command-unguarded',
        file,
        message: 'invalid JSON. Fix the settings JSON so harness hook commands can be checked.',
      });
      continue;
    }
    if (row.command !== row.guarded) {
      findings.push({
        level: 'error',
        rule: 'hook-command-unguarded',
        file,
        message: `Replace command ${JSON.stringify(row.command)} with the guarded form ${JSON.stringify(row.guarded)}.`,
      });
    }
    if (!(await hookTargetExists(root, row.script))) {
      findings.push({
        level: 'error',
        rule: 'hook-target-missing',
        file,
        message: `Command ${JSON.stringify(row.command)} points to missing script ${row.script}. Restore that script from your main checkout.`,
      });
    }
  }
  return findings;
}

/** Checks the configured runtime's worktree wiring and reports git-root-relative paths. */
export async function checkWorktree(ctx: RepoContext): Promise<Finding[]> {
  const gitRoot = ctx.gitRoot ?? ctx.root;
  const config = await readConfig(gitRoot);
  if (!config?.runtimes.includes(claude.id)) return [];
  const [tracked, include, hooks] = await Promise.all([
    checkHooksTracked(ctx, gitRoot),
    checkWorktreeInclude(gitRoot, ctx.root),
    checkHookCommands(gitRoot, ctx.homePrefix),
  ]);
  return [...tracked, ...include, ...hooks];
}
