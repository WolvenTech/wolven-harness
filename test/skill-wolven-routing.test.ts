import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('the inline router covers all Cynefin domains and separates commit and push authority', async () => {
  const [project, template] = await Promise.all(
    ['.agents', 'templates/.agents'].map((tree) =>
      readFile(new URL(`../${tree}/rules/wolven-router.md`, import.meta.url), 'utf8'),
    ),
  );
  assert.equal(project, template);
  assert.match(template, /Search QMD first.*`docs\/adrs\/` directly.*`pragmatic-guard`/);
  assert.match(template, /\*\*Clear\*\* \(.+\): do the work and verify it/);
  assert.match(
    template,
    /\*\*Complicated\*\* \(.+\): use `tlc-spec-lean` for low error cost and `tlc-spec-driven` for high error cost/,
  );
  assert.match(template, /\*\*Complex\*\* \(.+\):.*`wolven-wizard`/);
  assert.match(template, /\*\*Chaotic\*\* \(.+\): stabilize first, then reassess/);
  assert.match(template, /\*\*Confused\*\* \(.+\):.*`wolven-grilling`/);
  assert.match(template, /`wolven-adr` for durable choices and `\.specs\/STATE\.md` for work progress/);
  assert.match(
    template,
    /Só faz.*bypasses workflow selection[\s\S]*local per-slice commits.*`git push` requires separate Human confirmation/,
  );
});

test('wolven-swarm bounds Lean delegation and evaluation', async () => {
  await assertSkillBasics('wolven-swarm');
  const { body } = await readSkill('wolven-swarm');
  assert.match(body, /Never combine\s+`wolven-swarm` with `tlc-spec-driven`/);
  assert.match(body, /disjoint files/);
  assert.match(body, /immediately in parallel, up to 10 agents/);
  assert.match(body, /Ask the Human before starting more than 10/);
  assert.match(body, /1 fresh evaluator/);
  assert.match(body, /Make 1 fix pass/);
});

test('wolven-loop reaches review through the authorized PR workflow', async () => {
  await assertSkillBasics('wolven-loop');
  const { body } = await readSkill('wolven-loop');
  assert.match(body, /`wolven-pr`[\s\S]+`wolven-review`/);
  assert.match(body, /TRIED \/ NEED/);
  assert.match(body, /Never merge/);
  assert.doesNotMatch(body, /code-ci/);
});
