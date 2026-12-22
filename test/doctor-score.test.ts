import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { readSafe } from '../src/doctor/files.js';
import { runDoctor } from '../src/doctor/index.js';
import { isEnvFile, runSecretChecks } from '../src/doctor/secrets.js';
import { isSecretPath } from '../templates/.agents/hooks/secret-paths.mjs';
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

/** The score of a complete project whose one rule was not read. */
const UNREAD_RULE =
  /^score: L4 Self-correcting \(96%\), next: a standing rule that is over 500 lines or cannot be read$/m;

function repo(files: Record<string, string>, config: object = CONFIG, git = true): Promise<string> {
  return makeRepo({ '.wolven-harness.json': JSON.stringify(config), ...files }, { git });
}

/** Links `name` to `target` inside `dir`, and proves the link lands there so no case passes on a dangling one. */
async function linkTo(dir: string, name: string, target: string): Promise<void> {
  const [from, to] = [path.join(dir, name), path.join(dir, target)];
  await mkdir(path.dirname(from), { recursive: true });
  await symlink(path.relative(path.dirname(from), to), from);
  assert.equal(await realpath(from), await realpath(to), `${name} -> ${target}`);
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
  assert.equal(await score({}), 'score: L0 Unharnessed (6%), next: no agent instructions file such as AGENTS.md');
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
  const noCi = await score(without('.github/workflows/ci.yml'));

  assert.match(short ?? '', /^score: L4 /);
  assert.match(noTests ?? '', /^score: L2 .*next: no type checker configured$/);
  assert.match(exact ?? '', /^score: L4 /);
  assert.match(noCi ?? '', /^score: L2 .*next: no CI pipeline$/);
});

test('proof-silent-score-line: Self-correcting needs 70% of hooks and 80% in total', async () => {
  const thinHooks = await score(without('h/guard.mjs', '.claude/settings.json'));
  const noScript = await score(without('h/guard.mjs'));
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
  assert.match(noScript ?? '', /^score: L4 /);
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

test('proof-silent-score-line: each signal is read only from its own folder', async () => {
  const under = (folder: string, files: Record<string, string>) =>
    Object.fromEntries(Object.entries(files).map(([name, text]) => [`${folder}/${name}`, text]));
  const { 'AGENTS.md': agents = '', '.agents/rules/a.md': rule = '' } = CONTEXT;
  const client = without('AGENTS.md', '.agents/rules/a.md', '.agents/skills/adr/SKILL.md', ...Object.keys(HOOKS));
  const files = {
    ...HOOKS,
    'AGENTS.md': agents,
    ...under('home', { '.agents/rules/a.md': rule, '.agents/skills/adr/SKILL.md': SKILL }),
    ...under('client', client),
  };
  const config = { ...CONFIG, layout: 'linked', harnessHome: 'home', codeRepo: 'client' };

  assert.equal(await percent(files, config), 100);
});

test('proof-silent-score-line: files in a configured harness home are not project source', async () => {
  const files = {
    ...without('test/a.test.js'),
    'home/.agents/rules/a.md': 'Rule.\n',
    'home/.agents/skills/adr/SKILL.md': SKILL,
    'home/test/a.test.js': '',
  };

  assert.equal(await percent(files, { ...CONFIG, layout: 'linked', harnessHome: 'home' }), 96);

  const inGithub = { ...CONFIG, layout: 'linked', harnessHome: '.github' };
  assert.equal(await percent({ '.github/workflows/ci.yml': '' }, inGithub), await percent({}, inGithub));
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

  assert.deepEqual(files.sort(), ['.env', '.env.local.sample', '.env.untracked', 'app/.env.local']);
  assert.equal(result.code, 0);
  assert.match(result.stdout, /\ndoctor: ok\n$/);
});

test('proof-silent-score-secrets: a file secret-shaped by its own name or its target is never opened', async () => {
  const credentials = '.config/gcloud/application_default_credentials.json';
  const targets = { '.gitignore': '.env*\n', '.env': 'Rule.\n', 'local.txt': 'Rule.\n', [credentials]: 'Rule.\n' };
  const links = [
    ['.agents/rules/.env.md', 'local.txt'],
    ['.agents/rules/a.md', '.env'],
    ['.agents/rules/a.md', credentials],
  ];

  for (const [name = '', target = ''] of links) {
    const dir = await repo({ ...without('.agents/rules/a.md'), ...targets });
    await linkTo(dir, name, target);

    assert.match((await doctor(dir)).stdout, UNREAD_RULE, `${name} -> ${target}`);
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
    ...['other', 'toString', '__proto__', null, 1].map((type) => ({ type, '': 'x', command: 'true' })),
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
    const dir = await repo({ ...without('.agents/rules/a.md'), [target]: 'Rule.\n' });
    await linkTo(dir, link, to);

    assert.match((await doctor(dir)).stdout, UNREAD_RULE, `${link} -> ${to}`);
  }
});

test('proof-silent-score-line: a pipeline earns its points by name, however large and whatever it holds', async () => {
  const names = [
    '.github/workflows/a.yaml',
    '.gitlab-ci.yml',
    '.circleci/config.yml',
    'bitbucket-pipelines.yml',
    'azure-pipelines.yml',
    'Jenkinsfile',
  ];
  const base = without('.github/workflows/ci.yml');

  for (const name of names) {
    const line = await score({ ...base, [name]: 'x'.repeat(2 * 1024 * 1024) });
    assert.equal(line, 'score: L4 Self-correcting (100%)', name);
  }
});

test('proof-silent-score-secrets: a secret-shaped name with a newline is never opened', async () => {
  const links = [
    ['.agents/rules/.env.\n.md', 'local.txt'],
    ['.agents/rules/a.md', '.env.local\nbackup'],
  ];

  for (const [name = '', target = ''] of links) {
    const dir = await repo({ ...without('.agents/rules/a.md'), '.gitignore': '.env*\n', [target]: 'Rule.\n' });
    await linkTo(dir, name, target);

    assert.match((await doctor(dir)).stdout, UNREAD_RULE, JSON.stringify(name));
  }
});

test('proof-silent-score-secrets: a directory at a tracked path is not a listed file', async () => {
  const dir = await repo({ '.env': '' });
  await promisify(execFile)('git', ['add', '-f', '.env'], { cwd: dir });
  await rm(path.join(dir, '.env'));
  await mkdir(path.join(dir, '.env'));

  assert.doesNotMatch((await doctor(dir)).stdout, /doctor-secrets/);
});

test('proof-silent-score-secrets: only a plain env file ending is printed', async () => {
  const password = `Ab3dEf7hIj+${'kLm2oPq5'}sTu8=`;
  const plain = ['.env', '.env.development.local', '.env.staging-eu'];
  const files = [...plain, `.env.${password}`, '.env.p4ss', `${password}/.env`];

  const { stdout } = await doctor(await repo(Object.fromEntries(files.map((file) => [file, '']))));

  assert.deepEqual(envWarnings(stdout), [...plain, '.env.[redacted]', '.env.[redacted]', '[redacted]/.env'].sort());
});

test('proof-silent-score-secrets: only the example name the shipped secret guard allows is exempt', () => {
  const names = ['.env.example', '.ENV.EXAMPLE', '.env.production.defaults', '.env.sample', '.env.local.example'];

  for (const name of names) assert.equal(isEnvFile(name), isSecretPath(name), name);
});

test('proof-silent-score-line: a Makefile target counts by name and an assignment does not', async () => {
  const line = async (makefile: string) => (await score({ ...without('package.json'), Makefile: makefile })) ?? '';

  for (const makefile of ['test := x\n', 'test ::= x\n', 'test :::= x\n', '\ttest: unit\n', '# test:\n', 'tests:\n']) {
    assert.match(await line(makefile), /next: no script runs the tests$/, makefile);
  }
  for (const makefile of ['test:\n', 'test: unit\n', '  test ::\r\n\tgo test\r\n']) {
    assert.doesNotMatch(await line(makefile), /no script runs the tests/, makefile);
  }
});

test('proof-silent-score-line: a pyproject table counts by its exact tool name', async () => {
  const unlinted = JSON.stringify({ scripts: { ...SCRIPTS, lint: '' } });
  const cases: [string, number][] = [
    ['[tool.ruff]\n', 100],
    ['  [tool.ruff.lint]\n', 100],
    ['[tool.ruff-plugin]\n', 92],
  ];

  for (const [pyproject, expected] of cases) {
    assert.equal(
      await percent({ ...COMPLETE, 'package.json': unlinted, 'pyproject.toml': pyproject }),
      expected,
      pyproject,
    );
  }
});

/** Each `.env` warning's path, sorted. */
function envWarnings(stdout: string): string[] {
  return [...stdout.matchAll(/^warn \[doctor-secrets\] (\S+)/gm)].map(([, file = '']) => file).sort();
}

const git = (cwd: string) => promisify(execFile)('git', ['init', '-q'], { cwd });

test('proof-silent-score-secrets: env files are found in the open folder, the project and the harness home', async () => {
  const config = { ...CONFIG, layout: 'linked', harnessHome: '../harness', codeRepo: '../client' };
  const base = await makeRepo({
    'open/.wolven-harness.json': JSON.stringify(config),
    'open/.env': '',
    'client/.env': '',
    'harness/.env': '',
  });
  const open = path.join(base, 'open');
  await git(open);
  await git(path.join(base, 'client'));

  const unlisted = await doctor(open);
  await git(path.join(base, 'harness'));
  const listed = await doctor(open);

  assert.deepEqual(envWarnings(unlisted.stdout), ['../client/.env', '.env']);
  assert.equal(unlisted.code, 0);
  assert.deepEqual(envWarnings(listed.stdout), ['../client/.env', '../harness/.env', '.env']);
});

test('proof-silent-score-secrets: nested folders report an env file once, with the path from the open folder', async () => {
  const dir = await repo({ '.env': '', 'client/.env': '' }, { ...CONFIG, codeRepo: 'client' });

  assert.deepEqual(envWarnings((await doctor(dir)).stdout), ['.env', 'client/.env']);
});

/** The percent of a repository's score line. */
async function percent(files: Record<string, string>, config: object = CONFIG): Promise<number> {
  const { stdout } = await doctor(await repo(files, config));
  return Number(/^score: [^(]+\((\d+)%\)/m.exec(stdout)?.[1]);
}

test('proof-silent-score-line: an env file in the open folder or the harness home costs the hygiene points', async () => {
  const client = Object.fromEntries(Object.entries(COMPLETE).map(([name, text]) => [`client/${name}`, text]));
  const open = { ...client, ...CONTEXT, ...HOOKS, '.agents/skills/adr/SKILL.md': SKILL, '.env': '' };
  assert.equal(await percent(open, { ...CONFIG, codeRepo: 'client' }), 93);

  const home = { '.agents/rules/a.md': 'Rule.\n', '.agents/skills/adr/SKILL.md': SKILL };
  const linked = { ...without('.agents/rules/a.md', '.agents/skills/adr/SKILL.md'), '.gitignore': 'home/\n' };
  const dir = await repo(linked, { ...CONFIG, layout: 'linked', harnessHome: 'home' });
  for (const [name, text] of Object.entries({ ...home, '.env': '' })) {
    await mkdir(path.dirname(path.join(dir, 'home', name)), { recursive: true });
    await writeFile(path.join(dir, 'home', name), text);
  }
  await git(path.join(dir, 'home'));

  const { stdout } = await doctor(dir);

  assert.deepEqual(envWarnings(stdout), ['home/.env']);
  assert.match(stdout, /^score: [^(]+\(93%\), next: an env file/m);
});

test('proof-silent-score-line: points and limits hold at their boundaries', async () => {
  const pkg = (value: object, bom = '') => ({ 'package.json': `${bom}${JSON.stringify(value)}` });
  const agents = (headings: number, lines: number) => ({
    'AGENTS.md': `${'# h\n\n'.repeat(headings)}${'x\n\n'.repeat(lines - headings)}`,
  });
  const rule = (lines: number, eol = '\n', tail = '') => ({
    '.agents/rules/a.md': `${`r${eol}`.repeat(lines)}${tail}`,
  });
  const skill = (fields: string, eol = '\n') => ({
    '.agents/skills/adr/SKILL.md': ['---', ...fields.split('|'), '---', ''].join(eol),
  });
  const description = (length: number) => `description: ${'d'.repeat(length)}`;
  const complete = (changes: Record<string, string>) => ({ ...COMPLETE, ...changes });
  const noTestFile = without('test/a.test.js');
  const { test: _test, ...untested } = SCRIPTS;
  const { lint: _lint, ...unlinted } = SCRIPTS;
  const { format: _format, ...unformatted } = SCRIPTS;

  const cases: [string, Record<string, string>, number][] = [
    ['CI is 4 points', without('.github/workflows/ci.yml'), 93],
    ['lockfile is 3 points', without('package-lock.json'), 95],
    ['test files are 2 points', noTestFile, 96],
    ['19 lines', complete(agents(2, 19)), 95],
    ['20 lines', complete(agents(2, 20)), 100],
    ['1 heading', complete(agents(1, 20)), 95],
    ['500 rule lines', complete(rule(500)), 100],
    ['501 rule lines', complete(rule(501)), 96],
    ['a blank 501st line', complete(rule(500, '\n', '\n')), 96],
    ['501 lines, the last unterminated', complete(rule(500, '\n', 'r')), 96],
    ['500 CRLF lines', complete(rule(500, '\r\n')), 100],
    ['a blank 501st CRLF line', complete(rule(500, '\r\n', '\r\n')), 96],
    ['byte-order mark on instructions', complete({ 'AGENTS.md': `\uFEFF${agents(2, 20)['AGENTS.md']}` }), 100],
    ['byte-order mark on a skill', complete({ '.agents/skills/adr/SKILL.md': `\uFEFF${SKILL}` }), 100],
    ['39 characters', complete(skill(`name: a|${description(39)}`)), 96],
    ['40 characters', complete(skill(`name: a|${description(40)}`)), 100],
    ['no skill name', complete(skill(description(40))), 95],
    ['blank skill name', complete(skill(`name: "  "|${description(40)}`)), 95],
    ['CRLF frontmatter', complete(skill(`name: a|${description(40)}`, '\r\n')), 100],
    ['npm placeholder test', complete(pkg({ scripts: { ...SCRIPTS, test: 'echo "no test specified"' } })), 90],
    ['Makefile assignment', complete({ ...pkg({ scripts: untested }), Makefile: 'test := x\n' }), 90],
    ['linter dependency', complete(pkg({ scripts: unlinted, devDependencies: { eslint: '1' } })), 100],
    ['prettier key', complete(pkg({ scripts: unformatted, prettier: {} })), 100],
    ['prettier shared config', complete(pkg({ scripts: unformatted, prettier: '@x/config' })), 100],
    ['prettier number', complete(pkg({ scripts: unformatted, prettier: 42 })), 95],
    ['prettier array', complete(pkg({ scripts: unformatted, prettier: [] })), 95],
    ['prettier blank', complete(pkg({ scripts: unformatted, prettier: ' ' })), 95],
    ...[null, ' ', 1, {}].map((spec): [string, Record<string, string>, number] => [
      `linter dependency ${JSON.stringify(spec)}`,
      complete(pkg({ scripts: unlinted, devDependencies: { eslint: spec } })),
      92,
    ]),
    ['prettier null', complete(pkg({ scripts: unformatted, prettier: null })), 95],
    ['prettier false', complete(pkg({ scripts: unformatted, prettier: false })), 95],
    ['byte-order mark', complete(pkg({ scripts: SCRIPTS }, '\uFEFF')), 100],
    ['azure .yaml', { ...without('.github/workflows/ci.yml'), 'azure-pipelines.yaml': '' }, 100],
    ['node_modules', { ...noTestFile, 'node_modules/x/a.test.js': '' }, 96],
    ['vendor', { ...noTestFile, 'vendor/x/a.test.js': '' }, 96],
    ['.agents', { ...noTestFile, '.agents/x/a.test.js': '' }, 96],
  ];

  for (const [label, files, expected] of cases) assert.equal(await percent(files), expected, label);
});

test('proof-silent-score-line: feedback without blocking meets no L4 hooks gate', async () => {
  const hooks = { PostToolUse: [{ hooks: [{ type: 'command', command: 'true' }] }] };

  assert.match((await score({ ...COMPLETE, '.claude/settings.json': JSON.stringify({ hooks }) })) ?? '', /^score: L3 /);
});

test('proof-silent-score-line: the harness-home AGENTS.md is an instructions file', async () => {
  const { 'AGENTS.md': agents = '', ...rest } = COMPLETE;
  const moved = Object.entries(rest).map(([name, text]) => [name.replace(/^\.agents\//, 'home/.agents/'), text]);
  const config = { ...CONFIG, layout: 'linked', harnessHome: 'home' };

  assert.equal(await percent({ ...Object.fromEntries(moved), 'home/AGENTS.md': agents }, config), 100);
});

test('proof-silent-score-secrets: credential files are never read, whatever their case', async () => {
  const names = ['.npmrc', '.aws/credentials', 'a/.ENV', 'b/.Env.Local', 'ID_RSA', 'SERVER.PEM', '.NETRC'];
  const dir = await makeRepo(Object.fromEntries([...names, 'plain.txt'].map((name) => [name, 'x'])));

  for (const name of names) assert.equal(await readSafe(path.join(dir, name)), undefined, name);
  assert.equal(await readSafe(path.join(dir, 'plain.txt')), 'x');
});

test('proof-silent-score-secrets: redaction covers any script and no name can forge output', async () => {
  const redacted = [`${'é'.repeat(19)}1`, `${'ж'.repeat(19)}\u0663`];
  const letters = 'é'.repeat(20);
  const forged = ['\u2028', '\u2029', '\u200b', '\u202e'];
  const files = [...redacted, letters, ...forged.map((mark, index) => `${index}${mark}x`)].map(
    (name) => `${name}/.env`,
  );

  const { stdout } = await doctor(await repo(Object.fromEntries(files.map((file) => [file, '']))));

  const masked = ['[redacted]/.env', '[redacted]/.env', ...forged.map((_, index) => `${index}?x/.env`)];
  assert.deepEqual(envWarnings(stdout), [...masked, `${letters}/.env`].sort());
});

test('proof-silent-score-secrets: an env file reached through a linked folder warns once', async () => {
  const cases: { name: string; config: object; open: string; link: [string, string]; env: string }[] = [
    { name: 'codeRepo', config: { codeRepo: 'link' }, open: '.', link: ['link', 'client'], env: 'client/.env' },
    {
      name: 'harness home',
      config: { layout: 'linked', harnessHome: 'link' },
      open: '.',
      link: ['link', 'client'],
      env: 'client/.env',
    },
    {
      name: 'open folder',
      config: { codeRepo: '../real/client' },
      open: '../link',
      link: ['../link', 'real'],
      env: 'client/.env',
    },
  ];

  for (const { name, config, open, link, env } of cases) {
    const base = await makeRepo({
      'real/.wolven-harness.json': JSON.stringify({ ...CONFIG, ...config }),
      'real/client/a.txt': '',
    });
    const dir = path.join(base, 'real');
    await git(dir);
    // why: a dangling env link must still warn, so the file itself is never resolved.
    await symlink('nowhere', path.join(dir, env));
    await linkTo(dir, link[0], link[1] === 'real' ? '.' : link[1]);

    assert.deepEqual(envWarnings((await doctor(path.join(dir, open))).stdout), [env], name);
  }
});

test('proof-silent-score-line: a file that exists but cannot be read is not dropped', async () => {
  const large = 'x'.repeat(1024 * 1024 + 1);
  const cases: [string, Record<string, string>, number][] = [
    ['oversized skill', { '.agents/skills/zz/SKILL.md': large }, 92],
    ['binary skill', { '.agents/skills/zz/SKILL.md': `${SKILL}\0` }, 92],
    ['folder without SKILL.md', { '.agents/skills/zz/notes.md': '' }, 100],
    ['folder named SKILL.md', { '.agents/skills/zz/SKILL.md/notes.md': '' }, 100],
    ['file beside the skills', { '.agents/skills/zz': '' }, 100],
    ['oversized rule', { '.agents/rules/b.md': large }, 96],
    ['binary rule', { '.agents/rules/b.md': '\0' }, 96],
    ['folder named like a rule', { '.agents/rules/b.md/notes.txt': '' }, 100],
    ['oversized instructions', { 'AGENTS.md': large }, 89],
  ];

  for (const [label, files, expected] of cases) {
    assert.equal(await percent({ ...COMPLETE, ...files }), expected, label);
  }
  for (const [name, expected] of [
    ['.agents/skills/zz/SKILL.md', 92],
    ['.agents/rules/b.md', 96],
  ] as const) {
    for (const target of ['nowhere', '.env']) {
      const dir = await repo({ ...COMPLETE, '.gitignore': '.env\n', '.env': SKILL });
      if (target === '.env') await linkTo(dir, name, target);
      else {
        await mkdir(path.dirname(path.join(dir, name)), { recursive: true });
        await symlink(target, path.join(dir, name));
      }

      assert.match((await doctor(dir)).stdout, new RegExp(`\\(${expected}%\\)`), `${name} -> ${target}`);
    }
  }
});

test('proof-silent-score-secrets: a link chain with a secret-shaped hop is never opened', async () => {
  for (const hop of ['.env', 'certs/server.pem', '.ssh/alias']) {
    const dir = await repo({ ...without('.agents/rules/a.md'), '.gitignore': '.env\n', 'local.txt': 'Rule.\n' });
    await linkTo(dir, hop, 'local.txt');
    await linkTo(dir, '.agents/rules/a.md', hop);

    assert.match((await doctor(dir)).stdout, UNREAD_RULE, hop);
  }
  const linked = await repo({ ...without('.agents/rules/a.md'), '.aws/rules/b.txt': '', 'local.txt': 'Rule.\n' });
  await linkTo(linked, '.aws/rules/a.md', 'local.txt');
  await linkTo(linked, '.agents/rules', '.aws/rules');

  assert.match((await doctor(linked)).stdout, UNREAD_RULE);

  const parent = await repo({
    ...without('.agents/rules/a.md'),
    '.gitignore': '.env\n',
    '.agents/rules/b.txt': '',
    'target/sub/b.txt': '',
    'local.txt': 'Rule.\n',
  });
  await linkTo(parent, 'target/.env', 'local.txt');
  await linkTo(parent, 'target/middle', 'target/.env');
  await linkTo(parent, 'detour', 'target/sub');
  await symlink('../../detour/../middle', path.join(parent, '.agents/rules/a.md'));
  assert.equal(await realpath(path.join(parent, '.agents/rules/a.md')), await realpath(path.join(parent, 'local.txt')));

  assert.match((await doctor(parent)).stdout, UNREAD_RULE);

  const dir = await repo({ ...without('.agents/rules/a.md'), 'local.txt': 'Rule.\n' });
  await linkTo(dir, 'alias', 'local.txt');
  await linkTo(dir, '.agents/rules/a.md', 'alias');

  assert.match((await doctor(dir)).stdout, /\(100%\)$/m);
});

test('proof-silent-score-line: the stated limits of the score hold', async () => {
  const handler = [{ hooks: [{ type: 'command', command: 'true' }] }];
  const settings = (value: object) => ({ ...COMPLETE, '.claude/settings.json': JSON.stringify(value) });
  const agents = (heading: string) => ({ ...COMPLETE, 'AGENTS.md': `${heading}${'x\n'.repeat(20)}` });
  const { '.claude/settings.json': _claude, ...unhooked } = COMPLETE;

  const cases: [string, Record<string, string>, number][] = [
    ['any event name is a config', settings({ hooks: { Typo: handler } }), 90],
    [
      'switched-off hooks count',
      settings({ disableAllHooks: true, hooks: { PreToolUse: handler, Stop: handler } }),
      100,
    ],
    ['Codex hooks are not read', { ...unhooked, '.codex/hooks.json': SETTINGS }, 84],
    ['# in a code fence counts', agents('```sh\n# one\n# two\n```\n'), 100],
    ['underlined headings do not', agents('One\n===\nTwo\n---\n'), 95],
  ];

  for (const [label, files, expected] of cases) assert.equal(await percent(files), expected, label);
});
