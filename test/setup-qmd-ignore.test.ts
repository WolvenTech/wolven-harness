import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { makeRepo, run } from './helpers/fixture.js';

const execFileAsync = promisify(execFile);
const ARGS = ['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'];

test('setup-qmd-ignore: a fresh init writes .qmd/.gitignore and git ignores the local index and lock files', async () => {
  const dir = await makeRepo({}, { git: true });

  const result = await run(ARGS, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(
    await readFile(path.join(dir, '.wolven-harness/.qmd/.gitignore'), 'utf8'),
    'index.sqlite*\nindex.yml.lock.sqlite*\n.qmd-embed.lock.sqlite*\n',
  );
  const bases = ['index.sqlite', 'index.yml.lock.sqlite', '.qmd-embed.lock.sqlite'];
  for (const name of bases.flatMap((base) => [base, `${base}-wal`, `${base}-shm`, `${base}-journal`])) {
    const check = await execFileAsync('git', ['check-ignore', `.wolven-harness/.qmd/${name}`], { cwd: dir });
    assert.equal(check.stdout.trim(), `.wolven-harness/.qmd/${name}`);
  }
});

test('setup-qmd-ignore: an existing .qmd/.gitignore is kept', async () => {
  const dir = await makeRepo({ '.wolven-harness/.qmd/.gitignore': 'mine\n' }, { git: true });

  const result = await run(ARGS, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(path.join(dir, '.wolven-harness/.qmd/.gitignore'), 'utf8'), 'mine\n');
});
