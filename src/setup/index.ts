import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { findRetiredSkills } from '../uninstall/discover.js';
import { applyAgentsBlock, applyTemplates, type TemplateWriter } from './apply.js';
import { type PackageManager, writeConfig } from './config.js';
import { canPrompt, resolveOptions } from './options.js';
import { devDependencyWarning, resolveOwnPackage } from './own-package.js';
import { execBinary, globalAdd, recordedPackageManager, runScript } from './package-manager.js';
import { addValidateScript } from './package-script.js';
import { renderAgentsBlock } from './render-wolven.js';
import { wireQuietBootstrap, wireRuntimeLayers, wireRuntimeSkills, wireRuntimes } from './runtimes.js';
import { CORE_SKILLS, skillFolders } from './skill-sets.js';
import type { Summary } from './summary.js';
import { buildSummary, joinNames, runtimeName } from './summary.js';
import { fetchTlcSkills, type TlcOutcome } from './tlc.js';
import type { Context, Io, Runtime, StepResult } from './types.js';
import { SetupCancelled, SetupError } from './types.js';
import { clackPrompter, createUi } from './ui.js';

const execFileAsync = promisify(execFile);

/** The one-line install command `setup` prints when `qmd` is absent from PATH. */
const QMD_INSTALL_COMMAND = 'npm install -g @tobilu/qmd';

/**
 * Resolves `templates/` relative to this package, working both when run
 * under `tsx` from `src/setup/index.ts` and when run from the built
 * `dist/setup/index.js` — both sit two directories below the package root.
 */
function resolveTemplatesDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '..', '..', 'templates');
}

/**
 * Runs one step, first writing `[wolven-harness:setup] step <name>` to
 * stderr when `debug` is on; silent otherwise.
 */
async function traced<T>(io: Io, debug: boolean, name: string, fn: () => Promise<T>): Promise<T> {
  if (debug) io.stderr.write(`[wolven-harness:setup] step ${name}\n`);
  return fn();
}

/** What the person runs after a full scaffold: commit, initialize with `wolven-guide`, then check. */
function nextSteps(runtimes: Runtime[], hasScripts: boolean, manager: PackageManager): string[] {
  const names = joinNames(runtimes.map(runtimeName));
  const validate = hasScripts
    ? runScript(manager, 'harness:validate')
    : `${execBinary(manager, 'wolven-harness')} validate`;
  return [
    'Review and commit the new files (git status shows them all).',
    `Open a fresh ${names} session in this repo and run the "wolven-guide" skill. Use it to review wiring and choose any follow-up work.`,
    `Run ${validate} any time to check the repo,.`,
  ];
}

/** What the person runs outside a git top-level: `wolven-guide` turns the folder into the harness home. */
function outsideNextSteps(runtimes: Runtime[]): string[] {
  const names = joinNames(runtimes.map(runtimeName));
  return [
    `Open a fresh ${names} session in this folder and run the "wolven-guide" skill. Use it to choose how to set up your repository.`,
    'The core skills are already in .agents/skills/, so the skill can run here.',
  ];
}

/** Paths that place this run outside a global install: a project binary folder or a package-manager cache. */
const NON_GLOBAL_EXEC = [
  /[/\\]node_modules[/\\]\.bin[/\\]/,
  /[/\\]node_modules[/\\]\.pnpm[/\\]/,
  /[/\\]pnpm[/\\]dlx[/\\]/,
  /[/\\]_npx[/\\]/,
  /[/\\]_cacache[/\\]/,
];

/**
 * A hint naming the global install when the running script is a project
 * copy or a package-manager cache copy. A global install, or a runtime that
 * reports no executable path, gets no hint.
 */
export function globalInstallHint(execPath: string | undefined, manager: PackageManager): string | undefined {
  if (execPath === undefined) return undefined;
  if (!NON_GLOBAL_EXEC.some((pattern) => pattern.test(execPath))) return undefined;
  return `wolven-harness is running from a local copy, so it will not stay on PATH. Install it globally: ${globalAdd(manager, '@wolven-tech/harness')}`;
}

/** Summary for the outside mode: only the skills and skills links it wrote, with no docs or rules claims. */
function outsideSummary(apply: StepResult, wiring: StepResult): Summary {
  const done: string[] = [];
  const kept: string[] = [];

  const skills = new Set<string>();
  for (const rel of apply.created) {
    const name = /^\.agents\/skills\/([^/]+)\//.exec(rel)?.[1];
    if (name !== undefined) skills.add(name);
  }
  if (skills.size > 0) done.push(`${skills.size} core ${skills.size === 1 ? 'skill' : 'skills'} in .agents/skills/`);
  if (apply.skipped.length > 0) kept.push('.agents/skills (kept the files that already existed)');

  if (wiring.created.length > 0) done.push(`skills wired (${wiring.created.join(', ')})`);
  if (wiring.skipped.length > 0) kept.push(wiring.skipped.join(', '));

  return { done, kept, notes: [] };
}

/** Offers a review of retired copies without changing their files. */
async function legacyCleanupHint(root: string, home: string): Promise<string | undefined> {
  const retired = await findRetiredSkills(root, home);
  if (retired.length === 0) return undefined;
  return `Retired Wolven skills found: ${retired.join(', ')}. Ask wolven-guide to review legacy cleanup.`;
}

/** True when `name` resolves to an executable on `env.PATH`. */
async function onPath(name: string, env: Record<string, string | undefined> | undefined): Promise<boolean> {
  const raw = env?.PATH;
  if (raw === undefined || raw.length === 0) return false;
  for (const dir of raw.split(path.delimiter)) {
    if (dir.length === 0) continue;
    const candidate = path.join(dir, name);
    try {
      if (!(await stat(candidate)).isFile()) continue;
      await access(candidate, constants.X_OK);
      return true;
    } catch {
      // why: a missing or non-executable candidate is not this tool; the next PATH entry may be.
    }
  }
  return false;
}

/** Phase 2 qmd step: runs `qmd update` when present, else reports the install command. */
async function checkQmd(ctx: Context, home: string): Promise<{ updated: boolean; absent: boolean }> {
  // why: the injected env decides both detection and execution, so a test PATH is honoured.
  const env = { ...process.env, ...(ctx.io.env ?? {}) };
  if (!(await onPath('qmd', env))) {
    return { updated: false, absent: true };
  }
  try {
    // why: qmd reads .qmd/index.yml from the harness home, so update runs there.
    await execFileAsync('qmd', ['update'], { cwd: home, env });
    return { updated: true, absent: false };
  } catch {
    return { updated: false, absent: false };
  }
}

interface TwoPhaseSummary {
  apply: StepResult;
  bootstrap: StepResult;
  layers: { created: string[]; skipped: string[]; notes: string[]; warnings: string[] };
  agents: StepResult;
  tlc: TlcOutcome | undefined;
  qmd: { updated: boolean; absent: boolean };
  runtimes: Runtime[];
  keptSets: string[];
}

/** Composes the post-execution summary from the real Phase 1 and Phase 2 results. */
function twoPhaseSummary(input: TwoPhaseSummary): Summary {
  const { apply, bootstrap, layers, agents, tlc, qmd, runtimes, keptSets } = input;
  const done: string[] = [];
  const kept: string[] = [];
  const notes: string[] = [];

  const skillFoldersCount = new Set(
    apply.created.filter((rel) => /^\.agents\/skills\//.test(rel)).map((rel) => rel.split('/')[2]),
  ).size;
  done.push('Harness installed under .wolven-harness/');
  if (skillFoldersCount > 0) done.push(`${skillFoldersCount} skills and their rules`);
  if (agents.created.length > 0) done.push('marked AGENTS.md block added');
  if (agents.skipped.length > 0) done.push('marked AGENTS.md block already up to date');
  const wired = new Set([...bootstrap.created, ...layers.created]).size;
  if (wired > 0) done.push(`${joinNames(runtimes.map(runtimeName))} wired (${wired} files)`);
  if (tlc?.ok === true) done.push(`TLC skills installed (${tlc.installed.join(', ')})`);
  if (qmd.updated) done.push('qmd index updated');

  if (apply.skipped.length > 0) kept.push(`${apply.skipped.length} existing harness files`);
  for (const note of layers.notes) notes.push(note);
  if (qmd.absent) {
    notes.push(`qmd is not on PATH, so it could not update the index. Install it with: ${QMD_INSTALL_COMMAND}`);
  }
  if (keptSets.length > 0) {
    notes.push(
      `Left the ${joinNames(keptSets)} skills in place. You did not pick them this time, but setup never removes anything.`,
    );
  }

  return { done, kept, notes };
}

/** Asks the single ok after showing the marked block; a non-interactive run proceeds without asking. */
async function requestOk(io: Io, block: string, ui: ReturnType<typeof createUi>): Promise<boolean> {
  ui.preview('Setup will add this block to AGENTS.md:', block);
  if (!canPrompt(io)) return true;
  const prompter = io.prompts ?? clackPrompter(io);
  const confirmed = await (prompter.confirm ?? (async () => true))({ message: 'Continue with this setup?' });
  return confirmed;
}

/**
 * Runs `setup`'s steps. In a git top-level it follows the 2-phase single-ok
 * flow: show one summary with the marked AGENTS.md block, ask a single ok,
 * then execute Phase 1 atomic local writes (uniform `.wolven-harness/`
 * layout, `.wolven-harness.json`, marked `AGENTS.md` block, 3-layer runtime
 * wiring) before the best-effort Phase 2 external steps (`--offline` skips
 * them). Outside a git top-level it keeps the skills-only scaffold.
 */
export async function runSetup(argv: string[], io: Io, write?: TemplateWriter): Promise<number> {
  const ctx: Context = {
    root: io.cwd,
    templatesDir: resolveTemplatesDir(),
    io,
  };
  const debug = argv.includes('--debug') || io.env?.WOLVEN_HARNESS_DEBUG === '1';
  const verbose = argv.includes('--verbose');
  const ui = createUi(io);

  const { name, version } = await resolveOwnPackage();
  ui.intro(`${name} ${version}`, [
    "I'll set up your agent harness. Nothing is committed, and existing files are never overwritten.",
  ]);

  try {
    const opts = await traced(io, debug, 'resolveOptions', () => resolveOptions(argv, ctx));
    const outside = opts.mode === 'outside';

    if (outside) {
      ui.warn(
        'This folder is not a git top-level, so setup writes only the core skills, the runtime skills wiring, .wolven-harness.json. Run the "wolven-guide" skill here to scaffold the rest.',
      );
      const manager = await traced(io, debug, 'recordedPackageManager', () => recordedPackageManager(ctx.root));
      const applyResult = await ui.phase('Copying the core skills', 'Copied the core skills', () =>
        traced(io, debug, 'applyTemplates', () => applyTemplates(ctx, CORE_SKILLS, undefined, { skillsOnly: true })),
      );
      const runtimeResult = await ui.phase('Wiring skills', 'Wired skills', () =>
        traced(io, debug, 'wireRuntimeSkills', () => wireRuntimeSkills(opts, ctx)),
      );
      ui.summary(outsideSummary(applyResult, runtimeResult));
      if (verbose)
        ui.files(
          [...applyResult.created, ...runtimeResult.created],
          [...applyResult.skipped, ...runtimeResult.skipped],
        );
      const hint = globalInstallHint(io.execPath, manager);
      if (hint !== undefined) ui.warn(hint);
      ui.nextSteps(outsideNextSteps(opts.runtimes));
      return 0;
    }

    const quietConfig = opts.quietConfig;
    if (quietConfig === undefined) {
      // why: an existing config that says layout: home keeps the root-tracked full install and its package scripts.
      const manager = await traced(io, debug, 'recordedPackageManager', () => recordedPackageManager(ctx.root));
      const wiredNames = opts.runtimes.map(runtimeName).join(' / ');
      const applyResult = await ui.phase('Copying skills and rules', 'Copied skills and rules', () =>
        traced(io, debug, 'applyTemplates', () => applyTemplates(ctx, skillFolders(opts.skillSets), opts.skillSets)),
      );
      const runtimeResult = await ui.phase(`Wiring ${wiredNames}`, `Wired ${wiredNames}`, () =>
        traced(io, debug, 'wireRuntimes', () => wireRuntimes(opts, ctx)),
      );
      const scriptResult = await ui.phase('Adding package scripts', 'Checked package scripts', () =>
        traced(io, debug, 'addValidateScript', () => addValidateScript(ctx)),
      );
      const warning = await traced(io, debug, 'devDependencyWarning', () => devDependencyWarning(ctx, manager));
      ui.summary(buildSummary(applyResult, runtimeResult, scriptResult, opts.runtimes, opts.keptSets));
      if (verbose) {
        const results = [applyResult, runtimeResult, scriptResult];
        ui.files(
          results.flatMap((r) => r.created),
          results.flatMap((r) => r.skipped),
        );
      }
      if (warning !== undefined) ui.warn(warning);
      const hint = globalInstallHint(io.execPath, manager);
      if (hint !== undefined) ui.warn(hint);
      const hasScripts = scriptResult.created.length + scriptResult.skipped.length > 0;
      ui.nextSteps(nextSteps(opts.runtimes, hasScripts, manager));
      return 0;
    }
    const harnessHome = quietConfig.harnessHome ?? '.wolven-harness';
    const homeRoot = path.resolve(ctx.root, harnessHome);
    const homeContext: Context = { ...ctx, root: homeRoot };
    // why: resolveOptions already resolved the manager and a re-read would fail on several lockfiles.
    const manager = quietConfig.packageManager ?? 'none';

    const cleanup = await legacyCleanupHint(ctx.root, homeRoot);
    if (cleanup !== undefined) ui.warn(cleanup);

    const block = await traced(io, debug, 'renderAgentsBlock', () =>
      renderAgentsBlock(ctx, skillFolders(opts.skillSets), opts.skillSets),
    );

    if (!(await requestOk(io, block, ui))) {
      ui.cancelled();
      return 1;
    }

    const apply = await ui.phase('Copying the harness', 'Copied the harness', () =>
      traced(io, debug, 'applyTemplates', () =>
        applyTemplates(homeContext, skillFolders(opts.skillSets), opts.skillSets, { quiet: true, write }),
      ),
    );
    await traced(io, debug, 'writeConfig', () => writeConfig(ctx.root, quietConfig, write));
    const bootstrap = await traced(io, debug, 'wireQuietBootstrap', () => wireQuietBootstrap(opts, ctx, homeRoot));
    const layers = await traced(io, debug, 'wireRuntimeLayers', () => wireRuntimeLayers(opts, ctx, harnessHome));
    const agents = await traced(io, debug, 'applyAgentsBlock', () => applyAgentsBlock(ctx, block, write));

    let tlc: TlcOutcome | undefined;
    let qmd: { updated: boolean; absent: boolean } = { updated: false, absent: false };
    if (!opts.offline) {
      tlc = await traced(io, debug, 'fetchTlcSkills', () => fetchTlcSkills(path.join(homeRoot, '.agents', 'skills')));
      qmd = await traced(io, debug, 'checkQmd', () => checkQmd(ctx, homeRoot));
    }

    for (const warning of layers.warnings) ui.warn(warning);
    for (const warning of tlc?.warnings ?? []) ui.warn(warning);

    ui.summary(
      twoPhaseSummary({ apply, bootstrap, layers, agents, tlc, qmd, runtimes: opts.runtimes, keptSets: opts.keptSets }),
    );
    if (verbose) {
      ui.files(
        [
          '.wolven-harness.json',
          ...apply.created.map((file) => `${harnessHome}/${file}`),
          ...bootstrap.created,
          ...layers.created,
          ...agents.created,
        ],
        [...apply.skipped.map((file) => `${harnessHome}/${file}`), ...bootstrap.skipped, ...layers.skipped],
      );
    }
    const warning = await traced(io, debug, 'devDependencyWarning', () => devDependencyWarning(ctx, manager));
    if (warning !== undefined) ui.warn(warning);
    const hint = globalInstallHint(io.execPath, manager);
    if (hint !== undefined) ui.warn(hint);
    ui.nextSteps(nextSteps(opts.runtimes, false, manager));
  } catch (err) {
    if (err instanceof SetupCancelled) {
      ui.cancelled();
      return 1;
    }
    if (!(err instanceof SetupError)) throw err;
    ui.error(err.message, err.hint);
    return 1;
  }

  return 0;
}
