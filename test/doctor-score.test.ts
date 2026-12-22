import assert from 'node:assert/strict';
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { runDoctor } from '../src/doctor/index.js';
import { keyKinds, runSecretChecks } from '../src/doctor/secrets.js';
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
  assert.equal(await score({}), 'score: L0 Unharnessed (12%), next: no agent instructions file such as AGENTS.md');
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
  const dirty = await score({ ...CONTEXT, ...skill, '.env': '', '.mcp.json': AWS_KEY });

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
  assert.match(thinCi ?? '', /^score: L2 .*next: CI does not run the tests$/);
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
  });
  await writeFile(path.join(dir, '.env.untracked'), '');

  const result = await doctor(dir);
  const files = [...result.stdout.matchAll(/^warn \[doctor-secrets\] (\S+)/gm)].map(([, file]) => file);

  assert.deepEqual(files.sort(), ['.env', '.env.untracked', 'app/.env.local']);
  assert.equal(result.code, 0);
  assert.match(result.stdout, /\ndoctor: ok\n$/);
});

test('proof-silent-score-secrets: a key in an MCP config or a rule is named, never printed', async () => {
  const dir = await repo({
    '.mcp.json': JSON.stringify({ env: { TOKEN: GITHUB_TOKEN } }),
    '.agents/rules/a.md': `Use ${AWS_KEY} here.\n`,
  });

  const result = await doctor(dir);

  assert.match(result.stdout, /^warn \[doctor-secrets\] \.mcp\.json holds what looks like a GitHub token/m);
  assert.match(result.stdout, /^warn \[doctor-secrets\] \.agents\/rules\/a\.md holds what looks like an AWS/m);
  assert.equal(result.stdout.match(/doctor-secrets/g)?.length, 2);
  for (const value of [GITHUB_TOKEN, AWS_KEY]) {
    assert.ok(!`${result.stdout}${result.stderr}`.includes(value.slice(4, 16)));
  }
  assert.equal(result.code, 0);
});

test('proof-silent-score-secrets: a link to a secret-shaped file is never opened', async () => {
  const dir = await repo({ '.gitignore': '.env\nkeys/\n', '.env': AWS_KEY, 'keys/server.pem': GITHUB_TOKEN });
  await mkdir(path.join(dir, '.agents/rules'), { recursive: true });
  await symlink(path.join(dir, '.env'), path.join(dir, '.agents/rules/a.md'));
  await symlink(path.join(dir, 'keys/server.pem'), path.join(dir, '.mcp.json'));

  const result = await doctor(dir);

  assert.doesNotMatch(result.stdout, /doctor-secrets/);
});

test('proof-silent-score-secrets: documentation placeholders are not keys', () => {
  const placeholders = [
    `${'AK'}IAIOSFODNN7EXAMPLE`,
    `${'gh'}p_${'x'.repeat(36)}`,
    'sk-your-api-key-here',
    'xoxb-your-token',
    `-----BEGIN ${'PRIVATE'} KEY-----\n...\n`,
  ];

  assert.deepEqual(keyKinds(placeholders.join('\n')), []);
});

test('proof-silent-score-line: files in a runtime folder are not project source', async () => {
  const bare = without('test/a.test.js');

  for (const folder of ['.claude', '.cursor']) {
    assert.match((await score({ ...bare, [`${folder}/test/a.test.js`]: '' })) ?? '', /next: no test files$/);
  }
});

/** The warning lines and both streams of a doctor run over `files`. */
async function secretRun(files: Record<string, string>) {
  const result = await doctor(await repo(files));
  const warnings = result.stdout.split('\n').filter((line) => line.startsWith('warn [doctor-secrets]'));
  return { ...result, warnings, output: `${result.stdout}${result.stderr}` };
}

test('proof-silent-score-secrets: a key in a file name is redacted, for harness and env files', async () => {
  const result = await secretRun({
    [`.agents/rules/${GITHUB_TOKEN}.md`]: GITHUB_TOKEN,
    [`.env.${AWS_KEY}`]: '',
    [`app/${AWS_KEY}/.env`]: '',
    [`app/sk-ant-${'x'.repeat(48)}/.env`]: '',
  });

  assert.equal(result.warnings.length, 4);
  assert.equal(result.warnings.filter((line) => line.includes('[redacted]')).length, 4);
  for (const value of [GITHUB_TOKEN, AWS_KEY, 'x'.repeat(48)]) assert.ok(!result.output.includes(value));
});

test('proof-silent-score-secrets: a link into gcloud credentials is never opened', async () => {
  const credentials = '.config/gcloud/application_default_credentials.json';
  const dir = await repo({ [credentials]: GITHUB_TOKEN });
  await symlink(path.join(dir, credentials), path.join(dir, '.mcp.json'));

  assert.doesNotMatch((await doctor(dir)).stdout, /doctor-secrets/);
});

test('proof-silent-score-secrets: the router and generated runtime rules are scanned once each', async () => {
  const files = [
    'WOLVEN.md',
    '.cursor/rules/wolven-a.mdc',
    '.cursor/rules/wolven-agents.mdc',
    '.github/instructions/wolven-a.instructions.md',
    '.kiro/steering/wolven-a.md',
    '.claude/rules/own.md',
  ];
  const result = await secretRun(Object.fromEntries(files.map((file) => [file, AWS_KEY])));

  assert.deepEqual(result.warnings.map((line) => line.split(' ')[2]).sort(), [...files].sort());
  assert.match(result.stdout, /^score: .*$/m);

  const linked = await repo({ '.agents/rules/a.md': AWS_KEY });
  await mkdir(path.join(linked, '.claude'), { recursive: true });
  await symlink('../.agents/rules', path.join(linked, '.claude/rules'));
  const once = (await doctor(linked)).stdout;

  assert.deepEqual(once.match(/^warn \[doctor-secrets\] \S+/gm), ['warn [doctor-secrets] .agents/rules/a.md']);
});

test('proof-silent-score-secrets: a linked home has its router scanned', async () => {
  const dir = await repo({ 'home/WOLVEN.md': AWS_KEY }, { ...CONFIG, layout: 'linked', harnessHome: 'home' });

  assert.match((await doctor(dir)).stdout, /^warn \[doctor-secrets\] home\/WOLVEN\.md holds/m);
});

test('proof-silent-score-secrets: only narrow placeholder forms are skipped', () => {
  const token = `${'gh'}p_${'aB3dexampleG7h'.padEnd(36, 'Q7rZ2m')}`;
  const samples = `${'AK'}IAIOSFODNN7EXAMPLE ${'sk'}-ant-${'aB3dE5fG7h'.repeat(4)}EXAMPLEKEY`;

  assert.deepEqual(keyKinds(`${token}\n${samples}`), ['a GitHub token']);
  assert.deepEqual(keyKinds(samples), []);
});

test('proof-silent-score-secrets: a file too large to check is warned about and not counted as clean', async () => {
  const large = `${GITHUB_TOKEN}\n${'a '.repeat(600 * 1024)}`;
  const result = await secretRun({ ...COMPLETE, '.mcp.json': large, '.agents/rules/big.md': large });

  assert.deepEqual(result.warnings, [
    'warn [doctor-secrets] .mcp.json is too large to check for keys',
    'warn [doctor-secrets] .agents/rules/big.md is too large to check for keys',
  ]);
  assert.match(result.stdout, /^score: L4 .*\(92%\), next: a key in an MCP config$/m);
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
  for (const [file, text] of quiet) assert.equal(await ciPercent(file ?? '', text ?? ''), 91, text);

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

test('proof-silent-score-secrets: the default CLI run warns about a key and never prints it', async () => {
  const dir = await repo({ [`.agents/rules/${GITHUB_TOKEN}.md`]: GITHUB_TOKEN });

  const result = await run(['doctor'], { cwd: dir });

  assert.match(
    result.stdout,
    /^warn \[doctor-secrets\] \.agents\/rules\/\[redacted\]\.md holds what looks like a GitHub/m,
  );
  assert.ok(!result.stdout.includes(GITHUB_TOKEN));
  assert.ok(!result.stderr.includes(GITHUB_TOKEN));
});
