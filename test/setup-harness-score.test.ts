import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRepo, run } from './helpers/fixture.js';

test('setup preserves an existing score script, dependency, and score configuration', async () => {
  const scoreConfig = '{"drop":["my-existing-check"]}\n';
  const root = await makeRepo(
    {
      'package.json': JSON.stringify({
        name: 'client',
        scripts: { 'harness:score': 'custom-score' },
        devDependencies: { 'harness-score': '1.0.0' },
      }),
      '.harness-score.json': scoreConfig,
    },
    { git: true, layout: 'home' },
  );
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--skills', 'none'], { cwd: root });

  assert.equal(result.code, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /install.*harness-score|run.*harness-score/i);
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['harness:score'], 'custom-score');
  assert.deepEqual(pkg.devDependencies, { 'harness-score': '1.0.0' });
  assert.equal(await readFile(path.join(root, '.harness-score.json'), 'utf8'), scoreConfig);
});
