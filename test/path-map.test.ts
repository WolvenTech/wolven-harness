import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { mapQuietInstallPaths, QUIET_INSTALL_PATH_MAP } from '../src/setup/path-map.js';

test('proof-quiet-install-fixed-map: exactly two prefixes', () => {
  assert.deepEqual(QUIET_INSTALL_PATH_MAP, {
    'docs/': '.wolven-harness/docs/',
    '.agents/': '.wolven-harness/.agents/',
  });
  const text = 'docs/adrs/ and .agents/skills/ and .qmd/index.yml';
  assert.equal(
    mapQuietInstallPaths(text),
    '.wolven-harness/docs/adrs/ and .wolven-harness/.agents/skills/ and .qmd/index.yml',
  );
});

test('proof-quiet-install-pathmap-boundary: rewrites only at path-token starts', () => {
  for (const boundary of ['', '\n', ' ', '\t', '\r\n', '`', "'", '"', '(']) {
    for (const prefix of ['docs/', '.agents/'] as const) {
      assert.equal(mapQuietInstallPaths(`${boundary}${prefix}x`), `${boundary}.wolven-harness/${prefix}x`);
    }
  }
  const unchanged = 'site/docs/ https://example.com/docs/ mydocs/ site/.agents/ my.agents/ [docs/ /docs/';
  assert.equal(mapQuietInstallPaths(unchanged), unchanged);
  assert.equal(
    mapQuietInstallPaths('`docs/adrs/` and (docs/specs/x)'),
    '`.wolven-harness/docs/adrs/` and (.wolven-harness/docs/specs/x)',
  );
});

test('quiet-install path map is idempotent', () => {
  const text = 'docs/adrs/\n`.agents/skills/` (docs/specs/x) site/docs/';
  const mapped = mapQuietInstallPaths(text);
  assert.equal(mapQuietInstallPaths(mapped), mapped);
});

test('proof-iter1-root-paths: mapping the wizard skill preserves its repository-root map path', () => {
  const source = new URL('../templates/.agents/skills/wolven-wizard/SKILL.md', import.meta.url);
  const mapped = mapQuietInstallPaths(readFileSync(source, 'utf8'));
  assert.match(mapped, /path: \.\/docs\/maps/);
  assert.doesNotMatch(mapped, /path: \.wolven-harness\/docs\/maps/);
});
