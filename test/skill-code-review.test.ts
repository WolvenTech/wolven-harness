import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('wolven-review preserves the shared skill and host reference contracts', async () => {
  await assertSkillBasics('wolven-review', { requireHarnessValidate: true });
});

test('wolven-review grounds findings and readiness in the head it reviewed', async () => {
  const { body } = await readSkill('wolven-review');

  assert.match(body, /PR body, latest head, complete diff, and every applicable cited requirement/);
  assert.match(body, /changed line and the violated requirement or observable behavior/);
  assert.match(body, /finding is already covered in an open thread/);
  assert.match(body, /\*\*Blocking\*\* or \*\*Nit\*\*/);
  assert.match(body, /any axis you could not check, including ADR claims/);
  assert.match(body, /PR URL, head, blocking findings, non-blockers, check status/);
  assert.match(body, /read the current head, required checks and threads again/);
});

test('wolven-review uses the applicable permission for each host write', async () => {
  const { body } = await readSkill('wolven-review');

  assert.match(body, /A chat review needs no host write/);
  assert.match(body, /Post only when authorized and only to the correct PR/);
  assert.match(body, /Push only with separate Human confirmation/);
});
