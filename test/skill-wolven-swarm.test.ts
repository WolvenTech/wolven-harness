import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatten } from './helpers/prose.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('proof-harness-06-swarm-v1-contract: only Lean plans enter Swarm, with evals and a bounded builder cohort', async () => {
  await assertSkillBasics('wolven-swarm');
  const { body } = await readSkill('wolven-swarm');
  const contract = flatten(body);
  assert.match(contract, /Lean plan, including one from `tlc-spec-lean`/);
  assert.match(contract, /Never combine it with `tlc-spec-driven`/);
  assert.match(contract, /disjoint file ownership, and record observable evals before starting builders/);
  assert.match(contract, /Start the ready builders immediately when the plan needs at most 10 builder agents/);
  assert.match(contract, /Ask the Human before starting a plan that needs more than 10/);
});

test('proof-harness-06-swarm-v1-contract: one fresh evaluator follows the integrated build and one fix pass closes it', async () => {
  const { body } = await readSkill('wolven-swarm');
  const stages = body
    .split(/^\d\. \*\*/m)
    .slice(1)
    .map(flatten);
  assert.equal(stages.length, 3);
  assert.match(stages[0], /^Build\.\*\* .*Each builder edits only its assigned files/);
  assert.match(stages[1], /^Evaluate\.\*\* After all builders finish, give one fresh evaluator/);
  assert.match(stages[1], /evaluator owns no files and checks each eval against the integrated work/);
  assert.match(stages[2], /^Fix\.\*\* Make one fix pass/);
  assert.match(stages[2], /Rerun the failed evals and integration checks/);
  assert.match(stages[2], /Remaining failures go back to the Human/);
});
