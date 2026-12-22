import { test } from 'node:test';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';
import { assertWritingSkill } from './helpers/writing-skill.js';

test('skill-pragmatic-guard: passes the shared skill contract checks', async () => {
  await assertSkillBasics('pragmatic-guard');
});

test('proof-daf-agent-routing / proof-daf-absent-skill: pragmatic-guard names docs-for-agents and its fallback', async () => {
  const { body } = await readSkill('pragmatic-guard');

  assertWritingSkill('pragmatic-guard/SKILL.md', body, 'docs-for-agents');
});
