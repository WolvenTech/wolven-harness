import { lstat, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { parseFrontmatter, skillIdentity } from '../frontmatter.js';
import { RUNTIME_REGISTRY } from '../setup/runtimes.js';
import { projectFiles, projectRoot, readSafe } from './files.js';
import type { DoctorContext } from './index.js';
import { unignoredEnvFiles } from './secrets.js';

/** Instruction files a runtime loads from the open folder. */
const ENTRY_FILES = ['AGENTS.md', 'CLAUDE.local.md', ...RUNTIME_REGISTRY.flatMap((row) => row.entryFile?.path ?? [])];

type Dimension = 'context' | 'skills' | 'hooks' | 'sensors' | 'ci' | 'hygiene';

/** Everything the checks read, gathered once. */
interface Facts {
  /** Project files, without vendored, built and harness folders. */
  files: string[];
  packageJson: Record<string, unknown>;
  pyproject: string;
  makefile: string;
  ci: boolean;
  entries: string[];
  /** One entry per rule file: true when it was read and is within the line limit. */
  rules: boolean[];
  skills: { name?: string; description?: string }[];
  hooks: Hooks;
  envFiles: string[];
}

interface Hooks {
  configured: boolean;
  blocking: boolean;
  feedback: boolean;
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function json(text: string | undefined): Record<string, unknown> {
  try {
    return record(JSON.parse(text ?? ''));
  } catch {
    return {};
  }
}

function isText(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== '';
}

/** The field each handler type cannot run without; an entry without a type is a command. */
const HANDLER_FIELDS = new Map<unknown, string>([
  [undefined, 'command'],
  ['command', 'command'],
  ['prompt', 'prompt'],
  ['agent', 'prompt'],
  ['http', 'url'],
]);

/** The handlers of one event, listed directly or nested under matcher groups. */
function handlers(entries: unknown): Record<string, unknown>[] {
  if (!Array.isArray(entries)) return [];
  return entries
    .map(record)
    .flatMap((entry) => (Array.isArray(entry.hooks) ? entry.hooks.map(record) : [entry]))
    .filter((handler) => {
      const field = HANDLER_FIELDS.get(handler.type);
      if (field === undefined) return false;
      return isText(handler[field]);
    });
}

async function readHooks(root: string): Promise<Hooks> {
  const hooks: Hooks = { configured: false, blocking: false, feedback: false };
  const configs = RUNTIME_REGISTRY.flatMap(({ hookEvents }) =>
    hookEvents === undefined ? [] : hookEvents.files.map((file) => ({ ...hookEvents, file })),
  );
  for (const config of configs) {
    const events = record(json(await readSafe(path.join(root, config.file))).hooks);
    for (const [event, entries] of Object.entries(events)) {
      if (handlers(entries).length === 0) continue;
      hooks.configured = true;
      hooks.blocking ||= config.blocking.includes(event);
      hooks.feedback ||= config.feedback.includes(event);
    }
  }
  return hooks;
}

const CI_FILE =
  /^(\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|bitbucket-pipelines\.yml|azure-pipelines\.ya?ml|Jenkinsfile)$/;

/** Folders that hold no project source: vendored, built, harness and runtime folders. */
const OUTSIDE_FOLDERS = new Set([
  'node_modules',
  'vendor',
  'dist',
  'build',
  'target',
  '.venv',
  '.agents',
  '.wolven-harness',
  ...RUNTIME_REGISTRY.flatMap((row) => row.folderMarkers),
]);

async function texts(files: string[]): Promise<string[]> {
  const read = await Promise.all(files.map(readSafe));
  return read.filter((text) => text !== undefined);
}

/** False only when nothing is at `file`, so an entry that cannot be read still counts. */
function isPresent(file: string): Promise<boolean> {
  return lstat(file).then(
    () => true,
    (error: NodeJS.ErrnoException) => error.code !== 'ENOENT' && error.code !== 'ENOTDIR',
  );
}

function isFolder(file: string): Promise<boolean> {
  return stat(file).then(
    (info) => info.isDirectory(),
    () => false,
  );
}

async function readRuleFiles(files: string[]): Promise<Facts['rules']> {
  const folders = await Promise.all(files.map(isFolder));
  const rules: boolean[] = [];
  // why: one file at a time, so many large files never sit in memory together.
  for (const file of files.filter((name, index) => name.endsWith('.md') && !folders[index])) {
    const text = await readSafe(file);
    rules.push(text !== undefined && lineCount(text) <= 500);
  }
  return rules;
}

async function readSkills(files: string[]): Promise<Facts['skills']> {
  const present = await Promise.all(files.map(async (file) => (await isPresent(file)) && !(await isFolder(file))));
  const skills: Facts['skills'] = [];
  for (const file of files.filter((_, index) => present[index])) {
    const text = (await readSafe(file)) ?? '';
    skills.push(skillIdentity(parseFrontmatter(text.replaceAll('\r\n', '\n')) ?? {}));
  }
  return skills;
}

async function gather(ctx: DoctorContext, listed: string[]): Promise<Facts> {
  const project = projectRoot(ctx);
  const read = async (file: string) => (await readSafe(path.join(project, file))) ?? '';
  const home = (folder: string) => path.join(ctx.harnessHome, folder);
  const homePrefix = `${path.relative(project, ctx.harnessHome).split(path.sep).join('/')}/`;
  const outsideHome = listed.filter((file) => !file.startsWith(homePrefix));

  const inside = async (folder: string) =>
    (await readdir(home(folder)).catch(() => [])).map((name) => path.join(home(folder), name));
  const skillFiles = (await inside('.agents/skills')).map((folder) => path.join(folder, 'SKILL.md'));
  const entries = [...ENTRY_FILES.map((file) => path.join(ctx.root, file)), home('AGENTS.md')];

  return {
    files: outsideHome.filter(
      (file) =>
        !file
          .split('/')
          .slice(0, -1)
          .some((folder) => OUTSIDE_FOLDERS.has(folder)),
    ),
    packageJson: json(await read('package.json')),
    pyproject: await read('pyproject.toml'),
    makefile: await read('Makefile'),
    ci: outsideHome.some((file) => CI_FILE.test(file)),
    entries: await texts(entries),
    rules: await readRuleFiles(await inside('.agents/rules')),
    skills: await readSkills(skillFiles),
    hooks: await readHooks(ctx.root),
    envFiles: await unignoredEnvFiles(ctx),
  };
}

function hasFile(facts: Facts, pattern: RegExp): boolean {
  return facts.files.some((file) => pattern.test(file));
}

function hasDependency(facts: Facts, names: readonly string[]): boolean {
  const { dependencies, devDependencies } = facts.packageJson;
  return [dependencies, devDependencies].some((set) => names.some((name) => isText(record(set)[name])));
}

/** A `package.json` script or a Makefile target under one of `names`. */
function hasScript(facts: Facts, names: readonly string[]): boolean {
  const scripts = record(facts.packageJson.scripts);
  return names.some((name) => {
    const script = scripts[name];
    if (typeof script === 'string' && script.trim() !== '' && !script.includes('no test specified')) return true;
    // why: `:=`, `::=` and `:::=` assign a variable.
    return new RegExp(`^ *${name}[ \\t]*:(?!:{0,2}=)`, 'm').test(facts.makefile);
  });
}

function hasPyTool(facts: Facts, names: string): boolean {
  return new RegExp(`^[ \\t]*\\[tool\\.(${names})[\\].]`, 'm').test(facts.pyproject);
}

const GO_OR_RUST = /(^|\/)(go\.mod|Cargo\.toml)$/;
const TEST_FILE =
  /(\.(test|spec)\.[cm]?[jt]sx?|(^|\/)test_[^/]*\.py|_test\.(py|go)|(^|\/)tests\/[^/]+\.rs|(^|\/)(tests?|__tests__)\/.+\.([cm]?[jt]sx?|py|go|rb)|_spec\.rb|(^|\/)src\/test\/.+\.(java|kt)|[^/]Test\.php)$/;
interface Check {
  dimension: Dimension;
  points: number;
  /** What is missing when the check fails. */
  gap: string;
  passes: (facts: Facts) => boolean;
}

function check(dimension: Dimension, points: number, gap: string, passes: Check['passes']): Check {
  return { dimension, points, gap, passes };
}

/** Physical lines; the final line terminator does not start another one. */
function lineCount(text: string): number {
  return text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
}

/** Table order breaks ties between gaps of equal points. */
const CHECKS: readonly Check[] = [
  check('context', 4, 'no agent instructions file such as AGENTS.md', (f) => f.entries.length > 0),
  check('context', 3, 'an instructions file that is too short or lacks headings', (f) =>
    f.entries.some(
      (text) =>
        text.split('\n').filter((line) => line.trim() !== '').length >= 20 &&
        (text.match(/^#{1,6}\s/gm)?.length ?? 0) >= 2,
    ),
  ),
  check('context', 4, 'no standing rule in .agents/rules', (f) => f.rules.length > 0),
  check(
    'context',
    2,
    'a standing rule that is over 500 lines or cannot be read',
    (f) => f.rules.length > 0 && f.rules.every(Boolean),
  ),
  check('context', 1, 'no README', (f) => hasFile(f, /^readme(\.\w+)?$/i)),
  check('skills', 4, 'no skill in .agents/skills', (f) => f.skills.length > 0),
  check(
    'skills',
    3,
    'a skill without a name or description',
    (f) => f.skills.length > 0 && f.skills.every((skill) => skill.name?.trim() && skill.description?.trim()),
  ),
  check(
    'skills',
    2,
    'a skill description under 40 characters',
    (f) => f.skills.length > 0 && f.skills.every((skill) => (skill.description?.trim().length ?? 0) >= 40),
  ),
  check('hooks', 4, 'no agent hooks config', (f) => f.hooks.configured),
  check('hooks', 4, 'no hook that can block an action', (f) => f.hooks.blocking),
  check('hooks', 2, 'no hook that gives feedback after an action', (f) => f.hooks.feedback),
  check(
    'sensors',
    6,
    'no script runs the tests',
    (f) =>
      hasScript(f, ['test']) ||
      hasDependency(f, ['vitest', 'jest', 'mocha', 'ava', '@playwright/test']) ||
      hasFile(f, /(^|\/)(pytest\.ini|tox\.ini)$|_test\.go$/) ||
      hasPyTool(f, 'pytest') ||
      (hasFile(f, /(^|\/)Cargo\.toml$/) && hasFile(f, /(^|\/)tests\/[^/]+\.rs$/)),
  ),
  check(
    'sensors',
    5,
    'no linter configured',
    (f) =>
      hasScript(f, ['lint']) ||
      hasDependency(f, ['eslint', '@biomejs/biome', 'oxlint']) ||
      hasFile(
        f,
        /(^|\/)(\.eslintrc(\.\w+)?|eslint\.config\.[cm]?[jt]s|biome\.jsonc?|\.?ruff\.toml|\.flake8|\.golangci\.(ya?ml|toml)|\.?clippy\.toml)$/,
      ) ||
      hasPyTool(f, 'ruff|flake8|pylint'),
  ),
  check(
    'sensors',
    4,
    'no type checker configured',
    (f) =>
      hasScript(f, ['typecheck', 'type-check']) ||
      hasFile(f, /(^|\/)(tsconfig(\.[\w-]+)?\.json|mypy\.ini|pyrightconfig\.json)$/) ||
      hasFile(f, GO_OR_RUST) ||
      hasPyTool(f, 'mypy|pyright|ty'),
  ),
  check(
    'sensors',
    3,
    'no formatter configured',
    (f) =>
      hasScript(f, ['format', 'fmt']) ||
      hasDependency(f, ['prettier', '@biomejs/biome', 'oxfmt']) ||
      isText(f.packageJson.prettier) ||
      record(f.packageJson.prettier) === f.packageJson.prettier ||
      hasFile(f, /(^|\/)(\.prettierrc(\.\w+)?|prettier\.config\.[cm]?[jt]s|biome\.jsonc?|\.?rustfmt\.toml)$/) ||
      hasFile(f, GO_OR_RUST) ||
      hasPyTool(f, 'black|ruff'),
  ),
  check('sensors', 2, 'no test files', (f) => hasFile(f, TEST_FILE)),
  check('ci', 4, 'no CI pipeline', (f) => f.ci),
  check('hygiene', 4, 'an env file that git does not ignore', (f) => f.envFiles.length === 0),
  check('hygiene', 3, 'no dependency lockfile', (f) =>
    hasFile(
      f,
      /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|uv\.lock|poetry\.lock|pdm\.lock|Pipfile\.lock|requirements\.txt|go\.sum|Cargo\.lock|Gemfile\.lock|composer\.lock|deno\.lock)$/,
    ),
  ),
];

/** A level's needs: each entry is met when any of its dimensions reaches the percent. */
const LEVELS: readonly { name: string; needs: readonly [readonly Dimension[], number][]; total?: number }[] = [
  { name: 'Unharnessed', needs: [] },
  { name: 'Documented', needs: [[['context'], 40]] },
  {
    name: 'Guided',
    needs: [
      [['context'], 60],
      [['skills', 'hooks'], 30],
      [['hygiene'], 50],
    ],
  },
  {
    name: 'Sensing',
    needs: [
      [['sensors'], 60],
      [['ci'], 50],
    ],
  },
  { name: 'Self-correcting', needs: [[['hooks'], 70]], total: 80 },
];

function points(checks: readonly Check[]): number {
  return checks.reduce((total, check) => total + check.points, 0);
}

/** The score line for a set of passed checks. */
function formatScore(passed: ReadonlySet<Check>): string {
  const reaches = (checks: readonly Check[], percent: number) =>
    points(checks.filter((check) => passed.has(check))) * 100 >= percent * points(checks);
  const inDimension = (dimension: Dimension) => CHECKS.filter((check) => check.dimension === dimension);
  let level = 0;
  let blocking: Dimension[] = [];
  for (const { needs, total } of LEVELS.slice(1)) {
    const unmet = needs.filter(([dimensions, percent]) =>
      dimensions.every((dimension) => !reaches(inDimension(dimension), percent)),
    );
    if (unmet.length > 0 || (total !== undefined && !reaches(CHECKS, total))) {
      blocking = unmet.flatMap(([dimensions]) => dimensions);
      break;
    }
    level++;
  }

  const failing = CHECKS.filter(
    (check) => !passed.has(check) && (blocking.length === 0 || blocking.includes(check.dimension)),
  );
  const next = failing.sort((a, b) => b.points - a.points)[0];
  const percent = Math.floor((points([...passed]) * 100) / points(CHECKS));
  const gap = next === undefined ? '' : `, next: ${next.gap}`;
  return `score: L${level} ${LEVELS[level]?.name} (${percent}%)${gap}`;
}

/** The `score:` line, or `undefined` when git cannot list the project; never throws. */
export async function scoreLine(ctx: DoctorContext): Promise<string | undefined> {
  try {
    const listed = await projectFiles(ctx);
    if (listed === undefined) return undefined;
    const facts = await gather(ctx, listed);
    return formatScore(new Set(CHECKS.filter((check) => check.passes(facts))));
  } catch {
    return undefined;
  }
}
