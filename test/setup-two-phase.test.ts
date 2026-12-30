import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRepo, run } from './helpers/fixture.js';
import { walkFiles } from './helpers/walk.js';

test('setup --offline: skips Phase 2, leaving no TLC skills and no qmd note', async () => {
  const dir = await makeRepo({}, { git: true });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude', '--offline'], { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  const files = await walkFiles(dir);
  assert.ok(!files.some((f) => f.includes('tlc-spec-lean') || f.includes('tlc-spec-driven')), 'no TLC skills fetched');
  assert.ok(!files.includes('.wolven-harness/.agents/skills/LICENSE'), 'no TLC LICENSE');
  assert.doesNotMatch(result.stdout + result.stderr, /npm install -g @tobilu\/qmd/, 'no qmd install hint offline');
  // why: Phase 1 local writes still land even when Phase 2 is skipped offline.
  assert.ok(files.includes('AGENTS.md'));
  assert.ok(files.includes('.wolven-harness.json'));
  assert.ok(files.includes('.claude/rules/wolven-router.md'));
});

test('setup: qmd present on PATH runs qmd update automatically', async () => {
  const dir = await makeRepo({}, { git: true });
  const qmdDir = await makeRepo({});
  const log = path.join(qmdDir, 'ran.log');
  const qmdBin = path.join(qmdDir, 'qmd');
  await writeFile(qmdBin, `#!/bin/sh\necho update > "${log}"\n`, { mode: 0o755 });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex'], {
    cwd: dir,
    env: { PATH: qmdDir },
  });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(log, 'utf8'), 'update\n');
  assert.match(result.stdout, /qmd index updated/);
});

test('setup: qmd absent on PATH prints the one-line install command and never installs', async () => {
  const dir = await makeRepo({}, { git: true });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex'], {
    cwd: dir,
    env: { PATH: '' },
  });

  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /npm install -g @tobilu\/qmd/);
  // why: Phase 1 local writes still land when qmd is absent from PATH.
  assert.ok((await walkFiles(dir)).includes('.wolven-harness.json'));
});

test('setup: empty and populated repos share the identical quiet layout', async () => {
  const empty = await makeRepo({}, { git: true });
  const populated = await makeRepo({ 'README.md': '# existing\n', 'src/index.ts': 'x\n' }, { git: true });

  for (const dir of [empty, populated]) {
    const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });
    assert.equal(result.code, 0, result.stderr);
    assert.ok((await walkFiles(dir)).includes('.wolven-harness/.agents/skills/wolven-guide/SKILL.md'));
  }

  // why: empty and populated repos must share the identical harness home layout.
  const homeFiles = async (root: string) => (await walkFiles(path.join(root, '.wolven-harness'))).sort();
  assert.deepEqual(await homeFiles(empty), await homeFiles(populated));
});
