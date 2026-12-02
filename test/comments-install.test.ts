import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { execGit } from '../src/git.js';
import { renderWolven } from '../src/setup/render-wolven.js';
import type { Context } from '../src/setup/types.js';
import { makeRepo, run } from './helpers/fixture.js';
import { makeIo } from './helpers/io.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const repoTemplatesDir = path.join(repoRoot, 'templates');

async function freshFixture(): Promise<string> {
  return makeRepo(
    { 'package.json': `${JSON.stringify({ name: 'consumer', version: '1.0.0' }, null, 2)}\n` },
    { git: true, layout: 'home' },
  );
}

test('comments-install: setup adds exactly harness:validate, harness:comments and harness:score, and a re-run adds nothing', async () => {
  const dir = await freshFixture();

  const first = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude'], { cwd: dir });
  assert.equal(first.code, 0, first.stderr);

  const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.scripts).sort(), ['harness:comments', 'harness:score', 'harness:validate']);
  assert.equal(pkg.scripts['harness:validate'], 'wolven-harness validate');
  assert.equal(pkg.scripts['harness:comments'], 'wolven-harness comments');

  const afterFirst = await readFile(path.join(dir, 'package.json'), 'utf8');

  const second = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude'], { cwd: dir });
  assert.equal(second.code, 0, second.stderr);
  assert.doesNotMatch(second.stdout, /✔ package\.json scripts/);
  assert.match(
    second.stdout,
    /kept your existing package\.json scripts: harness:validate, harness:comments, harness:score, left untouched/,
  );

  const afterSecond = await readFile(path.join(dir, 'package.json'), 'utf8');
  assert.equal(afterSecond, afterFirst, 'second run leaves package.json byte-identical');
});

test('comments-install: rule file is created with the style hints and names the command', async () => {
  const dir = await freshFixture();

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);

  const rule = await readFile(path.join(dir, '.agents/rules/comments.md'), 'utf8');

  assert.match(rule, /why/i, 'explains why, not what');
  assert.match(rule, /`why:`/, 'names the why: tag');
  assert.match(rule, /`hazard:`/, 'names the hazard: tag');
  assert.match(rule, /`invariant:`/, 'names the invariant: tag');
  assert.match(rule, /better name/i, 'prefers a better name to a comment');
  assert.match(rule, /four lines/i, 'states the length limit');
  assert.match(rule, /narrate the change/i, 'forbids change narration');
  assert.match(rule, /ticket or requirement id/i, 'forbids planning ids, described generically');
  assert.match(rule, /wolven-harness comments/, 'names the command');
  assert.match(rule, /harness:comments/, 'names the installed script');
});

test('comments-install: WOLVEN.md cites .agents/rules/comments.md under Standing rules', async () => {
  const ctx: Context = { root: '/unused', templatesDir: repoTemplatesDir, io: makeIo('/unused') };
  const rendered = await renderWolven(ctx);

  const section = rendered.split('## Standing rules')[1]?.split('\n## ')[0] ?? '';
  assert.match(section, /\.agents\/rules\/comments\.md/);
});

test('comments-install: validate (spine included) passes on the fixture', async () => {
  const dir = await freshFixture();

  const initResult = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude'], { cwd: dir });
  assert.equal(initResult.code, 0, initResult.stderr);

  await execGit(dir, ['add', '--', '.agents/hooks']);
  await execGit(dir, ['commit', '-m', 'Track installed hooks']);

  const validateResult = await run(['validate'], { cwd: dir });

  assert.equal(validateResult.code, 0, validateResult.stdout + validateResult.stderr);
  assert.doesNotMatch(validateResult.stdout, /rule-missing/);
});
