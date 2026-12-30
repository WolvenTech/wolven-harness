import assert from 'node:assert/strict';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkQmd, QMD_INSTALL_HINT } from '../src/setup/qmd.js';

/** A temp dir holding an executable `qmd` stub. */
async function fakeQmdOnPath(): Promise<{ dir: string; cleanup: () => Promise<void> }> {
  const dir = await mkdtemp(path.join(tmpdir(), 'qmd-check-'));
  const bin = path.join(dir, 'qmd');
  await writeFile(bin, '#!/bin/sh\nexit 0\n', 'utf8');
  await chmod(bin, 0o755);
  return { dir, cleanup: async () => rm(dir, { recursive: true, force: true }) };
}

test('qmd check runs `qmd update` when qmd is on PATH and never installs it', async () => {
  const { dir, cleanup } = await fakeQmdOnPath();
  try {
    const exec = async (cmd: string, args: string[]) => {
      if (cmd === 'qmd') {
        assert.deepEqual(args, ['update']);
        return { stdout: '', stderr: '' };
      }
      throw new Error(`unexpected command ${cmd}`);
    };
    const outcome = await checkQmd({ PATH: dir }, { exec });
    assert.equal(outcome.present, true);
    assert.match(outcome.message, /qmd update/);
  } finally {
    await cleanup();
  }
});

test('qmd check prints the one-line install command when qmd is absent', async () => {
  const empty = await mkdtemp(path.join(tmpdir(), 'qmd-empty-'));
  try {
    const outcome = await checkQmd({ PATH: empty });
    assert.equal(outcome.present, false);
    assert.equal(outcome.message, QMD_INSTALL_HINT);
    assert.match(outcome.message, /npm install -g @tobilu\/qmd/);
  } finally {
    await rm(empty, { recursive: true, force: true });
  }
});

test('qmd check degrades to a retry hint when `qmd update` fails', async () => {
  const { dir, cleanup } = await fakeQmdOnPath();
  try {
    const exec = async () => {
      throw new Error('update failed');
    };
    const outcome = await checkQmd({ PATH: dir }, { exec });
    assert.equal(outcome.present, true);
    assert.match(outcome.message, /qmd update.*failed/);
  } finally {
    await cleanup();
  }
});
