import path from 'node:path';
import { parseAllDocuments } from 'yaml';
import { parseFrontmatter, skillIdentity } from '../frontmatter.js';
import { RUNTIME_REGISTRY } from '../setup/runtimes.js';
import { projectFiles, projectRoot, readSafe, safeRealPath, walk } from './files.js';
import type { DoctorContext } from './index.js';
import { ENTRY_FILES, type SecretScan, secretScan } from './secrets.js';

type Dimension = 'context' | 'skills' | 'hooks' | 'sensors' | 'ci' | 'hygiene';

/** Everything the checks read, gathered once. */
interface Facts {
  /** Project files, without vendored, built and harness folders. */
  files: string[];
  packageJson: Record<string, unknown>;
  pyproject: string;
  makefile: string;
  ci: string[];
  entries: string[];
  rules: string[];
  skills: { name?: string; description?: string }[];
  hooks: Hooks;
  secrets: SecretScan;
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

/** The words of a shell command, with quotes and backslashes resolved; operators separate words. */
function shellWords(command: string): string[] {
  const parts = command.match(/'[^']*'|"(?:\\[\s\S]|[^"\\])*"|\\[\s\S]|[\s;|&()<>=`]+|[^\s;|&()<>=`'"\\]+|./g) ?? [];
  const words = [''];
  for (const part of parts) {
    if (/^[\s;|&()<>=`]/.test(part)) words.push('');
    else if (part.length > 1 && part.startsWith("'")) words[words.length - 1] += part.slice(1, -1);
    else if (part.length > 1 && part.startsWith('"'))
      words[words.length - 1] += part.slice(1, -1).replace(/\\(["\\$`])/g, '$1');
    else words[words.length - 1] += part.startsWith('\\') ? part.slice(1) : part;
  }
  return words.filter((word) => word !== '');
}

/** The script paths a hook command names. */
function scriptPaths(command: string): string[] {
  const words = shellWords(command);
  return words.flatMap((word, index) => {
    // why: the word after a shell's -c is itself a command, not a path.
    if (/^-[a-z]*c$/.test(words[index - 1] ?? '') && /\s/.test(word)) return scriptPaths(word);
    // why: expanding after unquoting also covers a variable quoted apart from the rest of its path.
    const file = word.replace(/^\$\{?CLAUDE_PROJECT_DIR\}?\//, '');
    return /\.(mjs|cjs|js|ts|sh|py|rb)$/.test(file) && !/^[$~]/.test(file) ? [file] : [];
  });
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

/** YAML keys whose strings a pipeline executes. */
const COMMAND_KEYS = new Set([
  'run',
  'script',
  'before_script',
  'after_script',
  'command',
  'bash',
  'pwsh',
  'powershell',
]);

/** Every executable string under `value`; `seen` stops cyclic aliases. */
function yamlCommands(value: unknown, seen = new Set<unknown>()): string[] {
  if (typeof value !== 'object' || value === null || seen.has(value)) return [];
  seen.add(value);
  return Object.entries(value).flatMap(([key, child]) => {
    const own = COMMAND_KEYS.has(key) ? [child].flat(10).filter((item) => typeof item === 'string') : [];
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

/** The commands a pipeline file executes, without shell comment lines; empty when it cannot be parsed. */
function ciCommands(file: string, text: string): string {
  let commands: string[];
  try {
    commands = file.endsWith('Jenkinsfile')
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
    return '';
  }
  return commands.join('\n').replace(/^\s*#.*$/gm, '');
}

/** Folders whose files are not project source: vendored, built, harness and runtime folders. */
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

/** True when a folder on the way to `file` is outside project source. */
function outsideSource(file: string): boolean {
  return file
    .split('/')
    .slice(0, -1)
    .some((segment) => OUTSIDE_FOLDERS.has(segment));
}

async function texts(files: string[]): Promise<string[]> {
  const read = await Promise.all(files.map(readSafe));
  return read.filter((text) => text !== undefined);
}

async function gather(ctx: DoctorContext, listed: string[], secrets: SecretScan): Promise<Facts> {
  const project = projectRoot(ctx);
  const read = async (file: string) => (await readSafe(path.join(project, file))) ?? '';
  const home = (folder: string) => path.join(ctx.harnessHome, folder);

  const skillsDir = home('.agents/skills');
  const skillFiles = (await walk(skillsDir)).filter((file) => {
    const parts = path.relative(skillsDir, file).split(path.sep);
    return parts.length === 2 && parts[1] === 'SKILL.md';
  });
  const entries = [...ENTRY_FILES.map((file) => path.join(ctx.root, file)), home('AGENTS.md')];

  return {
    files: listed.filter((file) => !outsideSource(file)),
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
            return text === undefined ? [] : [ciCommands(file, text)];
          }),
      )
    ).flat(),
    entries: await texts(entries),
    rules: await texts((await walk(home('.agents/rules'))).filter((file) => file.endsWith('.md'))),
    skills: (await texts(skillFiles)).map((text) =>
      skillIdentity(parseFrontmatter(text.replaceAll('\r\n', '\n')) ?? {}),
    ),
    hooks: await readHooks(ctx.root),
    secrets,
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
    if (typeof script === 'string' && !script.includes('no test specified')) return true;
    return new RegExp(`^${name}\\s*:(?!=)`, 'm').test(facts.makefile);
  });
}

function hasPyTool(facts: Facts, names: string): boolean {
  return new RegExp(`^\\[tool\\.(${names})\\b`, 'm').test(facts.pyproject);
}

const GO_OR_RUST = /(^|\/)(go\.mod|Cargo\.toml)$/;
const TEST_FILE =
  /(\.(test|spec)\.[cm]?[jt]sx?|(^|\/)test_[^/]*\.py|_test\.(py|go)|(^|\/)tests\/[^/]+\.rs|(^|\/)(tests?|__tests__)\/.+\.([cm]?[jt]sx?|py|go|rb))$/;
const CI_TESTS =
  /\b(npm|pnpm|yarn|bun)\s+(run\s+)?test\b|\b(vitest|jest|pytest|tox|rspec|phpunit)\b|\b(go|dotnet|mvn|make)\s+test\b|\bcargo\s+(nextest|test)\b|\bnode\s+(--\S+\s+)*--test\b|\bgradlew?\s+(test|check)\b/i;
const CI_STATIC =
  /\b(lint|eslint|biome|ruff|flake8|pylint|clippy|golangci-lint|tsc|typecheck|type-check|mypy|pyright)\b/i;

interface Check {
  dimension: Dimension;
  points: number;
  /** What is missing when the check fails. */
  gap: string;
  passes: (facts: Facts) => boolean;
}

/** Table order breaks ties between gaps of equal points. */
const CHECKS: readonly Check[] = [
  {
    dimension: 'context',
    points: 4,
    gap: 'no agent instructions file such as AGENTS.md',
    passes: (f) => f.entries.length > 0,
  },
  {
    dimension: 'context',
    points: 3,
    gap: 'an instructions file that is too short or lacks headings',
    passes: (f) =>
      f.entries.some(
        (text) =>
          text.split('\n').filter((line) => line.trim() !== '').length >= 20 &&
          (text.match(/^#{1,6}\s/gm)?.length ?? 0) >= 2,
      ),
  },
  { dimension: 'context', points: 4, gap: 'no standing rule in .agents/rules', passes: (f) => f.rules.length > 0 },
  {
    dimension: 'context',
    points: 2,
    gap: 'a standing rule longer than 500 lines',
    passes: (f) => f.rules.length > 0 && f.rules.every((text) => text.trimEnd().split('\n').length <= 500),
  },
  { dimension: 'context', points: 1, gap: 'no README', passes: (f) => hasFile(f, /^readme(\.\w+)?$/i) },
  { dimension: 'skills', points: 4, gap: 'no skill in .agents/skills', passes: (f) => f.skills.length > 0 },
  {
    dimension: 'skills',
    points: 3,
    gap: 'a skill without a name or description',
    passes: (f) => f.skills.length > 0 && f.skills.every((skill) => skill.name && skill.description),
  },
  {
    dimension: 'skills',
    points: 2,
    gap: 'a skill description under 40 characters',
    passes: (f) => f.skills.length > 0 && f.skills.every((skill) => (skill.description?.length ?? 0) >= 40),
  },
  { dimension: 'hooks', points: 4, gap: 'no agent hooks config', passes: (f) => f.hooks.configured },
  { dimension: 'hooks', points: 4, gap: 'no hook that can block an action', passes: (f) => f.hooks.blocking },
  {
    dimension: 'hooks',
    points: 2,
    gap: 'no hook that gives feedback after an action',
    passes: (f) => f.hooks.feedback,
  },
  {
    dimension: 'hooks',
    points: 2,
    gap: 'a hook script that is missing',
    passes: (f) => f.hooks.configured && !f.hooks.missingScript,
  },
  {
    dimension: 'sensors',
    points: 6,
    gap: 'no script runs the tests',
    passes: (f) =>
      hasScript(f, ['test']) ||
      hasDependency(f, ['vitest', 'jest', 'mocha', 'ava', '@playwright/test']) ||
      hasFile(f, /(^|\/)(pytest\.ini|tox\.ini)$|_test\.go$/) ||
      hasPyTool(f, 'pytest') ||
      (hasFile(f, /(^|\/)Cargo\.toml$/) && hasFile(f, /(^|\/)tests\/[^/]+\.rs$/)),
  },
  {
    dimension: 'sensors',
    points: 5,
    gap: 'no linter configured',
    passes: (f) =>
      hasScript(f, ['lint']) ||
      hasDependency(f, ['eslint', '@biomejs/biome', 'oxlint']) ||
      hasFile(
        f,
        /(^|\/)(\.eslintrc(\.\w+)?|eslint\.config\.[cm]?[jt]s|biome\.jsonc?|\.?ruff\.toml|\.flake8|\.golangci\.(ya?ml|toml)|\.?clippy\.toml)$/,
      ) ||
      hasPyTool(f, 'ruff|flake8|pylint'),
  },
  {
    dimension: 'sensors',
    points: 4,
    gap: 'no type checker configured',
    passes: (f) =>
      hasScript(f, ['typecheck', 'type-check']) ||
      hasFile(f, /(^|\/)(tsconfig(\.[\w-]+)?\.json|mypy\.ini|pyrightconfig\.json)$/) ||
      hasFile(f, GO_OR_RUST) ||
      hasPyTool(f, 'mypy|pyright|ty'),
  },
  {
    dimension: 'sensors',
    points: 3,
    gap: 'no formatter configured',
    passes: (f) =>
      hasScript(f, ['format', 'fmt']) ||
      hasDependency(f, ['prettier', '@biomejs/biome', 'oxfmt']) ||
      f.packageJson.prettier !== undefined ||
      hasFile(f, /(^|\/)(\.prettierrc(\.\w+)?|prettier\.config\.[cm]?[jt]s|biome\.jsonc?|\.?rustfmt\.toml)$/) ||
      hasFile(f, GO_OR_RUST) ||
      hasPyTool(f, 'black|ruff'),
  },
  { dimension: 'sensors', points: 2, gap: 'no test files', passes: (f) => hasFile(f, TEST_FILE) },
  { dimension: 'ci', points: 4, gap: 'no CI pipeline', passes: (f) => f.ci.length > 0 },
  { dimension: 'ci', points: 4, gap: 'CI does not run the tests', passes: (f) => f.ci.some((t) => CI_TESTS.test(t)) },
  {
    dimension: 'ci',
    points: 3,
    gap: 'CI does not run lint or type checks',
    passes: (f) => f.ci.some((t) => CI_STATIC.test(t)),
  },
  {
    dimension: 'hygiene',
    points: 4,
    gap: 'an env file that git does not ignore',
    passes: (f) => f.secrets.envFiles.length === 0,
  },
  { dimension: 'hygiene', points: 4, gap: 'a key in an MCP config', passes: (f) => f.secrets.mcp.length === 0 },
  { dimension: 'hygiene', points: 2, gap: 'a key in a harness file', passes: (f) => f.secrets.harness.length === 0 },
  {
    dimension: 'hygiene',
    points: 3,
    gap: 'no dependency lockfile',
    passes: (f) =>
      hasFile(
        f,
        /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|uv\.lock|poetry\.lock|pdm\.lock|Pipfile\.lock|requirements\.txt|go\.sum|Cargo\.lock)$/,
      ),
  },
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

function reaches(checks: readonly Check[], passed: ReadonlySet<Check>, percent: number): boolean {
  let earned = 0;
  let possible = 0;
  for (const check of checks) {
    possible += check.points;
    if (passed.has(check)) earned += check.points;
  }
  return earned * 100 >= percent * possible;
}

/** The score line for a set of passed checks. */
function formatScore(passed: ReadonlySet<Check>): string {
  const inDimension = (dimension: Dimension) => CHECKS.filter((check) => check.dimension === dimension);
  let level = 0;
  let blocking: Dimension[] = [];
  for (const { needs, total } of LEVELS.slice(1)) {
    const unmet = needs.filter(([dimensions, percent]) =>
      dimensions.every((dimension) => !reaches(inDimension(dimension), passed, percent)),
    );
    if (unmet.length > 0 || (total !== undefined && !reaches(CHECKS, passed, total))) {
      blocking = unmet.flatMap(([dimensions]) => dimensions);
      break;
    }
    level++;
  }

  const failing = CHECKS.filter(
    (check) => !passed.has(check) && (blocking.length === 0 || blocking.includes(check.dimension)),
  );
  const next = [...failing].sort((a, b) => b.points - a.points)[0];
  const sum = (checks: readonly Check[]) => checks.reduce((points, check) => points + check.points, 0);
  const percent = Math.floor((sum([...passed]) * 100) / sum(CHECKS));
  const gap = next === undefined ? '' : `, next: ${next.gap}`;
  return `score: L${level} ${LEVELS[level]?.name} (${percent}%)${gap}`;
}

/** The `score:` line, or `undefined` when git cannot list the project; never throws. */
export async function scoreLine(ctx: DoctorContext): Promise<string | undefined> {
  try {
    const [listed, secrets] = await Promise.all([projectFiles(ctx), secretScan(ctx)]);
    if (listed === undefined || secrets === undefined) return undefined;
    const facts = await gather(ctx, listed, secrets);
    return formatScore(new Set(CHECKS.filter((check) => check.passes(facts))));
  } catch {
    return undefined;
  }
}
