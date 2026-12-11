import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('skill-orchestrate: skill metadata and invocation are ask-only', async () => {
  const skill = await readSkill('orchestrate');
  assert.equal(skill.frontmatter['disable-model-invocation'], true);
  assert.match(skill.body, /Human's explicit `\/orchestrate` invocation or explicit request/);
  assert.match(skill.body, /If it does not, say in one line that this runtime cannot spawn subagents/);
  assert.ok(skill.files.includes('agents/openai.yaml'));
  const metadata = parseYaml(await skill.read('agents/openai.yaml')) as {
    policy?: { allow_implicit_invocation?: boolean };
  };
  assert.equal(metadata.policy?.allow_implicit_invocation, false);
  await assertSkillBasics('orchestrate');
});

test('skill-orchestrate: shipped model ladder pins all four default edges', async () => {
  const skill = await readSkill('orchestrate');
  const reference = await skill.read('references/model-ladder.md');
  assert.ok(reference.includes('| Runtime | Model | One tier below |'));
  for (const row of [
    '| claude | opus | sonnet |',
    '| codex | sol | gpt-6-luna |',
    '| cursor | grok | composer-2.5 |',
    '| antigravity | gemini-4-neon-medium | gemini-4-hydrogen-medium |',
  ])
    assert.ok(reference.includes(row), `missing ladder row ${row}`);
  for (const alias of [
    'claude-opus-5-5',
    'claude-sonnet-',
    'gpt-6.2-sol-high',
    'grok-4.7-high',
    'cursor-grok-4.6-high',
    'gemini-4-neon-high',
    'gemini-4-hydrogen-medium',
  ])
    assert.ok(reference.includes(alias), `missing family selector ${alias}`);
});

test('skill-orchestrate: selection precedence, evidence rules, routing and exit are documented', async () => {
  const { body } = await readSkill('orchestrate');
  for (const phrase of [
    'A claim without evidence remains pending.',
    'Run independent subagents in parallel only when their allowed write paths are disjoint',
    'A locked `code-execute` plan takes precedence',
    'clear the mode and its named model',
  ])
    assert.ok(body.includes(phrase), `missing behavior: ${phrase}`);
  const reference = await (await readSkill('orchestrate')).read('references/model-ladder.md');
  for (const phrase of [
    'A model named for a unit or one-off spawn takes precedence over the session choice.',
    'Otherwise read `./.agents/orchestrate/ladder.md`. Use the same rule when installing the skill separately.',
    'A session model choice takes precedence over both override and shipped rows and persists until changed or mode exit.',
    'An unmatched override row leaves the shipped default in effect.',
    'If rows duplicate a match at the same specificity, or a row is malformed, report the issue and use the shipped ladder.',
    'Exact parent selector.',
    'Recognized canonical family alias',
    'do not assume those choices accept a Gemini model ID',
    'say in one line that no lower tier is known before falling back.',
    'state that model in the notice.',
    "say that the spawn will inherit the parent's model.",
    'If any selected model is unavailable, including a one-off or session choice, an override result, or a shipped default, stop before dispatch',
    'wait for the Human to name a usable model or permit the available default.',
  ])
    assert.ok(reference.includes(phrase), `missing model resolution behavior: ${phrase}`);
});

test('skill-orchestrate: template and project copies match', async () => {
  for (const rel of ['SKILL.md', 'agents/openai.yaml', 'references/model-ladder.md']) {
    const template = await readFile(path.join(root, 'templates/.agents/skills/orchestrate', rel));
    for (const copy of ['.agents/skills/orchestrate', '.claude/skills/orchestrate']) {
      assert.deepEqual(await readFile(path.join(root, copy, rel)), template, `${copy}/${rel}`);
    }
  }
});
