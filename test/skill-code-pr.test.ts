import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('wolven-pr links its body template, closure and host operations', async () => {
  await assertSkillBasics('wolven-pr');
  const { body } = await readSkill('wolven-pr');

  assert.match(body, /references\/pr-body-template\.md/);
  assert.match(body, /references\/pre-merge-closure\.md/);
  assert.match(body, /references\/host-operations\.md/);
});

test('wolven-pr publishes the current diff only with the required authority', async () => {
  const { body } = await readSkill('wolven-pr');

  assert.match(body, /Publish only on an explicit PR request/);
  assert.match(body, /separate Human confirmation for `git push`/);
  assert.match(body, /Find the existing open PR/);
  assert.match(body, /Read its current body, diff and discussion before amending/);
  assert.match(body, /If multiple PRs match, ask/);
  assert.match(body, /revision where they exist/);
  assert.match(body, /record gates that ran on this revision/);
  assert.match(body, /convention, defaulting to Conventional Commits/);
  assert.match(body, /Leave merging, auto-merge, and review actions/);
});

/** Returns the content of the first ```` ```markdown ```` fence in `text`. */
function markdownFence(text: string): string {
  const match = text.match(/```markdown\n([\s\S]*?)```/);
  assert.ok(match, 'expected a ```markdown fenced block');
  return match[1];
}

/** Returns one `## <heading>` section, stopping at the next level-two heading. */
function section(body: string, heading: string): string {
  const marker = `## ${heading}`;
  const start = body.indexOf(marker);
  assert.ok(start >= 0, `expected a "${marker}" section`);
  const rest = body.slice(start + marker.length);
  const next = rest.search(/^## /m);
  return (next === -1 ? rest : rest.slice(0, next)).trim();
}

/** Returns `text`'s non-blank lines. */
function contentLines(text: string): string[] {
  return text.split('\n').filter((line) => line.trim().length > 0);
}

test('proof-templates-trim-pr-shape: the body is exactly Summary, Verification and Before merge', async () => {
  const skill = await readSkill('wolven-pr');
  const template = await skill.read('references/pr-body-template.md');
  const body = markdownFence(template);
  const summary = section(body, 'Summary');

  assert.deepEqual(
    [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1]),
    ['Summary', 'Verification', 'Before merge'],
  );
  assert.match(summary, /^\*\*What:\*\*/m);
  assert.match(summary, /^\*\*Why:\*\*/m);
  assert.match(summary, /^\*\*How:\*\*/m);
  assert.equal([...summary.matchAll(/^\*\*(?:What|Why|How):\*\*/gm)].length, 3);
  assert.doesNotMatch(template, /acceptance criteri/i);

  for (const old of [
    /Summary of Changes/,
    /^## What$/m,
    /^## Why$/m,
    /^## How$/m,
    /Overview/,
    /Changes Made/,
    /\bChecklist\b/,
    /Verification & Testing/,
    /Risk & Reviewer Notes/,
  ]) {
    assert.doesNotMatch(template, old);
  }
});

test('proof-templates-trim-pr-caps: caps, command bullets and conditional lines are stated', async () => {
  const skill = await readSkill('wolven-pr');
  const template = await skill.read('references/pr-body-template.md');
  const body = markdownFence(template);
  const summaryLines = contentLines(section(body, 'Summary'));
  const verification = section(body, 'Verification');
  const verificationLines = contentLines(verification);
  const bullets = verificationLines.filter((line) => line.startsWith('- '));

  assert.match(template, /at most 140 characters/);
  assert.equal(summaryLines.filter((line) => /^\*\*(?:What|Why|How):\*\*/.test(line)).length, 3);
  assert.match(summaryLines[summaryLines.length - 1], /^\*\*Task:\*\*/);
  assert.match(summaryLines[summaryLines.length - 1], /only when one exists/);
  assert.ok(bullets.length >= 1 && bullets.length <= 3, `expected 1-3 Verification bullets, got ${bullets.length}`);
  for (const bullet of bullets) assert.match(bullet, /`[^`]+`/);
  assert.match(verificationLines[verificationLines.length - 1], /^\*\*Risk:\*\*/);
  assert.match(verification, /Medium or High/);
  assert.doesNotMatch(body, /\[(?:TBD|todo|fill[ -]?in)\]/i);
});

test('proof-templates-trim-pr-before-merge: two standing boxes plus the docs-triggered closure box', async () => {
  const skill = await readSkill('wolven-pr');
  const template = await skill.read('references/pr-body-template.md');
  const before = section(markdownFence(template), 'Before merge');

  assert.match(before, /^### Manual test$/m);
  assert.match(before, /- \[ \] <PR-specific scenario/);
  assert.match(before, /- \[ \] CI green/);
  assert.match(before, /- \[ \] Pre-merge closure/);
  for (const folder of ['docs\\/specs', 'docs\\/prds', 'docs\\/adrs']) {
    assert.match(before, new RegExp(folder));
  }
  assert.match(before, /pre-merge-closure\.md/);
  assert.match(template, /checkbox reset/i);

  for (const closed of [
    'Spec and plan moved to `docs/specs/archived/<slug>/`',
    'Initiative PRD folder moved to `docs/prds/archived/<slug>/`',
    'New or amended ADRs promoted to `status: stable`',
    '`harness:validate` passes after the moves',
  ]) {
    assert.ok(!template.includes(closed), `expected the four-box closure block to be gone: ${closed}`);
  }
});
