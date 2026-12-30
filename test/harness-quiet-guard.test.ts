import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { quietGeneratedFiles, runtimeRow } from '../src/setup/runtimes.js';

test('proof-sp-it1-quiet-install-hooks: the quiet Claude guard command blocks when node is missing', async (t) => {
  const settings = quietGeneratedFiles(runtimeRow('claude'), [], '', '.wolven-harness').get(
    '.claude/settings.local.json',
  );
  assert.ok(settings);
  const command: string = JSON.parse(settings).hooks.PreToolUse[0].hooks[0].command;
  assert.match(command, /secret-path-guard\.mjs" \|\| exit 2$/);
  const project = await mkdtemp(path.join(tmpdir(), 'quiet-guard-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const result = spawnSync('/bin/sh', ['-c', command], {
    env: { CLAUDE_PROJECT_DIR: project, PATH: project },
    input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'README.md' } }),
    encoding: 'utf8',
  });
  assert.equal(result.status, 2);
});
