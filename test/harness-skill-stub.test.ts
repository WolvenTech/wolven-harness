import assert from 'node:assert/strict';
import { test } from 'node:test';
import { run } from './helpers/fixture.js';
import { minimalValidateFixture } from './helpers/skill-contract.js';

test('stub-template: a rendered stub passes validate with no skill-frontmatter finding and exactly one skill-stub-open warning', async () => {
  const skillPath = '.agents/skills/payments-gateway/SKILL.md';
  const skillMd = [
    '---',
    'name: payments-gateway',
    'description: Guides changes to the configured payment gateway.',
    'metadata:',
    '  wolven-harness: stub',
    'disable-model-invocation: true',
    '---',
    '',
    '# Payment gateway',
    '',
  ].join('\n');

  const dir = await minimalValidateFixture({
    [skillPath]: skillMd,
  });

  const result = await run(['validate'], { cwd: dir });

  assert.equal(result.code, 0, result.stdout);
  assert.doesNotMatch(result.stdout, /skill-frontmatter/);
  const matches = result.stdout.match(/skill-stub-open/g) ?? [];
  assert.equal(matches.length, 1);
  assert.match(result.stdout, new RegExp(`skill-stub-open.*${skillPath.replace(/\./g, '\\.')}`));
});
