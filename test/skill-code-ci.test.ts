import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { readSkill } from './helpers/skill-contract.js';

test('wolven-review includes authorized conflict, thread and check follow-through', async () => {
  const { body } = await readSkill('wolven-review');

  assert.match(
    body,
    /If asked to get the PR ready, fix in-scope conflicts, then blocking findings, then failing checks/,
  );
  assert.match(body, /fails on the base and report inherited failures/);
  assert.match(body, /Confirm authorization before replying to or resolving threads/);
  assert.match(body, /resolve only after evidence addresses the finding/);
  assert.match(body, /the current head satisfies/);
  assert.match(body, /Never merge or enable auto-merge/);
});

test('standalone code-ci is retired while the shared host table retains thread resolution', async () => {
  const pr = await readSkill('wolven-pr');
  const hostOperations = await pr.read('references/host-operations.md');

  assert.equal(existsSync(path.resolve(pr.dir, '../code-ci')), false);
  assert.match(hostOperations, /resolveReviewThread/);
  assert.match(
    hostOperations,
    /POST \/2\.0\/repositories\/\{workspace\}\/\{repo_slug\}\/pullrequests\/\{pull_request_id\}\/comments\/\{comment_id\}\/resolve/,
  );
});
