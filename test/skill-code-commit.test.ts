import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSkill } from './helpers/skill-contract.js';

test('wolven-pr commits checked slices without publishing them', async () => {
  const { body } = await readSkill('wolven-pr');
  const commit = body.split('## Open or amend a PR')[0];

  assert.match(commit, /explicit commit request or for completed slices of an approved plan/);
  assert.match(commit, /Commit one coherent change per slice after its named checks pass/);
  assert.match(commit, /slice completion mark with its own change/);
  assert.match(commit, /Conventional Commits `?\(`type\(scope\): summary`\)/);
  assert.match(commit, /Keep unrelated staged work out of the commit and check for secrets/);
  assert.match(commit, /Stage paths or hunks explicitly/);
  assert.match(commit, /When a commit fails, restore only the staging or plan state this attempt changed/);
  assert.doesNotMatch(commit, /`git push`/);
});
