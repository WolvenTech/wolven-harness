import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CORE_SKILLS, SET_SKILLS } from '../src/setup/skill-sets.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('wolven-loop is an explicit, optional ship skill', async () => {
  await assertSkillBasics('wolven-loop');
  const skill = await readSkill('wolven-loop');
  const repoCopy = await readFile(new URL('../.agents/skills/wolven-loop/SKILL.md', import.meta.url), 'utf8');

  assert.equal(skill.frontmatter['disable-model-invocation'], true);
  assert.match(skill.body, /Start only on explicit request/);
  assert.equal(CORE_SKILLS.includes('wolven-loop'), false);
  assert.ok(SET_SKILLS.ship.includes('wolven-loop'));
  assert.equal(await skill.read('SKILL.md'), repoCopy);
});

test('wolven-loop routes to publication and review and stops at an evidenced outcome', async () => {
  const { body } = await readSkill('wolven-loop');

  const router = body.indexOf('0.6 router');
  const pr = body.indexOf('Invoke `wolven-pr`');
  const review = body.indexOf('Invoke `wolven-review`');
  assert.ok(router >= 0 && router < pr && pr < review);
  assert.match(body, /separate Human confirmation for `git push`/);
  assert.match(body, /Inspect the new current head before claiming readiness/);
  assert.match(body, /TRIED \/ NEED/);
  assert.match(body, /Never merge or enable auto-merge/);
  assert.doesNotMatch(body, /code-ci/);
});
