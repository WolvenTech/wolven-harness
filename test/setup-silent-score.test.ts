import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { makeRepo, run } from './helpers/fixture.js';
import { walkFiles } from './helpers/walk.js';

const flags = ['--git-host', 'gh', '--runtimes', 'claude'];
const packageJson = `${JSON.stringify({ name: 'consumer', version: '1.0.0' }, null, 2)}\n`;

for (const [mode, layout] of [
  ['quiet', undefined],
  ['full', 'home'],
] as const) {
  test(`proof-silent-score-setup: a ${mode} install writes no score file or script and prints nothing about scoring`, async () => {
    const root = await makeRepo({ 'package.json': packageJson }, { git: true, layout });

    const result = await run(['setup', ...flags], { cwd: root, execPath: '/c/node_modules/.bin/wolven-harness' });

    assert.equal(result.code, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /score/i);
    assert.doesNotMatch(result.stderr, /score/i);
    const files = await walkFiles(root);
    assert.deepEqual(
      files.filter((file) => /(^|\/)\.[^/]*score[^/]*$/i.test(file)),
      [],
    );
    const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
    assert.deepEqual(
      Object.keys(pkg.scripts ?? {}).filter((key) => /score/i.test(key)),
      [],
    );
  });
}
