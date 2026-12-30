import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRepo, run } from './helpers/fixture.js';

test('setup --offline is accepted and skips the Phase 2 network steps', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  // why: the local Phase 1 write must land before Phase 2 is gated off by --offline.
  assert.ok((await readFile(path.join(dir, '.wolven-harness.json'), 'utf8')).includes('"version": 1'));
  // why: --offline skips Phase 2, so neither the TLC warning nor the qmd install hint prints.
  assert.doesNotMatch(result.stderr, /TLC|tlc-spec/);
  assert.doesNotMatch(result.stderr, /qmd update|install -g @tobilu/);
});

test('setup --offline writes no TLC skills', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);

  const { existsSync } = await import('node:fs');
  assert.equal(existsSync(path.join(dir, '.agents', 'skills', 'tlc-spec-lean')), false);
  assert.equal(existsSync(path.join(dir, '.agents', 'skills', 'tlc-spec-driven')), false);
});

test('setup rejects an unknown flag alongside --offline', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline', '--nope'], { cwd: dir });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /unknown option/);
});
