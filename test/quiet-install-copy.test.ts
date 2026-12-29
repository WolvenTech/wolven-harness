import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PARITY_HOOK = path.join(ROOT, 'templates', '.agents', 'hooks', 'worktree-parity.mjs');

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
