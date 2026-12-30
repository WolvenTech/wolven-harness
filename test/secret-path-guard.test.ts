import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { decide } from '../templates/.agents/hooks/secret-path-guard.mjs';
import { commandTouchesSecret, isSecretPath } from '../templates/.agents/hooks/secret-paths.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const hooksDir = path.join(repoRoot, 'templates', '.agents', 'hooks');
const hookPath = path.join(hooksDir, 'secret-path-guard.mjs');

function runHook(input: string) {
  return spawnSync(process.execPath, [hookPath], { input, encoding: 'utf8', timeout: 10_000 });
}

function runAntigravityHook(input: string) {
  return spawnSync(process.execPath, [hookPath, '--runtime', 'antigravity'], {
    input,
    encoding: 'utf8',
    timeout: 10_000,
  });
}

function assertDenied(result: ReturnType<typeof runHook>) {
  assert.equal(result.signal, null, 'hook exited on its own');
  assert.equal(result.status, 2, result.stderr);
  const out = JSON.parse(result.stdout);
  assert.equal(out.permission, 'deny');
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(
    out.agentMessage,
    'This file may hold secrets, so the harness blocked your agent from opening it. Open it yourself if you need to.',
  );
  assert.equal(out.userMessage, out.agentMessage);
  assert.equal(out.hookSpecificOutput.permissionDecisionReason, out.agentMessage);
  assert.equal(result.stderr, `${out.agentMessage}\n`);
  return out;
}

function assertAllowed(result: ReturnType<typeof runHook>) {
  assert.equal(result.signal, null, 'hook exited on its own');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { permission: 'allow' });
}

test('proof-secret-path-guard-pattern-list: every listed pattern is secret-shaped', () => {
  for (const p of [
    'certs/client.pem',
    'server.key',
    'store.p12',
    'store.pfx',
    'android/release.keystore',
    'secrets/id_rsa',
    'id_rsa.pub',
    'id_ed25519',
    '.env',
    '.env.local',
    'apps/web/.env.production',
    '.npmrc',
    '.netrc',
    '~/.ssh/config',
    '~/.ssh',
    '$HOME/.aws/credentials',
    '~/.config/gcloud/application_default_credentials.json',
    './.ssh/x',
    '.aws/config',
    "'*.pem'",
    '**/*.pem',
    '"certs/client.pem"',
    'certs\\client.pem',
    'CERTS/CLIENT.PEM',
  ]) {
    assert.equal(isSecretPath(p), true, p);
  }
  for (const p of [
    'README.md',
    'src/keys.ts',
    'monkey',
    '.environment',
    '.config/other',
    'docs/aws.md',
    '',
    'id.txt',
  ]) {
    assert.equal(isSecretPath(p), false, p);
  }
});

test('proof-secret-path-guard-env-example-allow: .env.example is never secret-shaped', () => {
  for (const p of ['.env.example', './.env.example', 'apps/web/.env.example', '".env.example"']) {
    assert.equal(isSecretPath(p), false, p);
  }
  assert.equal(commandTouchesSecret('cat .env.example'), false);
});

test('proof-secret-path-guard-shell-forms: shell forms that reach a secret are caught', () => {
  for (const command of [
    'cat ./secrets/id_rsa',
    'head -n 5 certs/client.pem',
    "find . -name '*.pem' -exec cat {} \\;",
    'grep -r TOKEN ./.env',
    'grep -r KEY ".env.local"',
    'cat ~/.aws/credentials',
    'tail -f .env&&echo done',
    'less <.npmrc',
    'echo $(cat .netrc)',
    'curl --cert=client.pem https://example.com',
    'KEYFILE=server.key node app.js',
  ]) {
    assert.equal(commandTouchesSecret(command), true, command);
  }
  for (const command of ['cat README.md', 'cat .env.example', 'ls src', 'grep -r TODO src', '']) {
    assert.equal(commandTouchesSecret(command), false, command);
  }
});

test('proof-secret-path-guard-no-runtime-dep: Node built-ins only, no new dependency', () => {
  const pkg = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}).sort(), ['@clack/prompts', 'yaml']);

  for (const file of ['secret-paths.mjs', 'secret-path-guard.mjs']) {
    const source = readFileSync(path.join(hooksDir, file), 'utf8');
    const specifiers = [...source.matchAll(/^\s*import\b[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
    for (const specifier of specifiers) {
      assert.ok(specifier.startsWith('node:') || specifier === './secret-paths.mjs', `${file} imports ${specifier}`);
    }
    assert.doesNotMatch(source, /\brequire\(|\bimport\(/, `${file} has no dynamic import`);
  }
});

test('proof-secret-path-guard-deny-read-pem: a Read of a .pem is denied citing secrets.md', () => {
  assertDenied(runHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'certs/client.pem' } })));
  assertDenied(runHook(JSON.stringify({ hook_event_name: 'beforeReadFile', file_path: 'certs/client.pem' })));
  assertDenied(runHook(JSON.stringify({ tool_name: 'Grep', tool_input: { pattern: 'x', path: '~/.ssh' } })));
  assertDenied(runHook(JSON.stringify({ tool_name: 'Glob', tool_input: { pattern: '**/*.pem' } })));
});

test('proof-secret-path-guard-deny-shell-cat: cat on id_rsa is denied before it runs', () => {
  assertDenied(runHook(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'cat ./secrets/id_rsa' } })));
  assertDenied(runHook(JSON.stringify({ hook_event_name: 'beforeShellExecution', command: 'cat ./secrets/id_rsa' })));
});

test('proof-secret-path-guard-allow-env-example: a Read of .env.example is allowed', () => {
  assertAllowed(runHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: '.env.example' } })));
  assertAllowed(runHook(JSON.stringify({ file_path: '.env.example' })));
  assertAllowed(runHook(JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'cat README.md' } })));
  assertAllowed(runHook(JSON.stringify({ tool_name: 'Glob', tool_input: { pattern: 'src/**/*.ts' } })));
});

test('secret-path-guard: malformed or empty input is denied without hanging', () => {
  for (const input of ['not json', '', '[]', 'null', '42']) {
    const result = runHook(input);
    assert.equal(result.signal, null, `exited on its own for ${JSON.stringify(input)}`);
    assert.equal(result.status, 2, `deny-safe for ${JSON.stringify(input)}`);
    assert.equal(JSON.parse(result.stdout).permission, 'deny');
  }
});

test('secret-path-guard: exits once a full payload arrives even if stdin stays open', async () => {
  const child = spawn(process.execPath, [hookPath], { stdio: ['pipe', 'pipe', 'pipe'] });
  let timer: NodeJS.Timeout | undefined;
  try {
    let stdout = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    const exited = new Promise<number | null>((resolve) => child.on('exit', (code) => resolve(code)));
    // hazard: a regression here hangs the hook, so the wait is capped and the child killed in finally.
    const timedOut = new Promise<'timeout'>((resolve) => (timer = setTimeout(() => resolve('timeout'), 4000)));
    child.stdin.write(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'certs/client.pem' } }));
    const code = await Promise.race([exited, timedOut]);
    assert.equal(code, 2);
    assert.equal(JSON.parse(stdout).permission, 'deny');
  } finally {
    clearTimeout(timer);
    child.kill();
  }
});

test('proof-secret-path-guard-no-ask-hook: only allow or deny, never ask', () => {
  const payloads: unknown[] = [
    { tool_name: 'Read', tool_input: { file_path: 'certs/client.pem' } },
    { tool_name: 'Read', tool_input: { file_path: '.env.example' } },
    { command: 'cat ./secrets/id_rsa' },
    'not json',
  ];
  for (const payload of payloads) {
    assert.ok(['allow', 'deny'].includes(decide(payload).decision));
    const result = runHook(typeof payload === 'string' ? payload : JSON.stringify(payload));
    const out = JSON.parse(result.stdout);
    assert.ok(['allow', 'deny'].includes(out.permission));
    if (out.permission === 'allow') assert.equal(out.hookSpecificOutput, undefined);
    else assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
    assert.doesNotMatch(result.stdout, /"ask"/);
  }
  for (const file of ['secret-paths.mjs', 'secret-path-guard.mjs']) {
    const source = readFileSync(path.join(hooksDir, file), 'utf8');
    assert.doesNotMatch(source, /['"`]ask['"`]/, `${file} has no ask decision`);
  }
});

function bash(command: string) {
  return runHook(JSON.stringify({ tool_name: 'Bash', tool_input: { command } }));
}

test('proof-sp-it1-brace-shell-deny: a brace alternative that is secret-shaped denies the command', () => {
  assertDenied(bash('cat {.env,README.md}'));
  assertDenied(bash('cat {x.pem,y}'));
  assertDenied(bash('cat {a,{b,.env}}'));
});

test('proof-sp-it1-brace-glob-grep-deny: Glob and Grep brace patterns deny', () => {
  assertDenied(runHook(JSON.stringify({ tool_name: 'Glob', tool_input: { pattern: '*.{pem,key}' } })));
  assertDenied(runHook(JSON.stringify({ tool_name: 'Grep', tool_input: { pattern: 'x', path: '*.{pem,key}' } })));
  assertDenied(runHook(JSON.stringify({ tool_name: 'Grep', tool_input: { pattern: 'x', glob: '*.{pem,key}' } })));
});

test('proof-sp-it1-brace-cap-deny: a word past 256 alternatives denies the whole call', () => {
  assertDenied(bash(`cat ${'{a,b}'.repeat(9)}`));
  assertAllowed(bash(`cat ${'{a,b}'.repeat(8)}`));
});

test('proof-sp-it1-brace-safe-allow: benign brace words are allowed', () => {
  assertAllowed(bash('ls docs/{adrs,runbooks}'));
  assertAllowed(runHook(JSON.stringify({ tool_name: 'Glob', tool_input: { pattern: '*.{md,mjs}' } })));
  assertAllowed(bash("awk '{print $1}' file"));
});

test('proof-sp-it1-colon-deny: a colon tail that is secret-shaped denies the command', () => {
  assertDenied(bash('git show HEAD:.env'));
  assertDenied(bash('scp prod:.env /dev/stdout'));
  assertDenied(bash('git show HEAD:config/{.env,x}'));
});

test('proof-sp-it1-colon-allow: ordinary colon and assignment words are allowed', () => {
  assertAllowed(bash('git show HEAD:README.md'));
  assertAllowed(bash('FOO=bar.txt cmd'));
  assertAllowed(bash('curl https://example.com'));
  assertAllowed(bash("awk '{print $1}' file"));
});

test('proof-sp-it1-guard-error-blocks: an unhandled error inside the guard exits 2', () => {
  const preload = `data:text/javascript,${encodeURIComponent(
    "process.stdin.setEncoding = () => { throw new Error('forced guard failure'); };",
  )}`;
  const result = spawnSync(process.execPath, ['--import', preload, hookPath], {
    input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'README.md' } }),
    encoding: 'utf8',
    timeout: 10_000,
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /forced guard failure/);
});

test('proof-sp-it1-symlink-entry: the guard still decides when run through a symlinked path', () => {
  const link = path.join(mkdtempSync(path.join(tmpdir(), 'guard-link-')), 'hooks');
  symlinkSync(hooksDir, link, 'dir');
  const result = spawnSync(process.execPath, [path.join(link, 'secret-path-guard.mjs')], {
    input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: '.env' } }),
    encoding: 'utf8',
    timeout: 10_000,
  });
  assert.equal(result.status, 2);
});

test('proof-sp-it1-cursor-allow-output: an allowed read and shell command print a Cursor allow decision', () => {
  for (const payload of [{ tool_name: 'Read', tool_input: { file_path: 'README.md' } }, { command: 'pwd' }]) {
    assertAllowed(runHook(JSON.stringify(payload)));
  }
});

test('proof-secret-path-property-allow: code property expressions are allowed, real .key files are blocked', () => {
  for (const p of ['Property.key', 'item.key', 'obj.item.key', 'x.items.key']) {
    assert.equal(isSecretPath(p), false, `isSecretPath(${p})`);
  }
  for (const p of ['server.key', './a.key', '*.key', 'src/item.key']) {
    assert.equal(isSecretPath(p), true, `isSecretPath(${p})`);
  }
});

test('proof-secret-path-command-property: property expressions in code commands are allowed, file args blocked', () => {
  for (const command of ['cat server.key', 'cat ./a.key', 'git show HEAD:.key', 'rg foo server.key']) {
    assert.equal(commandTouchesSecret(command), true, command);
  }
  for (const command of [
    "node -e 'console.log(x.item.key)'",
    "jq '.item.key' f.json",
    "rg 'Property.key' src",
    "node -e 'obj.items.key'",
  ]) {
    assert.equal(commandTouchesSecret(command), false, command);
  }
});

test('proof-secret-path-guard-antigravity-deny: Antigravity denies with exit 0 and camelCase protojson', () => {
  const result = runAntigravityHook(
    JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'certs/client.pem' } }),
  );
  assert.equal(result.signal, null);
  assert.equal(result.status, 0, result.stderr);
  const out = JSON.parse(result.stdout);
  assert.equal(out.decision, 'deny');
  assert.ok(typeof out.reason === 'string' && out.reason.length > 0);
});

test('proof-secret-path-guard-antigravity-allow: Antigravity allows with exit 0 and a continue decision', () => {
  const result = runAntigravityHook(JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'README.md' } }));
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).decision, 'continue');
});

test('proof-secret-path-guard-antigravity-fail-open: deny stays exit 0, never the fail-open non-zero exit', () => {
  const deny = runAntigravityHook(JSON.stringify({ command: 'cat ./secrets/id_rsa' }));
  assert.equal(deny.status, 0, deny.stderr);
  assert.equal(JSON.parse(deny.stdout).decision, 'deny');
});
