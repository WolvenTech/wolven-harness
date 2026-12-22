import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { discoverLandscape } from '../src/uninstall/discover.js';
import { makeRepo, run } from './helpers/fixture.js';

const flags = ['--git-host', 'gh', '--runtimes', 'claude'];
const config = '{\n  "extends": ["no-hooks"]\n}\n';
const manifest = {
  name: 'consumer',
  scripts: { 'harness:score': 'harness-score' },
  devDependencies: { 'harness-score': '1.12.5' },
};
const packageJson = `${JSON.stringify(manifest, null, 2)}\n`;

test('proof-silent-score-legacy: a full rerun keeps an older score file, script and dependency', async () => {
  const root = await makeRepo(
    { 'package.json': packageJson, '.harness-score.json': config },
    { git: true, layout: 'home' },
  );

  const result = await run(['setup', ...flags], { cwd: root });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(path.join(root, '.harness-score.json'), 'utf8'), config);
  const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['harness:score'], 'harness-score');
  assert.deepEqual(pkg.devDependencies, manifest.devDependencies);
});

test('proof-silent-score-legacy: a quiet rerun keeps an older score file, script and dependency', async () => {
  const root = await makeRepo({ 'package.json': packageJson }, { git: true });
  assert.equal((await run(['setup', ...flags], { cwd: root })).code, 0);
  const target = path.join(root, '.wolven-harness', '.harness-score.json');
  await writeFile(target, config);

  const result = await run(['setup', ...flags], { cwd: root });

  assert.equal(result.code, 0, result.stderr);
  assert.equal(await readFile(target, 'utf8'), config);
  assert.equal(await readFile(path.join(root, 'package.json'), 'utf8'), packageJson);
});

test('proof-silent-score-legacy: uninstall still finds the score file of an older install', async () => {
  const root = await makeRepo({}, { git: true, layout: 'home' });
  assert.equal((await run(['setup', ...flags], { cwd: root })).code, 0);
  const file = path.join(root, '.harness-score.json');
  await writeFile(file, '{\n  "rules": {}\n}\n');

  const [install] = await discoverLandscape(root);

  assert.ok(install.artifacts.includes(file));
});
