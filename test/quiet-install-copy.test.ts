import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { flatten } from './helpers/prose.js';

const run = promisify(execFile);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const GUIDE = path.join(ROOT, 'templates', '.agents', 'skills', 'wolven-guide', 'SKILL.md');
const PARITY_HOOK = path.join(ROOT, 'templates', '.agents', 'hooks', 'worktree-parity.mjs');

test('proof-quiet-install-tracked-changes: the guide delegates the preview and confirmation to setup', async () => {
  const guide = flatten(await readFile(GUIDE, 'utf8'));
  assert.match(guide, /exact managed AGENTS\.md block and its single confirmation/);
  assert.match(guide, /Preserve project text outside the managed block/);
  assert.match(guide, /obtain approval before each shared-file edit or deletion/);
});

test('proof-quiet-install-next-step: the guide identifies the setup and verification commands', async () => {
  const guide = flatten(await readFile(GUIDE, 'utf8'));
  assert.match(guide, /Run `wolven-harness setup` with the supported options for that location/);
  assert.match(guide, /Run `wolven-harness doctor` against the installed project/);
  assert.match(guide, /Rerun doctor and `wolven-harness validate` and report any remaining findings/);
});

test('proof-quiet-install-next-step: the parity warning names the next step', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wh-copy-'));
  try {
    const { stdout } = await run(process.execPath, [PARITY_HOOK], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    });
    const lines = stdout.trim().split('\n');
    assert.ok(lines.length >= 1);
    for (const line of lines) assert.match(line, /Next: /);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
