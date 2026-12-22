import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runDoctor } from '../src/doctor/index.js';
import { runSecretChecks } from '../src/doctor/secrets.js';
import { makeRepo, run } from './helpers/fixture.js';

const CONFIG = { version: 1, gitHost: 'gh', runtimes: ['claude'] };
const AWS_KEY = `${'AK'}IA${'Q7RZ2M9PXK4TB6WD'}`;
const GITHUB_TOKEN = `${'gh'}p_${'aB3dE5fG7h'.repeat(4)}`;

const AGENTS = `# Project\n## Rules\n${'A line of guidance.\n'.repeat(20)}`;
const SKILL = `---\nname: adr\ndescription: ${'Records decisions, used when one is made. '.repeat(2)}\n---\n`;
const SETTINGS = JSON.stringify({
  hooks: {
    PreToolUse: [{ matcher: 'Read', hooks: [{ type: 'command', command: 'node "$CLAUDE_PROJECT_DIR/h/guard.mjs"' }] }],
    PostToolUse: [{ hooks: [{ type: 'command', command: 'node h/guard.mjs' }] }],
  },
});
const SCRIPTS = { test: 'node --test', lint: 'eslint .', typecheck: 'tsc --noEmit', format: 'prettier -w .' };
const WORKFLOW = 'steps:\n  - run: npm test\n  - run: npm run lint\n';

const CONTEXT = { 'AGENTS.md': AGENTS, '.agents/rules/a.md': 'Rule.\n', 'README.md': 'Readme.\n' };
const HOOKS = { '.claude/settings.json': SETTINGS, 'h/guard.mjs': '' };
const COMPLETE: Record<string, string> = {
  ...CONTEXT,
  ...HOOKS,
  '.agents/skills/adr/SKILL.md': SKILL,
  'package.json': JSON.stringify({ scripts: SCRIPTS }),
  'package-lock.json': '{}',
  'test/a.test.js': '',
  '.github/workflows/ci.yml': WORKFLOW,
};

function without(...names: string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(COMPLETE).filter(([name]) => !names.includes(name)));
}

function repo(files: Record<string, string>, config: object = CONFIG, git = true): Promise<string> {
  return makeRepo({ '.wolven-harness.json': JSON.stringify(config), ...files }, { git });
}

async function doctor(dir: string) {
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  let out = '';
  let err = '';
  stdout.on('data', (chunk) => {
    out += chunk.toString();
  });
  stderr.on('data', (chunk) => {
    err += chunk.toString();
  });
  const io = { cwd: dir, stdin: new PassThrough(), stdout, stderr, isTTY: false, env: {} };
  const code = await runDoctor([], io, [runSecretChecks]);
  return { code, stdout: out, stderr: err };
}

async function score(files: Record<string, string>): Promise<string | undefined> {
  const { stdout } = await doctor(await repo(files));
  return stdout.split('\n').find((line) => line.startsWith('score:'));
}

test('proof-silent-score-line: a complete project scores 100% with no gap, just before the last line', async () => {
  const result = await doctor(await repo(COMPLETE));

  assert.equal(result.stdout, 'score: L4 Self-correcting (100%)\ndoctor: ok\n');
  assert.equal(result.code, 0);
});

test('proof-silent-score-line: an empty project is L0 and names the first context gap', async () => {
  assert.equal(await score({}), 'score: L0 Unharnessed (5%), next: no agent instructions file such as AGENTS.md');
});

test('proof-silent-score-line: Documented needs 40% of context', async () => {
  const below = await score({ 'AGENTS.md': 'Short.\n', 'README.md': 'x' });
  const at = await score({ '.agents/rules/a.md': 'Rule.\n' });

  assert.match(below ?? '', /^score: L0 .*next: no standing rule in \.agents\/rules$/);
  assert.match(at ?? '', /^score: L1 Documented /);
});

test('proof-silent-score-line: Guided needs 60% of context, skills or hooks, and hygiene', async () => {
  const skill = { '.agents/skills/adr/SKILL.md': '---\nname: adr\n---\n' };
  const thinContext = await score({ 'AGENTS.md': AGENTS, 'README.md': 'x', ...skill });
  const noSkillOrHook = await score(CONTEXT);
  const withSkill = await score({ ...CONTEXT, ...skill });
  const withHook = await score({ ...CONTEXT, ...HOOKS });
  const dirty = await score({ ...CONTEXT, ...skill, '.env': '' });

  assert.match(thinContext ?? '', /^score: L1 .*next: no standing rule/);
  assert.match(noSkillOrHook ?? '', /^score: L1 .*next: no skill in \.agents\/skills$/);
  assert.match(withSkill ?? '', /^score: L2 Guided /);
  assert.match(withHook ?? '', /^score: L2 Guided /);
  assert.match(dirty ?? '', /^score: L1 .*next: an env file that git does not ignore$/);
});

test('proof-silent-score-line: Sensing needs 60% of sensors and 50% of CI', async () => {
  const sensors = (scripts: object) => ({ ...COMPLETE, 'package.json': JSON.stringify({ scripts }) });
  const short = await score(sensors({ test: 'x', lint: 'x' }));
  const noTests = await score({ ...without('test/a.test.js'), 'package.json': '{"scripts":{"test":"x","lint":"x"}}' });
  const exact = await score(sensors({ test: 'x', typecheck: 'x' }));
  const thinCi = await score({ ...COMPLETE, '.github/workflows/ci.yml': 'steps:\n  # - run: npm test\n' });

  assert.match(short ?? '', /^score: L4 /);
  assert.match(noTests ?? '', /^score: L2 .*next: no type checker configured$/);
  assert.match(exact ?? '', /^score: L4 /);
  assert.match(thinCi ?? '', /^score: L2 .*next: no test command found in CI$/);
});

test('proof-silent-score-line: Self-correcting needs 70% of hooks and 80% in total', async () => {
  const thinHooks = await score(without('h/guard.mjs', '.claude/settings.json'));
  const missingScript = await score(without('h/guard.mjs'));
  const lowTotal = await score({
    ...without(
      '.agents/skills/adr/SKILL.md',
      'package-lock.json',
      'test/a.test.js',
      'README.md',
      '.github/workflows/ci.yml',
    ),
    'package.json': JSON.stringify({ scripts: { test: 'x', lint: 'x', typecheck: 'x' } }),
    '.gitlab-ci.yml': 'script:\n  - make test\n',
  });

  assert.match(thinHooks ?? '', /^score: L3 Sensing .*next: no agent hooks config$/);
  assert.match(missingScript ?? '', /^score: L4 /);
  assert.match(lowTotal ?? '', /^score: L3 Sensing \(\d+%\), next: no skill in \.agents\/skills$/);
});

test('proof-silent-score-line: Cursor events count, and Python, Go, Rust and make count as sensors', async () => {
  const cursor = JSON.stringify({
    version: 1,
    hooks: { beforeReadFile: [{ command: 'true' }], afterFileEdit: [{ command: 'true' }] },
  });
  const base = {
    ...without('package.json', 'package-lock.json', '.claude/settings.json', 'test/a.test.js'),
    '.cursor/hooks.json': cursor,
  };

  const python = await score({
    ...base,
    'pyproject.toml': '[tool.pytest.ini_options]\n[tool.ruff]\n[tool.mypy]\n',
    'uv.lock': '',
    'tests/test_a.py': '',
  });
  const go = await score({ ...base, 'go.mod': 'module x\n', 'go.sum': '', 'a_test.go': '', '.golangci.yml': '' });
  const rust = await score({ ...base, 'Cargo.toml': '', 'Cargo.lock': '', 'tests/a.rs': '', 'clippy.toml': '' });
  const make = await score({ ...base, Makefile: 'test:\n\ttrue\nlint:\n\ttrue\nfmt:\n\ttrue\n' });

  for (const line of [python, go, rust]) assert.equal(line, 'score: L4 Self-correcting (100%)');
  assert.match(make ?? '', /^score: L4 .*next: no type checker configured$/);
});

test('proof-silent-score-line: codeRepo supplies sensors and CI while rules come from the harness home', async () => {
  const project = Object.fromEntries(Object.entries(COMPLETE).map(([name, text]) => [`client/${name}`, text]));
  const open = Object.fromEntries(
    Object.entries({ ...CONTEXT, ...HOOKS, '.agents/skills/adr/SKILL.md': SKILL }).filter(([n]) => n !== 'README.md'),
  );
  const dir = await repo({ ...project, ...open }, { ...CONFIG, codeRepo: 'client' });

  assert.match((await doctor(dir)).stdout, /^score: L4 Self-correcting \(100%\)\n/);
});

test('proof-silent-score-quiet: a quiet install is read from disk and its ignored hooks count', async () => {
  const root = await makeRepo({ 'package.json': '{"scripts":{"test":"x"}}' }, { git: true });
  const flags = ['--git-host', 'gh', '--runtimes', 'claude', '--skills', 'none'];
  assert.equal((await run(['setup', ...flags], { cwd: root })).code, 0);
  await writeFile(path.join(root, '.git/info/exclude'), 'CLAUDE.local.md\n.claude/settings.local.json\n');
  await writeFile(path.join(root, 'CLAUDE.local.md'), AGENTS);

  const before = (await run(['doctor'], { cwd: root })).stdout;
  await writeFile(
    path.join(root, '.claude/settings.local.json'),
    JSON.stringify({
      hooks: {
        PreToolUse: [
          {
            hooks: [
              {
                type: 'command',
                command: 'node "$CLAUDE_PROJECT_DIR/.wolven-harness/.agents/hooks/secret-path-guard.mjs" || exit 2',
              },
            ],
          },
        ],
      },
    }),
  );
  const after = (await run(['doctor'], { cwd: root })).stdout;

  const percent = (out: string) => Number(/^score: L\d [\w-]+ \((\d+)%\)/m.exec(out)?.[1]);
  assert.match(before, /^score: L2 Guided [^\n]*\ndoctor: /m);
  assert.ok(percent(after) > percent(before), `${before}\n${after}`);
  assert.doesNotMatch(after, /doctor-secrets/);
});

test('proof-silent-score-none: no score line outside git or after a config error', async () => {
  const loose = await doctor(await repo(COMPLETE, CONFIG, false));
  const broken = await repo(COMPLETE);
  await writeFile(path.join(broken, '.wolven-harness.json'), '{');
  const invalid = await doctor(broken);

  assert.equal(loose.stdout, 'doctor: ok\n');
  assert.equal(invalid.code, 1);
  assert.doesNotMatch(invalid.stdout, /^score:/m);
  assert.match(invalid.stdout, /doctor-config/);
});

test('proof-silent-score-none: bad JSON and listed but deleted files fail their checks without throwing', async () => {
  const dir = await repo({ ...COMPLETE, 'package.json': '{', '.claude/settings.json': 'nope' });
  await rm(path.join(dir, '.github/workflows/ci.yml'));

  const result = await doctor(dir);

  assert.equal(result.code, 0);
  assert.match(result.stdout, /^score: L2 /m);
});

test('proof-silent-score-secrets: env files are judged by name from the git listing', async () => {
  const dir = await repo({
    '.gitignore': 'ignored/\n',
    'ignored/.env': '',
    '.env': '',
    'app/.env.local': '',
    '.env.example': '',
    '.env.local.sample': '',
    'AGENTS.md': AWS_KEY,
    '.mcp.json': GITHUB_TOKEN,
  });
  await writeFile(path.join(dir, '.env.untracked'), '');

  const result = await doctor(dir);
  const files = [...result.stdout.matchAll(/^warn \[doctor-secrets\] (\S+)/gm)].map(([, file]) => file);

  assert.deepEqual(files.sort(), ['.env', '.env.untracked', 'app/.env.local']);
  assert.equal(result.code, 0);
  assert.match(result.stdout, /\ndoctor: ok\n$/);
});

test('proof-silent-score-secrets: a file secret-shaped by its own name or its target is never opened', async () => {
  const credentials = '.config/gcloud/application_default_credentials.json';
  const targets = { '.gitignore': '.env\n', '.env': 'Rule.\n', 'local.txt': 'Rule.\n', [credentials]: 'Rule.\n' };
  const links = [
    ['.agents/rules/.env.md', 'local.txt'],
    ['.agents/rules/a.md', '.env'],
    ['.agents/rules/a.md', credentials],
  ];

  for (const [name = '', target = ''] of links) {
    const dir = await repo({ 'AGENTS.md': AGENTS, ...targets });
    await mkdir(path.join(dir, '.agents/rules'), { recursive: true });
    await symlink(path.join(dir, target), path.join(dir, name));

    assert.match((await doctor(dir)).stdout, /next: no standing rule in \.agents\/rules$/m, `${name} -> ${target}`);
  }
});

test('proof-silent-score-line: files in a runtime folder are not project source', async () => {
  const bare = without('test/a.test.js');

  for (const folder of ['.claude', '.cursor']) {
    assert.match((await score({ ...bare, [`${folder}/test/a.test.js`]: '' })) ?? '', /next: no test files$/);
  }
});

test('proof-silent-score-secrets: a long run with a digit in an env path is redacted', async () => {
  const plain = 'app/a-long-folder-name-without-digits/.env';
  const result = await doctor(
    await repo({ [`.env._${GITHUB_TOKEN}`]: '', [`app/${AWS_KEY}/.env`]: '', '\u0007/.env': '', [plain]: '' }),
  );
  const files = [...result.stdout.matchAll(/^warn \[doctor-secrets\] (\S+)/gm)].map(([, file]) => file);

  assert.deepEqual(files.sort(), ['.env.[redacted]', '?/.env', plain, 'app/[redacted]/.env'].sort());
  for (const value of [GITHUB_TOKEN, AWS_KEY]) assert.ok(!`${result.stdout}${result.stderr}`.includes(value));
});

test('proof-silent-score-secrets: frontmatter source text reaches neither stream', async () => {
  const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
  // why: parser warnings reach only a child's stderr, and an inherited no-warnings setting would hide them.
  const args = ['--import', import.meta.resolve('tsx'), cli, 'doctor'];

  for (const line of [`description: !custom ${GITHUB_TOKEN}`, `description: [${GITHUB_TOKEN}`]) {
    const dir = await repo({ '.agents/skills/adr/SKILL.md': `---\nname: adr\n${line}\n---\n` });
    const options = { cwd: dir, env: { ...process.env, NODE_NO_WARNINGS: '', NODE_OPTIONS: '' } };
    const { stdout, stderr } = await promisify(execFile)(process.execPath, args, options).catch((error) => error);

    assert.match(stdout, /^doctor: /m);
    assert.ok(!`${stdout}${stderr}`.includes(GITHUB_TOKEN.slice(4, 16)), `${stdout}${stderr}`);
  }
});

test('proof-silent-score-line: files deleted from the working tree do not count, tracked links do', async () => {
  const dir = await repo({ ...COMPLETE, '.env': '' });
  await rm(path.join(dir, '.env'));
  await rm(path.join(dir, 'README.md'));
  const deleted = (await doctor(dir)).stdout;
  await symlink('nowhere', path.join(dir, '.env'));
  const linked = (await doctor(dir)).stdout;

  assert.doesNotMatch(deleted, /doctor-secrets/);
  assert.match(deleted, /next: no README$/m);
  assert.match(linked, /^warn \[doctor-secrets\] \.env is an env file/m);
});

/** The points a complete project loses when `file` is its pipeline, as a percent left. */
async function ciPercent(file: string, text: string): Promise<number> {
  const line = await score({ ...COMPLETE, '.github/workflows/ci.yml': 'on: push\n', [file]: text });
  return Number(/\((\d+)%\)/.exec(line ?? '')?.[1]);
}

test('proof-silent-score-line: CI signals come from executed commands, not from names or comments', async () => {
  const github = '.github/workflows/ci.yml';
  const quiet = [
    [github, 'name: Run pytest and lint\njobs:\n  test:\n    name: npm test\n    steps:\n      - run: echo hello\n'],
    [github, 'jobs:\n  lint:\n    steps:\n      - run: |\n          # npm test && npm run lint\n          echo hi\n'],
    [github, 'run: "npm test && eslint\n'],
    [
      github,
      `a: &a [x,x,x,x,x,x,x,x,x]\n${'bcdefg'
        .split('')
        .map((k, i) => `${k}: &${k} [${Array(9).fill(`*${'abcdef'[i]}`)}]`)
        .join('\n')}\nrun: npm test\n`,
    ],
    [github, 'run: &a [*a]\nx: &b\n  y: *b\n'],
    [
      'Jenkinsfile',
      "stage('npm test and lint') {\n  // sh 'npm test'\n  /* sh 'eslint .' */\n  echo \"sh 'npm test'\"\n  sh 'echo hello'\n}\n",
    ],
  ];
  for (const [file, text] of quiet) assert.equal(await ciPercent(file ?? '', text ?? ''), 90, text);

  const running = [
    [github, 'jobs:\n  a:\n    steps:\n      - run: npm test\n      - run: npm run lint\n'],
    ['.circleci/config.yml', 'steps:\n  - run:\n      name: x\n      command: npm test && eslint .\n'],
    ['.gitlab-ci.yml', 'spec:\n  inputs: {}\n---\njob:\n  before_script: npm test\n  script:\n    - eslint .\n'],
    ['.gitlab-ci.yml', '.a: &a [npm test]\njob:\n  script:\n    - *a\n    - eslint .\n'],
    ['azure-pipelines.yml', 'steps:\n  - bash: npm test\n  - pwsh: eslint .\n'],
    ['Jenkinsfile', "sh '''\n  npm test\n'''\nsh(script: \"eslint .\", returnStdout: true)\n"],
    ['Jenkinsfile', 'bat label: \'x\', script: \'npm test\'\npowershell("""eslint .""")\n'],
  ];
  for (const [file, text] of running) assert.equal(await ciPercent(file ?? '', text ?? ''), 100, text);
});

test('proof-silent-score-line: CI counts a tool only where it is the command invoked', async () => {
  const dir = await repo(COMPLETE);
  const percent = async (script: string) => {
    const block = script.replaceAll('\n', '\n      ');
    await writeFile(path.join(dir, '.github/workflows/ci.yml'), `steps:\n  - run: |\n      ${block}\n`);
    return Number(/\((\d+)%\)/.exec((await doctor(dir)).stdout)?.[1]);
  };
  const tests = [
    'npm test',
    'npm run test',
    'CI=1 NODE_ENV="a b" pnpm test',
    'pnpm --filter x test',
    'npm -w x run test:unit',
    'yarn test',
    'bunx vitest run',
    'npx --yes jest',
    'pnpm exec vitest',
    'pnpm dlx jest',
    'uv run pytest',
    'poetry run pytest -q',
    'python -m pytest',
    'node --import tsx --test',
    'make test',
    'cargo test',
    './gradlew test',
    'cd app && npm test',
    'false || npm test',
    'npm ci; npm test',
    'npm ci\nnpm test',
    'npm \\\ntest',
  ];
  const statics = ['pnpm lint', 'pnpm run lint', 'tsc --noEmit', 'ruff check .', 'cargo clippy', 'make build lint'];
  const neither = [
    'echo npm test eslint .',
    'echo "npm test && eslint ."',
    "echo 'pytest; pnpm lint'",
    'echo hi # && npm test',
    'cat <<EOF\nnpm test\neslint .\nEOF',
    'npm install eslint vitest',
    'pip install pytest ruff',
    'test -f eslint',
  ];

  for (const script of tests) assert.equal(await percent(script), 95, script);
  for (const script of statics) assert.equal(await percent(script), 94, script);
  for (const script of neither) assert.equal(await percent(script), 90, script);
});

test('proof-silent-score-line: an empty or blank script earns nothing', async () => {
  const scored = (value: string) => {
    const scripts = { test: value, lint: value, typecheck: value, format: value };
    return score({ ...COMPLETE, 'package.json': JSON.stringify({ scripts }) });
  };
  const none = await score({ ...COMPLETE, 'package.json': '{}' });

  assert.match(none ?? '', /next: no script runs the tests$/);
  for (const value of ['', ' \n\t ']) assert.equal(await scored(value), none, JSON.stringify(value));
});

/** The score line of a complete project whose one hook is `handler`. */
function hookScore(handler: object, files: Record<string, string> = {}) {
  const settings = JSON.stringify({ hooks: { PreToolUse: [{ hooks: [handler] }], Stop: [{ hooks: [handler] }] } });
  return score({ ...COMPLETE, ...files, '.claude/settings.json': settings });
}

test('proof-silent-score-line: quoted and escaped hook script paths are read whole', async () => {
  const script = 'scripts/equipe ação/guard.mjs';
  const commands = [
    `node "./${script}" || exit 2`,
    `node '${script}'`,
    'node scripts/equipe\\ ação/guard.mjs;true',
    `node "\${CLAUDE_PROJECT_DIR}/${script}"`,
    `bash -c 'node "${script}"'`,
    `node "$CLAUDE_PROJECT_DIR"/"${script}"`,
  ];

  for (const command of commands) {
    const present = await hookScore({ type: 'command', command }, { [script]: '' });
    const missing = await hookScore({ type: 'command', command });
    assert.equal(present, 'score: L4 Self-correcting (100%)', command);
    assert.match(missing ?? '', /next: a hook script that is missing$/, command);
  }
  assert.equal(await hookScore({ command: '~/a.sh; $HOME/b.sh' }), 'score: L4 Self-correcting (100%)');
});

test('proof-silent-score-line: a hook handler counts only with its required field', async () => {
  const valid = [
    { command: 'true' },
    { type: 'command', command: 'true' },
    { type: 'prompt', prompt: 'x' },
    { type: 'agent', prompt: 'x' },
    { type: 'http', url: 'http://localhost' },
  ];
  const invalid = [
    { type: 'command' },
    { type: 'command', command: ' ' },
    { type: 'prompt', command: 'true' },
    { type: 'agent', prompt: '' },
    { type: 'http' },
    { type: 'other', command: 'true' },
  ];

  for (const handler of valid) assert.match((await hookScore(handler)) ?? '', /\(100%\)$/, JSON.stringify(handler));
  for (const handler of invalid) {
    assert.match((await hookScore(handler)) ?? '', /next: no agent hooks config$/, JSON.stringify(handler));
  }
});

test('proof-silent-score-secrets: the default CLI run warns about an env file and never prints its name key', async () => {
  const dir = await repo({ [`.env.${GITHUB_TOKEN}`]: '' });

  const result = await run(['doctor'], { cwd: dir });

  assert.match(result.stdout, /^warn \[doctor-secrets\] \.env\.\[redacted\] is an env file/m);
  assert.ok(!result.stdout.includes(GITHUB_TOKEN));
  assert.ok(!result.stderr.includes(GITHUB_TOKEN));
});

test('proof-silent-score-line: a hook script is checked only where the path is certain', async () => {
  const missing = [
    './gone.sh',
    'FOO=1 h/gone.sh --fix',
    'node h/gone.mjs',
    'node --import tsx h/gone.ts',
    'sudo ./gone.sh',
    'bash -e h/gone.sh',
    'python3 h/gone.py src/a.py',
    'sh -c "h/gone.sh"',
    'true && h/gone.sh; cd h',
  ];
  const unchecked = [
    'npx prettier --write "src/**/*.ts"',
    '[[ "$f" == *.py ]] && ruff format "$f"',
    'cd .claude/hooks && ./a.sh',
    'pushd h; node a.js',
    'npx eslint --ext .ts src',
    'ruff format gone.py',
    'node h/guard.mjs gone.js',
    'node -e gone.js',
    'python -m gone.py',
    'node h/*.mjs',
    'bash "$HOOKS/gone.sh"',
    '$(git rev-parse --show-toplevel)/gone.sh',
    'cat <<EOF\n./gone.sh\nEOF',
  ];

  for (const command of missing) {
    assert.match((await hookScore({ command })) ?? '', /next: a hook script that is missing$/, command);
  }
  for (const command of unchecked) assert.match((await hookScore({ command })) ?? '', /\(100%\)$/, command);
});

test('proof-silent-score-line: CI looks through leading words and direct runners only', async () => {
  const run = (script: string) => `job:\n  script: ${JSON.stringify(script)}\n`;
  const counted = [
    'npm run -w web test',
    'if true; then npm test; fi',
    'for a in b; do sudo npm test; done',
    'false || { time env CI=1 npm test; }',
    'if npm test; then :; else exit 1; fi',
    'npx jest@29',
    './mvnw -B verify',
    'mvn -q test',
    'turbo run test',
    'bundle exec rspec',
  ];
  const ignored = [
    'bash -c "npm test"',
    'docker run x npm test',
    'mvn verify -DskipTests',
    'turbo run build --filter test',
    `${'npx '.repeat(20000)}jest`,
    'cat <<EOF\nnpm test',
  ];

  for (const script of counted) assert.equal(await ciPercent('.gitlab-ci.yml', run(script)), 95, script);
  for (const script of ignored) {
    assert.equal(await ciPercent('.gitlab-ci.yml', run(script)), 90, script.slice(0, 40));
  }
});

test('proof-silent-score-line: CI settings and inputs are not commands', async () => {
  const steps = '  - run: echo hi\n';
  const quiet = [
    `env:\n  run: npm test\nsteps:\n${steps}`,
    `jobs:\n  a:\n    env:\n      script: npm test\n    steps:\n${steps}`,
    'steps:\n  - uses: x/y@v1\n    with:\n      command: npm test\n',
    'variables:\n  script: npm test\njob:\n  script: echo hi\n',
    `${'#'.repeat(101 * 1024)}\nsteps:\n  - run: npm test\n`,
  ];

  for (const text of quiet) assert.equal(await ciPercent('.github/workflows/ci.yml', text), 90, text.slice(0, 80));
});

test('proof-silent-score-line: a 1 MB hostile Jenkinsfile is scored in under 2 seconds', async () => {
  const dir = await repo({ ...COMPLETE, Jenkinsfile: '"\\'.repeat(512 * 1024) });
  const started = performance.now();
  const { stdout } = await doctor(dir);

  assert.match(stdout, /^score: /m);
  assert.ok(performance.now() - started < 2000);
});

test('proof-silent-score-line: each listed lockfile and test file name counts', async () => {
  const locks = ['Gemfile.lock', 'composer.lock', 'deno.lock'];
  const tests = ['lib/a_spec.rb', 'src/test/java/ATest.java', 'app/src/test/kotlin/A.kt', 'src/UserTest.php'];
  const others = ['lib/spec.rb', 'src/main/java/A.java', 'Test.php', 'deno.lock.bak'];
  const line = async (base: Record<string, string>, name: string) => (await score({ ...base, [name]: '' })) ?? '';

  for (const name of locks) assert.match(await line(without('package-lock.json'), name), /\(100%\)$/, name);
  for (const name of tests) assert.match(await line(without('test/a.test.js'), name), /\(100%\)$/, name);
  for (const name of others) {
    assert.match(await line(without('test/a.test.js', 'package-lock.json'), name), /\(93%\)|\(94%\)|\(9[0-4]%\)/, name);
  }
});

test('proof-silent-score-line: every skill folder is read, however many files sit beside it', async () => {
  const references = Object.fromEntries(
    Array.from({ length: 2100 }, (_, index) => [`.agents/skills/adr/references/${index}.md`, '']),
  );
  const line = await score({ ...COMPLETE, ...references, '.agents/skills/zz/SKILL.md': '---\nname: zz\n---\n' });

  assert.match(line ?? '', /next: a skill without a name or description$/);
});

test('proof-silent-score-secrets: a rule linked to a key file or into .ssh is never opened', async () => {
  const cases = [
    { target: 'certs/server.pem', link: '.agents/rules/a.md', to: 'certs/server.pem' },
    { target: '.ssh/notes/a.md', link: '.agents/rules', to: '.ssh/notes' },
  ];

  for (const { target, link, to } of cases) {
    const dir = await repo({ 'AGENTS.md': AGENTS, [target]: 'Rule.\n' });
    await mkdir(path.dirname(path.join(dir, link)), { recursive: true });
    await symlink(path.join(dir, to), path.join(dir, link));

    assert.match((await doctor(dir)).stdout, /next: no standing rule in \.agents\/rules$/m, `${link} -> ${to}`);
  }
});
