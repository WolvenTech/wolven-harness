import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseAllDocuments } from 'yaml';
import { parseFrontmatter, skillIdentity } from '../frontmatter.js';
import { RUNTIME_REGISTRY } from '../setup/runtimes.js';
import { projectFiles, projectRoot, readSafe, safeRealPath } from './files.js';
import type { DoctorContext } from './index.js';
import { isEnvFile } from './secrets.js';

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
  /** For each pipeline file, what its commands invoke. */
  ci: string[][];
  entries: string[];
  rules: string[];
  skills: { name?: string; description?: string }[];
  hooks: Hooks;
  envFiles: string[];
}

interface Hooks {
  configured: boolean;
  blocking: boolean;
  feedback: boolean;
  missingScript: boolean;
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
      const value = handler[HANDLER_FIELDS.get(handler.type) ?? ''];
      return typeof value === 'string' && value.trim() !== '';
    });
}

/** A comment, a quoted or escaped text, a run of operators, or a bare word. */
const SHELL_TOKEN =
  /(?<![^\s;|&()])#[^\n]*|'[^']*'|"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]|[\s;|&()<>`]+|[^\s;|&()<>`'"\\]+|./g;

const PACKAGE_MANAGER = /^(npm|pnpm|yarn|bun)$/;
/** Words that may come before the command itself: assignments, shell keywords and plain wrappers. */
const LEADING_WORD = /^(\w+=[\s\S]*|then|do|else|if|\{|time|env|sudo)$/;

/** The simple commands of a script, without here-document bodies or comments, as words from the command's own on. */
function shellCommands(script: string): string[][] {
  let end: string | undefined;
  const lines = script.replace(/\\\r?\n/g, ' ').split('\n');
  const code = lines.filter((line) => {
    if (end !== undefined) {
      if (line.trim() === end) end = undefined;
      return false;
    }
    end = /(?<!<)<<-?\s*['"]?([A-Za-z_]\w{0,63})/.exec(line)?.[1];
    return true;
  });
  let words = [''];
  const commands = [words];
  for (const part of code.join('\n').match(SHELL_TOKEN) ?? []) {
    let text = part;
    if (/^[\s;|&()<>`]/.test(part)) {
      if (/[\n;|&()`]/.test(part)) {
        words = [''];
        commands.push(words);
      } else words.push('');
      continue;
    }
    if (part.startsWith('#') && words.at(-1) === '') continue;
    if (part.length > 1 && part.startsWith("'")) text = part.slice(1, -1);
    else if (part.length > 1 && part.startsWith('"')) text = part.slice(1, -1).replace(/\\(["\\$`])/g, '$1');
    else if (part.startsWith('\\')) text = part.slice(1);
    words[words.length - 1] += text;
  }
  return commands.map((command) => {
    const own = command.filter((word) => word !== '');
    const start = own.findIndex((word) => !LEADING_WORD.test(word));
    return start < 0 ? [] : own.slice(start);
  });
}

/** The script paths a hook command is certain to run: a command's own name, or an interpreter's first argument. */
function scriptPaths(command: string, nested = false): string[] {
  const paths: string[] = [];
  // why: what a substitution prints is unknown, so a path built on it is not checked.
  for (const [first = '', ...args] of shellCommands(command.replace(/\$\([^()]*\)|`[^`]*`/g, '$_'))) {
    // why: after a cd, a relative path no longer starts at the project folder.
    if (first === 'cd' || first === 'pushd') break;
    const rest = operands(args, /^(-r|--require|--import|--loader)$/);
    const flags = args.slice(0, args.length - rest.length);
    const tool = path.posix.basename(first);
    if (/^(bash|sh)$/.test(tool)) {
      if (!flags.some((flag) => /^-[a-z]*c$/.test(flag))) paths.push(rest[0] ?? '');
      else if (!nested) paths.push(...scriptPaths(rest[0] ?? '', true));
    } else if (!/^(node|python3?|tsx|bun)$/.test(tool)) paths.push(first);
    else if (!flags.some((flag) => /^(-[cepm]|--eval|--print)$/.test(flag))) paths.push(rest[0] ?? '');
  }
  // why: expanding after unquoting also covers a variable quoted apart from the rest of its path.
  return paths
    .map((word) => word.replace(/^\$\{?CLAUDE_PROJECT_DIR\}?\//, ''))
    .filter((file) => /\.(mjs|cjs|js|ts|sh|py|rb)$/.test(file) && !/^~|[$*?[\]{}]/.test(file));
}

async function readHooks(root: string): Promise<Hooks> {
  const hooks: Hooks = { configured: false, blocking: false, feedback: false, missingScript: false };
  const configs = RUNTIME_REGISTRY.flatMap(({ hookEvents }) =>
    hookEvents === undefined ? [] : hookEvents.files.map((file) => ({ ...hookEvents, file })),
  );
  for (const config of configs) {
    const events = record(json(await readSafe(path.join(root, config.file))).hooks);
    for (const [event, entries] of Object.entries(events)) {
      const found = handlers(entries);
      if (found.length === 0) continue;
      hooks.configured = true;
      hooks.blocking ||= config.blocking.includes(event);
      hooks.feedback ||= config.feedback.includes(event);
      for (const { command } of found) {
        if (typeof command !== 'string') continue;
        for (const script of scriptPaths(command)) {
          if ((await safeRealPath(path.resolve(root, script))) === undefined) hooks.missingScript = true;
        }
      }
    }
  }
  return hooks;
}

const CI_FILE =
  /^(\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|bitbucket-pipelines\.yml|azure-pipelines\.yml|Jenkinsfile)$/;

// why: a pipeline this long is generated or hostile, and parsing it is not worth the time.
const MAX_CI_LENGTH = 100 * 1024;

/** YAML keys whose strings a pipeline executes. */
const COMMAND_KEYS = /^(run|script|before_script|after_script|command|bash|pwsh|powershell)$/;

/** Keys whose subtree holds settings or inputs, never a step's commands. */
const SETTING_KEYS = /^(env|with|variables|environment)$/;

/** Every executable string under `value`; `seen` stops cyclic aliases. */
function yamlCommands(value: unknown, seen = new Set<unknown>()): string[] {
  if (typeof value !== 'object' || value === null || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([key, child]) => {
    if (SETTING_KEYS.test(key)) return [];
    const own = COMMAND_KEYS.test(key) ? [child].flat(10).filter((item) => typeof item === 'string') : [];
    return [...own, ...yamlCommands(child, seen)];
  });
}

const GROOVY_STRING = `'''[\\s\\S]*?'''|"""[\\s\\S]*?"""|'(?:\\\\.|[^'\\\\\\n])*'|"(?:\\\\.|[^"\\\\\\n])*"`;

/** A comment, a shell step with its command captured, or any other string, so none is read inside another. */
const JENKINS_TOKEN = new RegExp(
  [
    '//[^\\n]*',
    '/\\*[\\s\\S]*?\\*/',
    `(?<![\\w.$])(?:sh|bat|powershell|pwsh)(?:\\s*\\(\\s*|[ \\t]+)(?:\\w+\\s*:\\s*(?:\\w+|${GROOVY_STRING})\\s*,\\s*)*(?:script\\s*:\\s*)?(${GROOVY_STRING})`,
    GROOVY_STRING,
  ].join('|'),
  'g',
);

/** The scripts a pipeline file executes; empty when it cannot be parsed. */
function ciScripts(file: string, text: string): string[] {
  if (text.length > MAX_CI_LENGTH) return [];
  try {
    return file.endsWith('Jenkinsfile')
      ? [...text.matchAll(JENKINS_TOKEN)].flatMap(([, quoted]) => {
          if (quoted === undefined) return [];
          const quotes = /^('''|""")/.test(quoted) ? 3 : 1;
          return [quoted.slice(quotes, -quotes)];
        })
      : parseAllDocuments(text, { logLevel: 'silent' }).flatMap((document) =>
          'errors' in document && document.errors.length === 0 ? yamlCommands(document.toJS()) : [],
        );
  } catch {
    // why: an alias bomb or a runaway nesting makes the parser throw, and scoring never does.
    return [];
  }
}

/** `words` from the first one that is neither a flag nor the value of a flag matching `valued`. */
function operands(words: string[], valued = /^$/): string[] {
  let index = 0;
  while (/^[-+]/.test(words[index] ?? '')) index += valued.test(words[index] ?? '') ? 2 : 1;
  return words.slice(index);
}

const PACKAGE_FLAGS = /^(--filter|-F|--dir|-C|--prefix|--cwd|--workspace)$/;
const NPM_FLAGS = /^(--prefix|--workspace|-w)$/;
// why: a limit instead of recursion, since a hostile file can chain thousands of runners.
const MAX_RUNNERS = 8;

/** What one command invokes, through runners such as `npx`: a tool's name, or `run:<script, target or subcommand>`. */
function invoked(command: string[]): string[] {
  let words = command;
  for (let depth = 0; depth < MAX_RUNNERS; depth++) {
    const [first = '', ...args] = words;
    const tool = path.posix.basename(first).replace(/(?<=.)@.*/, '');
    if (/^(npx|pnpx|bunx)$/.test(tool)) words = operands(args, /^(-p|--package)$/);
    else if (/^(uv|poetry|bundle)$/.test(tool) && /^(run|exec)$/.test(args[0] ?? '')) {
      words = operands(args.slice(1), /^--(with|extra|group)$/);
    } else if (/^python3?$/.test(tool) && args[0] === '-m') words = args.slice(1);
    else if (PACKAGE_MANAGER.test(tool)) {
      const flags = tool === 'npm' ? NPM_FLAGS : PACKAGE_FLAGS;
      const [sub = '', ...rest] = operands(args, flags);
      if (/^(exec|dlx|x)$/.test(sub)) words = operands(rest);
      else if (sub === 'run' || sub === 'run-script') return [`run:${operands(rest, flags)[0]}`];
      else if (sub === 'test' || sub === 't') return ['run:test'];
      // why: unlike npm, the others run a script or an installed binary by its bare name.
      else return tool === 'npm' ? [] : [`run:${sub}`, sub];
    } else return named(tool, args);
  }
  return [];
}

/** A tool that is not a runner: its own name, or the targets or subcommand it runs. */
function named(tool: string, args: string[]): string[] {
  if (tool === 'node') {
    const script = operands(args, /^(-r|--require|--import|--loader)$/);
    return args.slice(0, args.length - script.length).includes('--test') ? ['run:test'] : [];
  }
  if (tool === 'make') return operands(args, /^-[Cf]$/).map((target) => `run:${target}`);
  if (/^(gradle|gradlew|mvn|mvnw)$/.test(tool)) {
    if (args.some((arg) => /^-D(skipTests|maven\.test\.skip)(=true)?$/.test(arg))) return [];
    const all = tool.startsWith('mvn') ? 'verify' : 'check';
    return args
      .filter((arg, index) => !arg.startsWith('-') && args[index - 1] !== '-x')
      .map((task) => `run:${task === all ? 'test' : task.replace(/^.*:/, '')}`);
  }
  if (tool === 'turbo') {
    const flag = args.findIndex((arg) => arg.startsWith('-'));
    return args[0] === 'run' ? args.slice(1, flag < 0 ? undefined : flag).map((task) => `run:${task}`) : [];
  }
  if (/^(cargo|go|dotnet)$/.test(tool)) {
    const sub = operands(args)[0];
    return [`run:${sub === 'nextest' ? 'test' : sub}`];
  }
  return [tool];
}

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

async function gather(ctx: DoctorContext, listed: string[]): Promise<Facts> {
  const project = projectRoot(ctx);
  const read = async (file: string) => (await readSafe(path.join(project, file))) ?? '';
  const home = (folder: string) => path.join(ctx.harnessHome, folder);

  const inside = async (folder: string) =>
    (await readdir(home(folder)).catch(() => [])).map((name) => path.join(home(folder), name));
  const skillFiles = (await inside('.agents/skills')).map((folder) => path.join(folder, 'SKILL.md'));
  const entries = [...ENTRY_FILES.map((file) => path.join(ctx.root, file)), home('AGENTS.md')];

  return {
    files: listed.filter(
      (file) =>
        !file
          .split('/')
          .slice(0, -1)
          .some((folder) => OUTSIDE_FOLDERS.has(folder)),
    ),
    packageJson: json(await read('package.json')),
    pyproject: await read('pyproject.toml'),
    makefile: await read('Makefile'),
    // why: names and comments do not run, so only executed commands count.
    ci: (
      await Promise.all(
        listed
          .filter((file) => CI_FILE.test(file))
          .map(async (file) => {
            const text = await readSafe(path.join(project, file));
            return text === undefined ? [] : [ciScripts(file, text).flatMap(shellCommands).flatMap(invoked)];
          }),
      )
    ).flat(),
    entries: await texts(entries),
    rules: await texts((await inside('.agents/rules')).filter((file) => file.endsWith('.md'))),
    skills: (await texts(skillFiles)).map((text) =>
      skillIdentity(parseFrontmatter(text.replaceAll('\r\n', '\n')) ?? {}),
    ),
    hooks: await readHooks(ctx.root),
    envFiles: listed.filter(isEnvFile),
  };
}

function hasFile(facts: Facts, pattern: RegExp): boolean {
  return facts.files.some((file) => pattern.test(file));
}

function hasDependency(facts: Facts, names: readonly string[]): boolean {
  const { dependencies, devDependencies } = facts.packageJson;
  const all = { ...record(dependencies), ...record(devDependencies) };
  return names.some((name) => Object.hasOwn(all, name));
}

/** A `package.json` script or a Makefile target under one of `names`. */
function hasScript(facts: Facts, names: readonly string[]): boolean {
  const scripts = record(facts.packageJson.scripts);
  return names.some((name) => {
    const script = scripts[name];
    if (typeof script === 'string' && script.trim() !== '' && !script.includes('no test specified')) return true;
    return new RegExp(`^${name}\\s*:(?!=)`, 'm').test(facts.makefile);
  });
}

function hasPyTool(facts: Facts, names: string): boolean {
  return new RegExp(`^\\[tool\\.(${names})\\b`, 'm').test(facts.pyproject);
}

const GO_OR_RUST = /(^|\/)(go\.mod|Cargo\.toml)$/;
const TEST_FILE =
  /(\.(test|spec)\.[cm]?[jt]sx?|(^|\/)test_[^/]*\.py|_test\.(py|go)|(^|\/)tests\/[^/]+\.rs|(^|\/)(tests?|__tests__)\/.+\.([cm]?[jt]sx?|py|go|rb)|_spec\.rb|(^|\/)src\/test\/.+\.(java|kt)|[^/]Test\.php)$/;
const CI_TESTS = /^(vitest|jest|mocha|ava|pytest|tox|rspec|phpunit|run:test(:.*)?)$/;
const CI_STATIC =
  /^(eslint|oxlint|biome|ruff|flake8|pylint|golangci-lint|tsc|mypy|pyright|run:(lint|typecheck|type-check|clippy)(:.*)?)$/;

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
    'a standing rule longer than 500 lines',
    (f) => f.rules.length > 0 && f.rules.every((text) => text.trimEnd().split('\n').length <= 500),
  ),
  check('context', 1, 'no README', (f) => hasFile(f, /^readme(\.\w+)?$/i)),
  check('skills', 4, 'no skill in .agents/skills', (f) => f.skills.length > 0),
  check(
    'skills',
    3,
    'a skill without a name or description',
    (f) => f.skills.length > 0 && f.skills.every((skill) => skill.name && skill.description),
  ),
  check(
    'skills',
    2,
    'a skill description under 40 characters',
    (f) => f.skills.length > 0 && f.skills.every((skill) => (skill.description?.length ?? 0) >= 40),
  ),
  check('hooks', 4, 'no agent hooks config', (f) => f.hooks.configured),
  check('hooks', 4, 'no hook that can block an action', (f) => f.hooks.blocking),
  check('hooks', 2, 'no hook that gives feedback after an action', (f) => f.hooks.feedback),
  check('hooks', 2, 'a hook script that is missing', (f) => f.hooks.configured && !f.hooks.missingScript),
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
      f.packageJson.prettier !== undefined ||
      hasFile(f, /(^|\/)(\.prettierrc(\.\w+)?|prettier\.config\.[cm]?[jt]s|biome\.jsonc?|\.?rustfmt\.toml)$/) ||
      hasFile(f, GO_OR_RUST) ||
      hasPyTool(f, 'black|ruff'),
  ),
  check('sensors', 2, 'no test files', (f) => hasFile(f, TEST_FILE)),
  check('ci', 4, 'no CI pipeline', (f) => f.ci.length > 0),
  check('ci', 4, 'no test command found in CI', (f) => f.ci.flat().some((name) => CI_TESTS.test(name))),
  check('ci', 3, 'no lint or type-check command found in CI', (f) => f.ci.flat().some((name) => CI_STATIC.test(name))),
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
