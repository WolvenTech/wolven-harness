import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('wolven-guide diagnoses before repair and verifies the result', async () => {
  await assertSkillBasics('wolven-guide');
  const { body } = await readSkill('wolven-guide');
  const flat = body.replace(/\s+/g, ' ');
  assert.match(flat, /Run `wolven-harness doctor` first/);
  assert.match(flat, /refresh one file at a time with approval/);
  assert.match(flat, /mention-only entry text.*marked block.*preserve its surrounding text/);
  assert.match(flat, /Re-run doctor and report remaining findings/);
});

test('wolven-guide preserves authored work during cleanup and offers an optional ADR audit', async () => {
  const { body } = await readSkill('wolven-guide');
  const flat = body.replace(/\s+/g, ' ');
  assert.match(flat, /Only offer an audit when useful or/);
  assert.match(flat, /Preserve client text, unrelated files, `docs\/` and `\.specs\/`/);
  assert.match(flat, /apply it only after explicit approval/);
});
