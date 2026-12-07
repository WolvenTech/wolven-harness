import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { makeRepo, run } from './helpers/fixture.js';

const execFileAsync = promisify(execFile);
const ARGS = ['setup', '--git-host', 'gh', '--runtimes', 'codex'];

test('setup-qmd-ignore: a fresh init writes .qmd/.gitignore and git ignores the local index and lock files', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });

  const result = await run(ARGS, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(
    await readFile(path.join(dir, '.qmd/.gitignore'), 'utf8'),
    'index.sqlite*\nindex.yml.lock.sqlite*\n.qmd-embed.lock.sqlite*\n',
  );
  assert.match(result.stdout, /✔ \.qmd\/index\.yml \(search index config\) and \.qmd\/\.gitignore/);
  const bases = ['index.sqlite', 'index.yml.lock.sqlite', '.qmd-embed.lock.sqlite'];
  for (const name of bases.flatMap((base) => [base, `${base}-wal`, `${base}-shm`, `${base}-journal`])) {
    const check = await execFileAsync('git', ['check-ignore', `.qmd/${name}`], { cwd: dir });
    assert.equal(check.stdout.trim(), `.qmd/${name}`);
  }
  await assert.rejects(execFileAsync('git', ['check-ignore', '.qmd/index.yml'], { cwd: dir }));
});

test('setup-qmd-ignore: an existing .qmd/.gitignore is kept and reported as kept', async () => {
  const dir = await makeRepo({ '.qmd/.gitignore': 'mine\n' }, { git: true, layout: 'home' });

  const result = await run(ARGS, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(path.join(dir, '.qmd/.gitignore'), 'utf8'), 'mine\n');
  assert.match(result.stdout, /kept your existing \.qmd\/\.gitignore/);
});
