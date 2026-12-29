import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from './helpers/fixture.js';
import { minimalValidateFixture } from './helpers/skill-contract.js';

const DEPRECATED_ADR = [
  '---',
  'type: adr',
  'title: Cache with Memcached',
  'description: Cache session state in Memcached; replaced by the Redis decision.',
  'status: deprecated',
  'superseded_by: adr-008-cache-with-redis',
  '---',
  '',
  '# Cache with Memcached',
  '',
].join('\n');

const STABLE_ADR = [
  '---',
  'type: adr',
  'title: Cache with Redis',
  'description: Cache session state in Redis with append-only persistence.',
  'status: stable',
  '---',
  '',
  '# Cache with Redis',
  '',
].join('\n');

function decisionNote(reference: string, status: 'draft' | 'stable'): string {
  return [
    '---',
    'type: note',
    'title: Decision audit',
    'description: Records the result of auditing the existing decisions.',
    `status: ${status}`,
    '---',
    '',
    '# Decision audit',
    '',
    '| Number | Title | Status |',
    '| --- | --- | --- |',
    `| ${reference} | Cache with Memcached | deprecated |`,
    '',
  ].join('\n');
}

test('session-note-fixture: a table row for a deprecated ADR passes when named by bare number, fails as a claim token', async () => {
  const notePath = 'docs/notes/decision-audit/decision-audit-note.md';
  const adrs = {
    'docs/adrs/adr-007-cache-with-memcached.md': DEPRECATED_ADR,
    'docs/adrs/adr-008-cache-with-redis.md': STABLE_ADR,
  };

  const bare = await minimalValidateFixture({ ...adrs, [notePath]: decisionNote('007', 'stable') });
  const bareResult = await run(['validate'], { cwd: bare });
  assert.equal(bareResult.code, 0, bareResult.stdout + bareResult.stderr);

  const tokens = await minimalValidateFixture({ ...adrs, [notePath]: decisionNote('ADR-007', 'stable') });
  const tokensResult = await run(['validate'], { cwd: tokens });
  assert.notEqual(tokensResult.code, 0);
  assert.match(tokensResult.stdout + tokensResult.stderr, /claim-deprecated/);
});

for (const status of ['draft', 'stable'] as const) {
  test(`decision audit: a ${status} note passes the writing profile`, async () => {
    const cwd = await minimalValidateFixture({
      'docs/notes/decision-audit/decision-audit-note.md': decisionNote('007', status),
    });
    const result = await run(['validate'], { cwd });
    assert.equal(result.code, 0, result.stdout + result.stderr);
    assert.doesNotMatch(result.stdout, /profile-/);
  });
}
