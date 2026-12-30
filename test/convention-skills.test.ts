import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatten } from './helpers/prose.js';
import { readSkill } from './helpers/skill-contract.js';

async function conventionSections(): Promise<{ shared: string; commit: string; pullRequest: string }> {
  const { body } = await readSkill('wolven-pr');
  const [commit, shared, pullRequest] = body.split(/^## /m).slice(1).map(flatten);
  assert.ok(commit?.startsWith('Commit locally'));
  assert.ok(shared?.startsWith('Commit convention'));
  assert.ok(pullRequest?.startsWith('Open or amend a PR'));
  return { shared, commit, pullRequest };
}

for (const operation of ['commit', 'pullRequest'] as const) {
  const outputs = { commit: 'commit subject', pullRequest: 'PR title' };
  test(`convention-skills: ${outputs[operation]} uses the recorded convention for codeRepo work`, async () => {
    const { shared } = await conventionSections();
    assert.match(shared, /repository named by `codeRepo`/);
    assert.match(shared, new RegExp(`read \`commitConvention\`.*${outputs[operation]}`));
  });

  test(`convention-skills: ${outputs[operation]} falls back to Conventional Commits`, async () => {
    const sections = await conventionSections();
    assert.match(sections.shared, /harness home always uses Conventional Commits for a separate linked install/);
    assert.match(sections[operation], /Conventional Commits/);
  });

  test(`convention-skills: ${outputs[operation]} can use the conventional shape or the recorded pattern`, async () => {
    const sections = await conventionSections();
    assert.match(sections.shared, /"style": "conventional"/);
    assert.match(sections.shared, /"style": "pattern", "pattern": "<regex>", "example": "<subject>"/);
    assert.match(sections[operation], /convention/);
  });

  test(`proof-quiet-install-convention: root commitConvention governs the ${outputs[operation]}`, async () => {
    const { shared } = await conventionSections();
    assert.match(shared, /quiet install with `layout: "linked"`/);
    assert.match(shared, /root `\.wolven-harness\.json` has no `codeRepo`/);
    assert.match(shared, operation === 'commit' ? /applies to every commit/ : /and PR title, including harness paths/);
  });

  test(`proof-quiet-install-no-home-staging: ${outputs[operation]} permits only named harness paths`, async () => {
    const sections = await conventionSections();
    assert.match(sections.shared, /Stage a path under `\.wolven-harness\/` only when you name it explicitly/);
    assert.match(sections.shared, /never stage with `git add -A` or `git add \.`/);
    assert.match(
      sections[operation],
      operation === 'commit' ? /Stage paths or hunks explicitly/ : /Commit only authorized changes as described above/,
    );
  });
}

test('proof-quiet-install-convention: absent applicable configuration has a documented default', async () => {
  assert.match(
    (await conventionSections()).shared,
    /Default to Conventional Commits when there is no applicable configuration/,
  );
});
