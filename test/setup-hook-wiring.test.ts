import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { pathExists } from '../src/path-exists.js';
import { makeRepo, run } from './helpers/fixture.js';

const GUARD = '.wolven-harness/.agents/hooks/secret-path-guard.mjs';
const SESSION = '.wolven-harness/.agents/hooks/session-start.mjs';

async function setup(dir: string, runtimes: string) {
  return run(['setup', '--git-host', 'gh', '--runtimes', runtimes, '--offline'], { cwd: dir });
}

async function readJson(dir: string, rel: string): Promise<Record<string, unknown>> {
  return JSON.parse(await readFile(path.join(dir, rel), 'utf8')) as Record<string, unknown>;
}

test('proof-secret-path-guard-cursor-wiring: cursor gets .cursor/hooks.json running the guard on reads and shell', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'cursor');
  assert.equal(result.code, 0, result.stderr);

  const config = await readJson(dir, '.cursor/hooks.json');
  assert.equal(config.version, 1);
  const hooks = config.hooks as Record<string, { command: string; failClosed?: boolean }[]>;
  for (const event of ['beforeReadFile', 'beforeShellExecution']) {
    assert.ok(
      hooks[event]?.some((entry) => entry.command.includes(GUARD)),
      `${event} should run ${GUARD}`,
    );
    assert.ok(
      hooks[event]?.every((entry) => entry.failClosed === true),
      `${event} should fail closed`,
    );
  }
  assert.ok(await pathExists(path.join(dir, GUARD)), `${GUARD} should be copied`);
});

test('proof-secret-path-guard-claude-wiring: claude gets .claude/settings.json with SessionStart and a PreToolUse guard', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'claude');
  assert.equal(result.code, 0, result.stderr);

  const config = await readJson(dir, '.claude/settings.json');
  const hooks = config.hooks as Record<string, unknown>;
  const sessionStart = hooks.SessionStart as {
    matcher: string;
    hooks: { type: string; command: string; source?: string }[];
  }[];
  assert.ok(sessionStart[0].hooks[0].command.includes(SESSION), sessionStart[0].hooks[0].command);
  assert.equal(sessionStart[0].hooks[0].source, 'compact');

  const preToolUse = hooks.PreToolUse as { matcher: string; hooks: { type: string; command: string }[] }[];
  assert.ok(preToolUse[0].matcher.split('|').includes('Read') && preToolUse[0].matcher.split('|').includes('Bash'));
  assert.equal(preToolUse[0].hooks[0].type, 'command');
  assert.ok(preToolUse[0].hooks[0].command.includes(GUARD), preToolUse[0].hooks[0].command);
});

test('proof-secret-path-guard-codex-wiring: codex gets .codex/hooks.json and .codex/config.toml with hooks enabled', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'codex');
  assert.equal(result.code, 0, result.stderr);

  const config = await readJson(dir, '.codex/hooks.json');
  const hooks = config.hooks as Record<string, { command: string }[]>;
  assert.ok(hooks.PreToolUse?.some((entry) => entry.command.includes(GUARD)));
  assert.ok(hooks.SessionStart?.some((entry) => entry.command.includes(SESSION)));
  assert.equal(await readFile(path.join(dir, '.codex/config.toml'), 'utf8'), '[features]\nhooks = true\n');
});

test('proof-secret-path-guard-antigravity-wiring: antigravity gets .agents/hooks.json with --runtime antigravity', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'antigravity');
  assert.equal(result.code, 0, result.stderr);

  const config = await readJson(dir, '.agents/hooks.json');
  const hooks = config.hooks as Record<string, { command: string }[]>;
  const preToolUse = hooks.PreToolUse ?? [];
  assert.ok(
    preToolUse.some((entry) => entry.command.includes('--runtime antigravity')),
    JSON.stringify(preToolUse),
  );
  assert.ok(preToolUse.some((entry) => entry.command.includes(GUARD)));
});

test('hook config is written for cursor even when an inline runtime is also selected', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'codex,cursor');
  assert.equal(result.code, 0, result.stderr);

  assert.ok(await pathExists(path.join(dir, '.cursor/hooks.json')));
  assert.ok(await pathExists(path.join(dir, '.codex/hooks.json')));
  assert.equal(await pathExists(path.join(dir, '.claude/settings.json')), false);
});

test('pre-existing hook config is merged, not skipped', async () => {
  const cursorHooks = '{ "version": 1, "hooks": { "stop": [{ "command": "./mine.sh" }] } }\n';
  const claudeSettings = '{ "permissions": { "allow": ["Bash(ls)"] } }\n';
  const dir = await makeRepo(
    { 'README.md': '# demo\n', '.cursor/hooks.json': cursorHooks, '.claude/settings.json': claudeSettings },
    { git: true },
  );

  const result = await setup(dir, 'claude,cursor');
  assert.equal(result.code, 0, result.stderr);

  const cursor = await readJson(dir, '.cursor/hooks.json');
  const cursorHooksObj = cursor.hooks as Record<string, { command: string }[]>;
  assert.ok(
    cursorHooksObj.stop?.some((entry) => entry.command === './mine.sh'),
    'existing stop hook preserved',
  );
  assert.ok(
    cursorHooksObj.beforeReadFile?.some((entry) => entry.command.includes(GUARD)),
    'guard merged in',
  );

  const claude = await readJson(dir, '.claude/settings.json');
  assert.deepEqual(
    (claude.permissions as Record<string, unknown>).allow,
    ['Bash(ls)'],
    'existing permissions preserved',
  );
  const claudeHooks = claude.hooks as Record<string, unknown>;
  assert.ok(claudeHooks.PreToolUse !== undefined, 'guard merged in');
});

test('unmergeable pre-existing hook config is warned, not overwritten', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n', '.cursor/hooks.json': 'not-json\n' }, { git: true });

  const result = await setup(dir, 'cursor');
  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(path.join(dir, '.cursor/hooks.json'), 'utf8'), 'not-json\n');
  assert.match(result.stderr, /\.cursor\/hooks\.json already exists and could not be merged/);
});

test('proof-layer2-session-start: all four primary runtimes wire the shared reminder with no per-turn hook', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'claude,cursor,codex,antigravity');
  assert.equal(result.code, 0, result.stderr);
  assert.ok(await pathExists(path.join(dir, SESSION)), `${SESSION} copied once`);

  for (const rel of ['.claude/settings.json', '.cursor/hooks.json', '.codex/hooks.json', '.agents/hooks.json']) {
    const raw = await readFile(path.join(dir, rel), 'utf8');
    assert.ok(
      raw.includes('session-start.mjs') || raw.includes('SessionStart') || raw.includes('sessionStart'),
      `${rel} wires the reminder`,
    );
  }
  // invariant: no unconditional per-turn hooks (UserPromptSubmit / PreInvocation).
  for (const rel of ['.claude/settings.json', '.codex/hooks.json']) {
    const raw = await readFile(path.join(dir, rel), 'utf8');
    assert.doesNotMatch(raw, /UserPromptSubmit/);
  }
  assert.doesNotMatch(await readFile(path.join(dir, '.agents/hooks.json'), 'utf8'), /PreInvocation/);
});

test('the wired guard command denies a secret read from the repo root', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'claude,cursor');
  assert.equal(result.code, 0, result.stderr);

  const guard = spawnSync(process.execPath, [GUARD], {
    cwd: dir,
    input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'certs/client.pem' } }),
    encoding: 'utf8',
    timeout: 10_000,
  });
  assert.equal(guard.signal, null);
  assert.equal(guard.status, 2, guard.stderr);
});

test('proof-sp-it1-claude-unavailable-blocks: the wired claude command exits 2 without node or without the script', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });

  const result = await setup(dir, 'claude');
  assert.equal(result.code, 0, result.stderr);

  const config = await readJson(dir, '.claude/settings.json');
  const preToolUse = (config.hooks as Record<string, unknown>).PreToolUse as { hooks: { command: string }[] }[];
  const command = preToolUse[0].hooks[0].command;
  const input = JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'README.md' } });
  const runCommand = (PATH: string) =>
    spawnSync('/bin/sh', ['-c', command], {
      env: { CLAUDE_PROJECT_DIR: dir, PATH },
      input,
      encoding: 'utf8',
      timeout: 10_000,
    });

  const nodeDir = path.dirname(process.execPath);
  assert.equal(runCommand(nodeDir).status, 0, 'an allowed read should still pass');
  assert.equal(runCommand(path.join(dir, 'no-node-here')).status, 2, 'no node on PATH should block');

  await rm(path.join(dir, GUARD));
  assert.equal(runCommand(nodeDir).status, 2, 'a missing guard script should block');
});

test('proof-sp-it1-readme-parity: README snippets are byte-equal to the full-install hook config', async () => {
  const dir = await makeRepo({ 'README.md': '# demo\n' }, { git: true });
  const result = await setup(dir, 'cursor,claude');
  assert.equal(result.code, 0, result.stderr);

  const readme = await readFile(path.resolve('templates/.agents/hooks/README.md'), 'utf8');
  const blocks = [...readme.matchAll(/```json\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const rel of ['.cursor/hooks.json', '.claude/settings.json']) {
    const written = await readFile(path.join(dir, rel), 'utf8');
    assert.ok(blocks.includes(written), `README shows exactly what setup writes to ${rel}`);
  }
});
