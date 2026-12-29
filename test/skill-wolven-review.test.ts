import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { parse as parseYaml } from 'yaml';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('skill-wolven-review: passes the shared skill contract checks', async () => {
  await assertSkillBasics('wolven-review', { requireHarnessValidate: true });
});

test('skill-wolven-review: ships display_name and short_description', async () => {
  const skill = await readSkill('wolven-review');

  assert.ok(skill.files.includes('agents/openai.yaml'), 'expected agents/openai.yaml');

  const raw = await skill.read('agents/openai.yaml');
  const parsed = parseYaml(raw) as {
    interface?: { display_name?: string; short_description?: string };
    policy?: { allow_implicit_invocation?: boolean };
  };

  assert.ok(typeof parsed.interface?.display_name === 'string' && parsed.interface.display_name.length > 0);
  assert.ok(typeof parsed.interface?.short_description === 'string' && parsed.interface.short_description.length > 0);
});

test('skill-wolven-review: grounds findings in the PR body, its cited refs, and the diff', async () => {
  const skill = await readSkill('wolven-review');

  assert.match(skill.body, /## Grounding/);
  assert.match(skill.body, /cited/i);
  assert.match(skill.body, /docs\/specs\/<slug>\/<slug>-spec\.md/);
  assert.match(skill.body, /docs\/specs\/<slug>\/<slug>-plan\.md/);
  assert.match(skill.body, /docs\/prds\/<slug>\/<slug>-prd\.md/);
  assert.match(skill.body, /adr-NNN-<slug>/);
});

test('skill-wolven-review: drops an uncited finding', async () => {
  const skill = await readSkill('wolven-review');
  const criteria = await skill.read('references/review-criteria.md');

  assert.match(skill.body, /not posted/i);
  assert.match(criteria, /## Citation rule/);
});

test('skill-wolven-review: labels every finding blocking or nit', async () => {
  const skill = await readSkill('wolven-review');
  const criteria = await skill.read('references/review-criteria.md');

  assert.match(skill.body, /\bBlocking\b/);
  assert.match(skill.body, /\bNit\b/);
  assert.match(criteria, /## Severity/);
  assert.match(criteria, /\bBlocking\b/);
  assert.match(criteria, /\bNit\b/);
});

test('proof-review-chat-summary', async () => {
  for (const prefix of ['../', '../templates/']) {
    const file = new URL(`${prefix}.agents/skills/wolven-review/SKILL.md`, import.meta.url);
    const body = await readFile(file, 'utf8');
    const closeout = body.split('## Chat closeout\n')[1]?.split('## Never merges')[0] ?? '';
    const flat = closeout.replace(/\s+/g, ' ');

    assert.match(
      flat,
      /After the review reaches a verdict.*clickable link to the actual PR.*verdict from the Verdict table/,
      file.pathname,
    );
    assert.match(flat, /\*\*Blocking findings\*\* and \*\*Non-blockers\*\* separately/, file.pathname);
    assert.match(flat, /\*\*Bloqueios\*\* and \*\*Ajustes menores\*\*/, file.pathname);
    assert.match(flat, /\*\*Nit\*\* on the PR.*Link to the posted findings.*review record/, file.pathname);
    assert.match(flat, /next action from the review-fix handoff or the verdict/, file.pathname);
    assert.match(body.split('## Chat closeout\n')[0], /Post each finding.*post a review comment/, file.pathname);
  }
});

test('proof-review-chat-gaps', async () => {
  for (const prefix of ['../', '../templates/']) {
    const file = new URL(`${prefix}.agents/skills/wolven-review/SKILL.md`, import.meta.url);
    const body = await readFile(file, 'utf8');
    const closeout = body.split('## Chat closeout\n')[1]?.split('## Never merges')[0] ?? '';
    const flat = closeout.replace(/\s+/g, ' ');

    assert.match(flat, /Mark each empty category explicitly as \*\*None\*\*/, file.pathname);
    assert.match(
      flat,
      /unchecked review axis that affects the handoff, including ADR claims when `harness:validate` could not run/,
      file.pathname,
    );
  }
});

test('skill-wolven-review: never merges', async () => {
  const skill = await readSkill('wolven-review');
  const criteria = await skill.read('references/review-criteria.md');

  assert.match(skill.body, /## Never merges/);
  assert.doesNotMatch(skill.body, /\bpr merge\b/i);
  assert.match(criteria, /never merges, approves-and-merges, or\s+enables auto-merge/i);
});

test('skill-wolven-review: does not fix code or follow through on threads itself', async () => {
  const skill = await readSkill('wolven-review');

  assert.match(skill.body, /Changes and thread follow-through require separate authorization/);
  assert.match(skill.body, /does not\s*:?\s*.*implement fixes/is);
  assert.match(skill.body, /reply to or resolve a thread/i);
});

test('skill-wolven-review: routes review findings to the Human or an authorized loop', async () => {
  const skill = await readSkill('wolven-review');

  assert.match(skill.body, /to the Human or the authorized `wolven-loop`/);
});

test('skill-wolven-review: links host operations and names the operations in plain words', async () => {
  const skill = await readSkill('wolven-review');

  assert.match(skill.body, /\[host operations\]\(\.\.\/wolven-pr\/references\/host-operations\.md\)/);
  assert.match(skill.body, /read PR and diff/i);
  assert.match(skill.body, /list unresolved threads/i);
  assert.match(skill.body, /post a review comment/i);
});

test('proof-cloud-session-skills-wolven-pr-installed', async () => {
  const skill = await readSkill('wolven-review');
  const flat = skill.body.replace(/\s+/g, ' ');

  assert.match(
    flat,
    /A host action follows `wolven-pr\/references\/host-operations\.md` when `wolven-pr\/SKILL\.md` is at `\.agents\/skills\/wolven-pr\/SKILL\.md` or `\.claude\/skills\/wolven-pr\/SKILL\.md`/,
  );
  assert.match(
    flat,
    /When that file is on neither path, stop before the host action, name `wolven-pr`, and do not copy the host procedure/,
  );
  assert.match(flat, /That check does not consult the session skill list/);
});

test('proof-cloud-session-skills-consults-stay', async () => {
  const skill = await readSkill('wolven-review');
  const flat = skill.body.replace(/\s+/g, ' ');
  const consultAt = flat.indexOf('**Consult:**');
  const hostAt = flat.indexOf('**Host steps:**');
  const handoffAt = flat.indexOf('**Review-fix handoff**');
  const verdictAt = flat.indexOf('End with one verdict');

  assert.ok(consultAt >= 0 && hostAt > consultAt, 'expected the consult before host steps');
  const consult = flat.slice(consultAt, hostAt);
  assert.match(consult, /when the session skill list includes `pragmatic-guard`/);
  assert.match(consult, /A folder on disk or a remembered name is not loaded/);
  assert.match(consult, /Reading `pragmatic-guard was not consulted`/);
  assert.doesNotMatch(consult, /posted review include/);
  assert.doesNotMatch(consult, /That check does not consult the session skill list/);
  assert.doesNotMatch(skill.body, /skip sentence/i);

  assert.ok(handoffAt >= 0 && verdictAt > handoffAt, 'expected the handoff before the verdict');
  const handoff = flat.slice(handoffAt, verdictAt);
  assert.match(handoff, /Route new decisions and scope changes through the active Wolven workflow before editing/);
});
