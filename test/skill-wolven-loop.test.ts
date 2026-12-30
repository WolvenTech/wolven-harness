import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatten } from './helpers/prose.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('proof-harness-06-catalogue-loop: the explicit loop routes work, PR, and review in order', async () => {
  await assertSkillBasics('wolven-loop');
  const skill = await readSkill('wolven-loop');
  assert.equal(skill.frontmatter['disable-model-invocation'], true);
  assert.match(flatten(skill.body), /Start only on an explicit loop request/);
  const [route, pr, review, ready] = skill.body
    .split(/^\d\. /m)
    .slice(1)
    .map(flatten);
  assert.match(route, /active Wolven route.*`tlc-spec-lean` or `tlc-spec-driven`.*`wolven-wizard`/);
  assert.match(pr, /separately authorized the push, use `wolven-pr`/);
  assert.match(review, /Use `wolven-review` against the actual PR head/);
  assert.match(review, /Re-read head, checks, and unresolved threads before every readiness claim/);
  assert.match(ready, /latest head has passing applicable checks and no blocking findings or unresolved blockers/);
});

test('proof-harness-06-catalogue-loop: the loop stops on blockers and leaves merge to the Human', async () => {
  const skill = await readSkill('wolven-loop');
  assert.match(
    flatten(skill.body),
    /review round without progress prevents continuation, stop with \*\*TRIED \/ NEED\*\*/,
  );
  assert.match(flatten(skill.body), /The Human owns the merge\. Never merge or enable auto-merge/);
  for (const file of skill.files) {
    assert.doesNotMatch(await skill.read(file), /code-ci/, file);
  }
});
