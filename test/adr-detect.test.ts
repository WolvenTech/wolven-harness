import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { detectAdrFolders } from '../src/setup/adr.js';
import { renderQmdIndex } from '../src/setup/render-wolven.js';
import { makeRepo, run } from './helpers/fixture.js';

test('adr-detect finds client ADR folders and skips the profile folder', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'adr-detect-'));
  try {
    for (const folder of ['docs/adr', 'docs/decisions', 'adr', 'adrs', 'docs/adrs']) {
      await mkdir(path.join(dir, folder), { recursive: true });
    }

    const found = await detectAdrFolders(dir);
    assert.deepEqual(
      found.map((c) => c.path),
      ['./docs/adr', './docs/decisions', './adr', './adrs'],
    );
    assert.ok(
      found.every((c) => !c.path.includes('docs/adrs')),
      'profile folder is not re-listed',
    );
    assert.equal(new Set(found.map((c) => c.name)).size, found.length, 'collection slugs are unique');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('adr-detect appends client ADR collections with an archived-excluding pattern', async () => {
  const template = 'collections:\n  adrs:\n    path: ./docs/adrs\n    pattern: "*.md"\n';
  const collections = [
    { name: 'decisions', path: './docs/decisions' },
    { name: 'adr', path: './adr' },
  ];

  const rendered = renderQmdIndex(template, undefined, false, collections);
  assert.match(rendered, /decisions:\n {4}path: \.\/docs\/decisions\n {4}pattern: "!\(archived\)\/\*\*\/\*\.md"/);
  assert.match(rendered, /adr:\n {4}path: \.\/adr\n {4}pattern: "!\(archived\)\/\*\*\/\*\.md"/);
  assert.match(rendered, /adrs:\n {4}path: \.\/docs\/adrs/);
});

test('adr-detect indexes client ADR folders on a full setup', async () => {
  const dir = await makeRepo(
    {
      'docs/decisions/0001-use-postgres.md': '# ADR 0001\n',
      'docs/decisions/adr-0002-logging.md': '# ADR 0002\n',
    },
    { git: true, layout: 'home' },
  );

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);

  const index = await readFile(path.join(dir, '.qmd', 'index.yml'), 'utf8');
  assert.match(index, /decisions:\n {4}path: \.\/docs\/decisions/);
  assert.match(index, /pattern: "!\(archived\)\/\*\*\/\*\.md"/);
});

test('adr-detect ignores an ADR-free repo without adding collections', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'adr-free-'));
  try {
    assert.deepEqual(await detectAdrFolders(dir), []);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
