import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { classifyFrontmatter } from '../src/frontmatter.js';
import { stripFrontmatter, wrapRule } from '../src/setup/runtimes.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED_QMD_DESCRIPTION =
  "Searches this repo's decisions and docs (ADRs, PRDs, specs, notes, deferrals) with QMD, using structured qmd query, ADRs first. Use before answering any question the repo might already answer, before drafting or changing a PRD, spec, ADR, plan or map, and before using the web.";

const EXPECTED_SKILL_LOAD_DIRECTIVE =
  'Load the `qmd` skill before your first search in a session; it holds the query syntax and the anti-patterns.';

test('skill-qmd: passes the shared skill contract checks', async () => {
  await assertSkillBasics('qmd');
});

test('skill-pragmatic-guard: passes the shared skill contract checks', async () => {
  await assertSkillBasics('pragmatic-guard');
});

test('proof-qmd-skill-trigger-description: qmd skill carries the exact proactive description with no pipe', async () => {
  await assertSkillBasics('qmd');
  const skill = await readSkill('qmd');

  assert.equal(skill.frontmatter.description, EXPECTED_QMD_DESCRIPTION);
  assert.equal((skill.frontmatter.description as string).includes('|'), false);
});

test('proof-qmd-skill-trigger-skill-parity: live qmd skill and AGENTS.md catalog match template', async () => {
  const [template, live, agents] = await Promise.all([
    readFile(path.join(repoRoot, 'templates/.agents/skills/qmd/SKILL.md'), 'utf8'),
    readFile(path.join(repoRoot, '.agents/skills/qmd/SKILL.md'), 'utf8'),
    readFile(path.join(repoRoot, 'AGENTS.md'), 'utf8'),
  ]);

  assert.equal(live, template, '.agents/skills/qmd/SKILL.md must byte-match template');

  const skillsSection = agents.split('### Skills')[1]?.split('\n### ')[0];
  assert.ok(skillsSection, 'AGENTS.md must contain a ### Skills section');

  const qmdRow = skillsSection.match(/^\|\s*qmd\s*\|\s*(.+?)\s*\|$/m);
  assert.ok(qmdRow, 'AGENTS.md ### Skills table must contain a qmd row');
  assert.equal(qmdRow[1], EXPECTED_QMD_DESCRIPTION);
});

test('proof-qmd-skill-trigger-rule-guidance: qmd-first directs first-search skill load and shows one worked query', async () => {
  const rule = await readFile(path.join(repoRoot, 'templates/.agents/rules/qmd-first.md'), 'utf8');

  assert.ok(
    rule.includes(EXPECTED_SKILL_LOAD_DIRECTIVE),
    'qmd-first.md must carry the first-search skill-load directive',
  );
  assert.equal(rule.includes('Skill: `qmd`.'), false, 'qmd-first.md must drop bare Skill: `qmd`.');

  const thenSection = rule.split('\n## Then\n')[1];
  assert.ok(thenSection, 'qmd-first.md must contain a ## Then section');

  const item1 = thenSection.split(/\n2\.\s/)[0];
  assert.ok(item1, '## Then must contain item 1 before item 2');

  const blocks = [...item1.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].map((match) => match[1]);
  assert.equal(blocks.length, 1, '## Then item 1 must include exactly one worked fenced example');

  const example = blocks[0];
  assert.match(example, /\bqmd query\b/);
  assert.ok(example.includes('intent:'), 'worked example must include intent:');
  assert.ok(example.includes('lex:'), 'worked example must include lex:');
  assert.ok(example.includes('vec:'), 'worked example must include vec:');
  assert.ok(example.includes('hyde:'), 'worked example must include hyde:');
  assert.doesNotMatch(example, /(^|[\s`'"(])docs\//m, 'worked example must not introduce a bare docs/ path');
});

test('proof-qmd-skill-trigger-rule-parity: live and Cursor qmd-first rule copies stay synced with template', async () => {
  const [template, live, cursor] = await Promise.all([
    readFile(path.join(repoRoot, 'templates/.agents/rules/qmd-first.md'), 'utf8'),
    readFile(path.join(repoRoot, '.agents/rules/qmd-first.md'), 'utf8'),
    readFile(path.join(repoRoot, '.cursor/rules/wolven-qmd-first.mdc'), 'utf8'),
  ]);

  assert.equal(live, template, '.agents/rules/qmd-first.md must byte-match template');

  const frontmatter = classifyFrontmatter(cursor);
  assert.equal(frontmatter.kind, 'ok', '.cursor/rules/wolven-qmd-first.mdc must have valid YAML frontmatter');
  assert.equal(frontmatter.value.alwaysApply, true);

  assert.equal(
    stripFrontmatter(cursor),
    stripFrontmatter(template),
    '.cursor/rules/wolven-qmd-first.mdc body must match templates/.agents/rules/qmd-first.md',
  );
  assert.equal(
    cursor,
    wrapRule({ base: 'qmd-first', body: stripFrontmatter(template) }, 'alwaysApply: true'),
    '.cursor/rules/wolven-qmd-first.mdc must match wrapRule output',
  );
});
