import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { detectClientAdrFolders, renderQmdIndex } from '../src/setup/render-wolven.js';
import { makeRepo } from './helpers/fixture.js';

test('setup-client-adrs: detects common client ADR folders and skips the harness home', async () => {
  const root = await makeRepo({
    'docs/decisions/0001-a.md': '# one\n',
    'docs/adr/0002-b.md': '# two\n',
    'adr/0003-c.md': '# three\n',
    'adrs/0004-d.md': '# four\n',
    'docs/adrs/adr-000-record-architecture-decisions.md': '# harness\n',
  });
  await mkdir(path.join(root, '.wolven-harness', 'adr'), { recursive: true });

  assert.deepEqual(await detectClientAdrFolders(root), ['adr', 'adrs', 'docs/adr', 'docs/decisions']);
});

test('setup-client-adrs: adds one QMD collection per folder with layout-relative paths', () => {
  const template = 'collections:\n  adrs:\n    path: ./docs/adrs\n    pattern: "*.md"\n';
  const folders = ['adr', 'docs/decisions'];

  const full = renderQmdIndex(template, [], false, folders);
  assert.match(full, /client-adrs-1:\n {4}path: \.\/adr/);
  assert.match(full, /client-adrs-2:\n {4}path: \.\/docs\/decisions/);

  const quiet = renderQmdIndex(template, [], true, folders);
  assert.match(quiet, /client-adrs-1:\n {4}path: \.\.\/adr/);
  assert.match(quiet, /client-adrs-2:\n {4}path: \.\.\/docs\/decisions/);
});

test('setup-client-adrs: no client folders leaves the index unchanged', () => {
  const template = 'collections:\n  adrs:\n    path: ./docs/adrs\n    pattern: "*.md"\n';
  assert.equal(renderQmdIndex(template, [], false, []), template);
});
