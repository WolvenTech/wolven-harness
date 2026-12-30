import type { Dirent } from 'node:fs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { pathExists } from '../path-exists.js';
import type { Context, Options, Runtime, StepResult } from './types.js';
import { SetupError } from './types.js';

/** How a runtime gets the standing rules into context. */
export type RulesStrategy = 'native' | 'inline';

export type RulesWiring =
  | { kind: 'link'; path: string; target: string }
  | { kind: 'per-rule'; pattern: string; frontmatter: string }
  | { kind: 'file'; path: string; render(rules: RuleSource[]): string }
  | { kind: 'imports'; source: string }
  | { kind: 'inline' };

/**
 * Where a runtime reads project skills: the shared folder directly, or a
 * project-relative symlink to it.
 */
export type ProjectSkills = { kind: 'direct'; path: string } | { kind: 'symlink'; path: string; target: string };

/** The environment a machine marker is computed from. */
export type RuntimeEnv = Record<string, string | undefined>;

export interface QuietInstallWiring {
  skillsPath: string;
  /** Wording for a non-Claude row's fix; Claude's wiring is checked on its own path. */
  manualStep?: string;
}

/** One row of the runtime registry. */
export interface RuntimeRegistryRow {
  id: Runtime;
  /** Human name, as used in prompts and summaries. */
  name: string;
  /**
   * Absolute paths that exist only when the runtime is configured on this
   * machine. Empty when the runtime documents no home path or the
   * environment lacks the variable it needs.
   */
  machineMarkers(env: RuntimeEnv): string[];
  /** Project-relative posix paths that mark the runtime in a repository. */
  folderMarkers: readonly string[];
  quietInstall: QuietInstallWiring;
  skills: ProjectSkills;
  rules: RulesWiring;
  entryFile?: { path: string; content: string };
  /** Project hook config setup writes: the SessionStart reminder plus the secret-path guard. */
  hookConfig?: { path: string; content: string };
}

const GUARD_SCRIPT = '.agents/hooks/secret-path-guard.mjs';

function jsonFile(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function cursorHooks(script: string): string {
  return jsonFile({
    version: 1,
    hooks: {
      beforeReadFile: [{ command: `node ${script}`, failClosed: true }],
      beforeShellExecution: [{ command: `node ${script}`, failClosed: true }],
    },
  });
}

// why: the registry's default home matches the quiet-install harness home setup writes into.
const cursorHooksJson = cursorHooksConfig('.wolven-harness');

const claudeSettingsJson = claudeSettings('.wolven-harness');

function envDir(env: RuntimeEnv, key: string): string | undefined {
  const value = env[key];
  return value === undefined || value === '' ? undefined : value;
}

/** `XDG_CONFIG_HOME`, defaulting to `<HOME>/.config`. */
function xdgConfigDir(env: RuntimeEnv): string | undefined {
  const xdg = envDir(env, 'XDG_CONFIG_HOME');
  if (xdg !== undefined) return xdg;
  const home = envDir(env, 'HOME');
  return home === undefined ? undefined : path.join(home, '.config');
}

/** `CODEX_HOME`, defaulting to `<HOME>/.codex`. */
function codexDir(env: RuntimeEnv): string | undefined {
  const codex = envDir(env, 'CODEX_HOME');
  if (codex !== undefined) return codex;
  const home = envDir(env, 'HOME');
  return home === undefined ? undefined : path.join(home, '.codex');
}

/** Marker paths under `base`; empty when `base` is unknown. */
function markerUnder(base: string | undefined, ...segments: string[]): string[] {
  return base === undefined ? [] : [path.join(base, ...segments)];
}

const homeDir = (env: RuntimeEnv): string | undefined => envDir(env, 'HOME');

/**
 * One row per supported runtime, in the order `setup` offers them. Each
 * row states detection markers, the skills path and the rules strategy;
 * the wiring itself lives below.
 */
export const RUNTIME_REGISTRY: readonly RuntimeRegistryRow[] = [
  {
    id: 'claude',
    quietInstall: {
      skillsPath: '.claude/skills',
    },
    name: 'Claude Code',
    machineMarkers: (env) => markerUnder(homeDir(env), '.claude'),
    folderMarkers: ['CLAUDE.md', '.claude'],
    skills: { kind: 'symlink', path: '.claude/skills', target: '../.agents/skills' },
    rules: { kind: 'link', path: '.claude/rules', target: '../.agents/rules' },
    entryFile: { path: 'CLAUDE.md', content: '@AGENTS.md\n' },
    hookConfig: { path: '.claude/settings.json', content: claudeSettingsJson },
  },
  {
    id: 'codex',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'ask Codex to read .wolven-harness/AGENTS.md, or add its text to ~/.codex/AGENTS.md',
    },
    name: 'Codex',
    machineMarkers: (env) => markerUnder(codexDir(env)),
    folderMarkers: ['.codex'],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'inline' },
  },
  {
    id: 'cursor',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'ask your agent to run the wolven-guide skill to recreate the Cursor rules',
    },
    name: 'Cursor',
    machineMarkers: (env) => markerUnder(homeDir(env), '.cursor'),
    folderMarkers: ['.cursor', '.cursorrules'],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'per-rule', pattern: '.cursor/rules/wolven-{rule}.mdc', frontmatter: 'alwaysApply: true' },
    hookConfig: { path: '.cursor/hooks.json', content: cursorHooksJson },
  },
  {
    id: 'opencode',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep:
        'add .wolven-harness/AGENTS.md and .wolven-harness/.agents/rules/*.md to instructions in opencode.json',
    },
    name: 'OpenCode',
    machineMarkers: (env) => markerUnder(xdgConfigDir(env), 'opencode'),
    folderMarkers: ['opencode.json'],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'file', path: 'opencode.json', render: opencodeJson },
  },
  {
    id: 'amp',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'add @.wolven-harness/AGENTS.md inside the harness block in AGENTS.md',
    },
    name: 'Amp',
    machineMarkers: (env) => markerUnder(xdgConfigDir(env), 'amp'),
    folderMarkers: [],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'imports', source: '.agents/rules/*.md' },
  },
  {
    id: 'copilot',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'ask your agent to run the wolven-guide skill to recreate the Copilot instruction files',
    },
    name: 'GitHub Copilot',
    machineMarkers: (env) => markerUnder(homeDir(env), '.copilot'),
    folderMarkers: ['.github/copilot-instructions.md'],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: {
      kind: 'per-rule',
      pattern: '.github/instructions/wolven-{rule}.instructions.md',
      frontmatter: 'applyTo: "**"',
    },
  },
  {
    id: 'gemini',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'add @.wolven-harness/AGENTS.md to GEMINI.md',
    },
    name: 'Gemini CLI',
    machineMarkers: (env) => markerUnder(homeDir(env), '.gemini'),
    folderMarkers: ['GEMINI.md', '.gemini'],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'file', path: 'GEMINI.md', render: geminiMd },
    entryFile: { path: 'GEMINI.md', content: '@AGENTS.md\n' },
  },
  {
    id: 'kiro',
    quietInstall: {
      skillsPath: '.kiro/skills',
      manualStep: 'ask your agent to run the wolven-guide skill to recreate the Kiro steering file',
    },
    name: 'Kiro',
    machineMarkers: (env) => markerUnder(homeDir(env), '.kiro'),
    folderMarkers: ['.kiro'],
    skills: { kind: 'symlink', path: '.kiro/skills', target: '../.agents/skills' },
    rules: { kind: 'per-rule', pattern: '.kiro/steering/wolven-{rule}.md', frontmatter: 'inclusion: always' },
  },
  {
    id: 'antigravity',
    quietInstall: {
      skillsPath: '.agents/skills',
      manualStep: 'ask your agent to run the wolven-guide skill to recreate the Antigravity rule',
    },
    name: 'Antigravity',
    // hazard: Antigravity documents no home directory, so it reports no machine marker.
    machineMarkers: () => [],
    folderMarkers: [],
    skills: { kind: 'direct', path: '.agents/skills' },
    rules: { kind: 'inline' },
  },
];

/** The registry row for `id`; every `Runtime` has one. */
export function runtimeRow(id: Runtime): RuntimeRegistryRow {
  const row = RUNTIME_REGISTRY.find((candidate) => candidate.id === id);
  if (row === undefined) throw new Error(`unknown runtime: ${id}`);
  return row;
}

/** True when `value` is one of the registry's runtime ids. */
export function isRuntimeId(value: unknown): value is Runtime {
  return typeof value === 'string' && RUNTIME_REGISTRY.some((row) => row.id === value);
}

/**
 * Injectable indirection over `fs.symlink`, so the forced-failure test can
 * simulate a platform that cannot create symlinks (e.g. EPERM on Windows)
 * without touching the real filesystem's permissions.
 */
type SymlinkImpl = (target: string, path: string, type?: 'dir' | 'file' | 'junction') => Promise<void>;

let symlinkImpl: SymlinkImpl = fs.symlink;

/** Test-only: override the symlink call. Pass `undefined` to restore the default. */
export function setSymlinkImpl(impl?: SymlinkImpl): void {
  symlinkImpl = impl ?? fs.symlink;
}

const RULES_DIR = '.agents/rules';

/** One rule file under `.agents/rules/`, with its YAML frontmatter removed. */
export interface RuleSource {
  /** File name without the `.md` suffix, used in generated file names. */
  base: string;
  body: string;
}

/** Rule sources under `.agents/rules/`, sorted by name; empty when the folder is absent. */
export async function readRules(root: string): Promise<RuleSource[]> {
  const dir = path.join(root, ...RULES_DIR.split('/'));

  let entries: Dirent[];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw err;
  }

  const rules: RuleSource[] = [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const raw = await fs.readFile(path.join(dir, entry.name), 'utf8');
    rules.push({ base: entry.name.slice(0, -'.md'.length), body: stripFrontmatter(raw) });
  }
  return rules;
}

export function stripFrontmatter(raw: string): string {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').replace(/^\r?\n/, '');
}

/** A generated runtime rule file: its runtime frontmatter plus the source rule body. */
export function wrapRule(rule: RuleSource, frontmatter: string): string {
  const body = rule.body.endsWith('\n') ? rule.body : `${rule.body}\n`;
  return `---\n${frontmatter}\n---\n\n${body}`;
}

function opencodeJson(rules: RuleSource[]): string {
  const instructions = rules.map((rule) => `${RULES_DIR}/${rule.base}.md`);
  return `${JSON.stringify({ instructions }, null, 2)}\n`;
}

function geminiMd(rules: RuleSource[]): string {
  if (rules.length === 0) return '@AGENTS.md\n';
  return `${['@AGENTS.md', '', ...rules.map((rule) => `@${RULES_DIR}/${rule.base}.md`)].join('\n')}\n`;
}

async function createFile(
  ctx: Context,
  rel: string,
  content: string,
  created: string[],
  skipped: string[],
): Promise<void> {
  const full = path.join(ctx.root, ...rel.split('/'));
  if (await pathExists(full)) {
    skipped.push(rel);
    return;
  }

  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, content, 'utf8');
  created.push(rel);
}

/**
 * Creates a relative directory symlink for runtime wiring.
 */
async function createSymlink(
  ctx: Context,
  rel: string,
  target: string,
  runtimeName: string,
  created: string[],
  skipped: string[],
): Promise<void> {
  const full = path.join(ctx.root, ...rel.split('/'));
  if (await pathExists(full)) {
    skipped.push(rel);
    return;
  }

  await fs.mkdir(path.dirname(full), { recursive: true });

  try {
    await symlinkImpl(target, full, 'dir');
  } catch {
    throw new SetupError(
      `could not create the ${rel} symlink: symlinks are required to wire the ${runtimeName} runtime, and only macOS and Linux are supported.`,
    );
  }

  created.push(rel);
}

/**
 * Creates the rules wiring a native row names in the registry. Rows that
 * read the rules elsewhere (the harness section, or `.agents/rules/` itself)
 * create nothing, and an absent rules folder generates nothing.
 */
async function wireNativeRules(
  row: RuntimeRegistryRow,
  rules: RuleSource[],
  ctx: Context,
  created: string[],
  skipped: string[],
): Promise<void> {
  const wiring = row.rules;
  if (rules.length === 0 && !(wiring.kind === 'file' && row.entryFile?.path === wiring.path)) return;
  switch (wiring.kind) {
    case 'link':
      await createSymlink(ctx, wiring.path, wiring.target, row.name, created, skipped);
      break;
    case 'per-rule':
      for (const rule of rules) {
        await createFile(
          ctx,
          wiring.pattern.replace('{rule}', rule.base),
          wrapRule(rule, wiring.frontmatter),
          created,
          skipped,
        );
      }
      break;
    case 'file':
      await createFile(ctx, wiring.path, wiring.render(rules), created, skipped);
      break;
    case 'imports':
    case 'inline':
      break;
  }
}

export interface BootstrapResult extends StepResult {
  manualRuntimes: Runtime[];
  skillPath: string;
}

/** True when a bootstrap's parent is a client file or symlink rather than a plain directory. */
async function bootstrapParentOccupied(root: string, skillsPath: string): Promise<boolean> {
  let current = root;
  for (const part of skillsPath.split('/')) {
    current = path.join(current, part);
    try {
      if (!(await fs.lstat(current)).isDirectory()) return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
      throw error;
    }
  }
  return false;
}

/** True when `full` is a symlink that resolves to the same place as `target` read from `fromDir`. */
async function linksTo(full: string, fromDir: string, target: string): Promise<boolean> {
  try {
    const link = await fs.readlink(full);
    return path.resolve(fromDir, link) === path.resolve(fromDir, target);
  } catch {
    return false;
  }
}

/** Adds only per-skill bootstrap links, keeping client paths and symlink parents untouched. */
export async function wireQuietBootstrap(opts: Options, ctx: Context, harnessHome: string): Promise<BootstrapResult> {
  const result: BootstrapResult = {
    created: [],
    skipped: [],
    manualRuntimes: [],
    skillPath: `${path.relative(ctx.root, harnessHome).split(path.sep).join('/')}/.agents/skills/wolven-guide/SKILL.md`,
  };
  const visited = new Set<string>();
  for (const runtime of opts.runtimes) {
    const row = runtimeRow(runtime);
    const skillsPath = row.quietInstall.skillsPath;
    const rel = `${skillsPath}/wolven-guide`;
    if (visited.has(rel)) {
      if (result.skipped.includes(rel)) result.manualRuntimes.push(runtime);
      continue;
    }
    visited.add(rel);
    if (await bootstrapParentOccupied(ctx.root, skillsPath)) {
      result.skipped.push(rel);
    } else {
      const target = path.relative(
        path.join(ctx.root, skillsPath),
        path.join(harnessHome, '.agents/skills/wolven-guide'),
      );
      if (!(await linksTo(path.join(ctx.root, ...rel.split('/')), path.join(ctx.root, skillsPath), target))) {
        await createSymlink(ctx, rel, target, row.name, result.created, result.skipped);
      }
    }
    if (result.skipped.includes(rel)) result.manualRuntimes.push(runtime);
  }
  return result;
}

/**
 * Wires only the selected runtimes' skills paths, for the mode that runs
 * outside a git top-level. Direct rows create nothing, and no entry file,
 * rules wiring or config is written here.
 */
export async function wireRuntimeSkills(opts: Options, ctx: Context): Promise<StepResult> {
  const created: string[] = [];
  const skipped: string[] = [];
  await wireSkillsPaths(opts.runtimes.map(runtimeRow), ctx, created, skipped);
  return { created, skipped };
}

/** Creates the skills symlink each `symlink` row names, skipping any path that already exists. */
async function wireSkillsPaths(
  rows: readonly RuntimeRegistryRow[],
  ctx: Context,
  created: string[],
  skipped: string[],
): Promise<void> {
  for (const row of rows) {
    if (row.skills.kind === 'symlink') {
      await createSymlink(ctx, row.skills.path, row.skills.target, row.name, created, skipped);
    }
  }
}

/**
 * Wires the selected runtimes: skills paths that are symlinks, the
 * `CLAUDE.md` stub, each row's hook config whatever the rules strategy,
 * and each native row's rules wiring. When any selected
 * runtime is `inline`, the harness section carries the rules, so no native
 * rules wiring is created for any runtime.
 */
export async function wireRuntimes(opts: Options, ctx: Context): Promise<StepResult> {
  const created: string[] = [];
  const skipped: string[] = [];
  const rows = opts.runtimes.map(runtimeRow);
  const mode = rulesMode(opts.runtimes);

  await wireSkillsPaths(rows, ctx, created, skipped);
  for (const row of rows) {
    const sharedRulesFile = mode === 'native' && row.rules.kind === 'file' && row.entryFile?.path === row.rules.path;
    if (row.entryFile !== undefined && !sharedRulesFile) {
      await createFile(ctx, row.entryFile.path, row.entryFile.content, created, skipped);
    }
    if (row.hookConfig !== undefined) {
      await createFile(ctx, row.hookConfig.path, row.hookConfig.content, created, skipped);
    }
  }

  if (mode === 'native') {
    const rules = await readRules(ctx.root);
    for (const row of rows) {
      await wireNativeRules(row, rules, ctx, created, skipped);
    }
  }

  return { created, skipped };
}

/** The one rules strategy for a selected runtime set. */
export function rulesMode(runtimes: readonly Runtime[]): RulesStrategy {
  // why: an inline runtime (codex/antigravity) must not suppress native rule files for claude/cursor/copilot/gemini/kiro.
  return runtimes.length > 0 && runtimes.every((runtime) => runtimeRow(runtime).rules.kind === 'inline')
    ? 'inline'
    : 'native';
}

export function quietGeneratedFiles(
  row: RuntimeRegistryRow,
  rules: RuleSource[],
  agents: string,
  home: string,
): Map<string, string> {
  const files = new Map<string, string>();
  if (row.id === 'cursor' || row.id === 'copilot') {
    if (row.rules.kind !== 'per-rule') return files;
    for (const rule of rules)
      files.set(row.rules.pattern.replace('{rule}', rule.base), wrapRule(rule, row.rules.frontmatter));
    if (row.id === 'cursor')
      files.set('.cursor/rules/wolven-agents.mdc', wrapRule({ base: 'agents', body: agents }, 'alwaysApply: true'));
    if (row.id === 'cursor') files.set('.cursor/hooks.json', cursorHooks(`${home}/${GUARD_SCRIPT}`));
  } else if (row.id === 'kiro') {
    files.set('.kiro/steering/wolven-harness.md', `---\ninclusion: always\n---\n\n#[[file:${home}/AGENTS.md]]\n`);
  } else if (row.id === 'antigravity') {
    files.set(
      '.agents/rules/wolven-harness.md',
      `---\ntrigger: always_on\n---\n\n@[harness](../../${home}/AGENTS.md)\n`,
    );
  }
  return files;
}

export function quietEntryRequirements(
  row: RuntimeRegistryRow,
  home: string,
): { file: string; needles: string[]; json: boolean } | undefined {
  if (row.id === 'opencode')
    return { file: 'opencode.json', needles: [`${home}/AGENTS.md`, `${home}/.agents/rules/*.md`], json: true };
  if (row.id === 'amp' || row.id === 'gemini')
    return { file: row.id === 'amp' ? 'AGENTS.md' : 'GEMINI.md', needles: [`@${home}/AGENTS.md`], json: false };
  return undefined;
}

const ROUTER_RULE = '.agents/rules/wolven-router.md';

/** The inline Cynefin router body, from the shipped template, without its frontmatter. */
export async function readRouterBody(ctx: Context): Promise<string> {
  const raw = await fs.readFile(path.join(ctx.templatesDir, ...ROUTER_RULE.split('/')), 'utf8');
  return `${stripFrontmatter(raw).trimEnd()}\n`;
}

/** Wraps an inline rule body in `frontmatter` (e.g. `alwaysApply: true`, `trigger: always_on`). */
export function wrapInlineRule(body: string, frontmatter: string): string {
  return `---\n${frontmatter}\n---\n\n${body}`;
}

/** What Layer 2 + Layer 3 wiring reports beyond files written: trust hints and merge warnings. */
export interface LayerWiringResult extends StepResult {
  notes: string[];
  warnings: string[];
}

/** The four primary runtimes that get deterministic Layer 1/2/3 wiring. */
const PRIMARY_RUNTIMES: readonly Runtime[] = ['claude', 'cursor', 'codex', 'antigravity'];

/** True when a hook config already exists in a shape the merge can extend; returns the merged JSON text. */
function mergeJsonHookConfig(existing: string, ours: string): string | undefined {
  let existingObj: unknown;
  let oursObj: unknown;
  try {
    existingObj = JSON.parse(existing);
    oursObj = JSON.parse(ours);
  } catch {
    return undefined;
  }
  if (!isJsonObject(existingObj) || !isJsonObject(oursObj)) return undefined;
  const merged: Record<string, unknown> = { ...existingObj };
  if (isJsonObject(oursObj.hooks)) {
    merged.hooks = mergeEventArrays(isJsonObject(existingObj.hooks) ? existingObj.hooks : {}, oursObj.hooks);
  }
  return `${JSON.stringify(merged, null, 2)}\n`;
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Appends each of `ours`'s hook-event arrays to `existing`, deduped by entry JSON. */
function mergeEventArrays(existing: Record<string, unknown>, ours: Record<string, unknown>): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...existing };
  for (const [event, value] of Object.entries(ours)) {
    if (Array.isArray(value) && Array.isArray(existing[event])) {
      merged[event] = dedupeEntries([...existing[event], ...value]);
    } else if (Array.isArray(value)) {
      merged[event] = value;
    } else if (isJsonObject(value) && isJsonObject(existing[event])) {
      merged[event] = mergeEventArrays(existing[event], value);
    } else {
      merged[event] = value;
    }
  }
  return merged;
}

function dedupeEntries(entries: unknown[]): unknown[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = typeof entry === 'string' ? entry : JSON.stringify(entry);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Writes `rel` from `content`, merging it into an existing JSON hook config
 * when present. A mergeable existing file is extended in place; a file that
 * cannot be merged (not JSON, or not an object) is left untouched and
 * reported in `warnings` instead of being silently skipped.
 */
async function writeHookConfig(
  ctx: Context,
  rel: string,
  content: string,
  created: string[],
  skipped: string[],
  warnings: string[],
): Promise<void> {
  const full = path.join(ctx.root, ...rel.split('/'));
  if (!(await pathExists(full))) {
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, 'utf8');
    created.push(rel);
    return;
  }
  const existing = await fs.readFile(full, 'utf8');
  const merged = mergeJsonHookConfig(existing, content);
  if (merged === undefined) {
    skipped.push(rel);
    warnings.push(`${rel} already exists and could not be merged; add the wolven harness hooks to it by hand.`);
    return;
  }
  if (merged === existing) {
    skipped.push(rel);
    return;
  }
  await fs.writeFile(full, merged, 'utf8');
  created.push(rel);
}

/** Codex `.codex/hooks.json` needs `[features] hooks = true` in `.codex/config.toml`. */
async function writeCodexConfig(ctx: Context, created: string[], skipped: string[], warnings: string[]): Promise<void> {
  const rel = '.codex/config.toml';
  const full = path.join(ctx.root, ...rel.split('/'));
  const content = '[features]\nhooks = true\n';
  if (!(await pathExists(full))) {
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, content, 'utf8');
    created.push(rel);
    return;
  }
  const existing = await fs.readFile(full, 'utf8');
  if (/^\s*hooks\s*=\s*true\s*$/m.test(existing)) {
    skipped.push(rel);
    return;
  }
  skipped.push(rel);
  warnings.push(`${rel} does not enable hooks; add "[features]\\nhooks = true" so Codex runs .codex/hooks.json.`);
}

function claudeSettings(home: string): string {
  return jsonFile({
    hooks: {
      SessionStart: [
        {
          matcher: 'startup|resume|clear|compact',
          hooks: [
            {
              type: 'command',
              command: `node "$CLAUDE_PROJECT_DIR/${home}/.agents/hooks/session-start.mjs"`,
              source: 'compact',
            },
          ],
        },
      ],
      PreToolUse: [
        {
          matcher: 'Bash|Read|Grep|Glob',
          hooks: [
            {
              type: 'command',
              command: `node "$CLAUDE_PROJECT_DIR/${home}/.agents/hooks/secret-path-guard.mjs" || exit 2`,
            },
          ],
        },
      ],
    },
  });
}

function cursorHooksConfig(home: string): string {
  return jsonFile({
    version: 1,
    hooks: {
      sessionStart: [{ command: `node ${home}/.agents/hooks/session-start.mjs` }],
      beforeReadFile: [{ command: `node ${home}/.agents/hooks/secret-path-guard.mjs`, failClosed: true }],
      beforeShellExecution: [{ command: `node ${home}/.agents/hooks/secret-path-guard.mjs`, failClosed: true }],
    },
  });
}

function codexHooksConfig(home: string): string {
  return jsonFile({
    hooks: {
      SessionStart: [{ command: `node ${home}/.agents/hooks/session-start.mjs` }],
      PreToolUse: [{ command: `node ${home}/.agents/hooks/secret-path-guard.mjs`, matcher: 'Bash|Read|Grep|Glob' }],
    },
  });
}

function antigravityHooksConfig(home: string): string {
  return jsonFile({
    hooks: {
      SessionStart: [{ command: `node ${home}/.agents/hooks/session-start.mjs` }],
      PreToolUse: [{ command: `node ${home}/.agents/hooks/secret-path-guard.mjs --runtime antigravity` }],
    },
  });
}

function antigravitySkillsJson(home: string): string {
  return jsonFile({ entries: [{ path: `${home}/.agents/skills` }] });
}

/**
 * Wires the 3-layer enforcement for the selected primary runtimes: Layer 1
 * inline Cynefin router (`.claude/rules/wolven-router.md` + `CLAUDE.local.md`,
 * `.cursor/rules/wolven-router.mdc`, `.agents/rules/wolven-router.md` +
 * `.agents/skills.json`), Layer 2 `SessionStart` reminder, and Layer 3
 * security-only `PreToolUse` guard (Codex also gets `[features] hooks = true`).
 * Secondary runtimes keep the marked AGENTS.md fallback and get no wiring here.
 */
export async function wireRuntimeLayers(opts: Options, ctx: Context, harnessHome: string): Promise<LayerWiringResult> {
  const created: string[] = [];
  const skipped: string[] = [];
  const notes: string[] = [];
  const warnings: string[] = [];
  const home = harnessHome || '.wolven-harness';
  const router = await readRouterBody(ctx);

  for (const runtime of opts.runtimes) {
    if (!PRIMARY_RUNTIMES.includes(runtime)) continue;
    switch (runtime) {
      case 'claude': {
        await createFile(ctx, '.claude/rules/wolven-router.md', router, created, skipped);
        await createFile(ctx, 'CLAUDE.local.md', '@AGENTS.md\n', created, skipped);
        await writeHookConfig(ctx, '.claude/settings.json', claudeSettings(home), created, skipped, warnings);
        break;
      }
      case 'cursor': {
        await createFile(
          ctx,
          '.cursor/rules/wolven-router.mdc',
          wrapInlineRule(router, 'alwaysApply: true'),
          created,
          skipped,
        );
        await writeHookConfig(ctx, '.cursor/hooks.json', cursorHooksConfig(home), created, skipped, warnings);
        break;
      }
      case 'codex': {
        await writeHookConfig(ctx, '.codex/hooks.json', codexHooksConfig(home), created, skipped, warnings);
        await writeCodexConfig(ctx, created, skipped, warnings);
        notes.push('Codex: run /hooks once in a Codex session to trust .codex/hooks.json.');
        break;
      }
      case 'antigravity': {
        await createFile(
          ctx,
          '.agents/rules/wolven-router.md',
          wrapInlineRule(router, 'trigger: always_on'),
          created,
          skipped,
        );
        await createFile(ctx, '.agents/skills.json', antigravitySkillsJson(home), created, skipped);
        await writeHookConfig(ctx, '.agents/hooks.json', antigravityHooksConfig(home), created, skipped, warnings);
        break;
      }
      default:
        break;
    }
  }

  created.sort();
  skipped.sort();
  return { created, skipped, notes, warnings };
}
