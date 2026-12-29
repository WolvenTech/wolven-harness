import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('skill-wolven-swarm: requires an approved Lean plan and a runtime with subagent tools', async () => {
  const { body } = await readSkill('wolven-swarm');

  await assertSkillBasics('wolven-swarm');
  assert.match(body, /approved Lean plan with independent work/);
  assert.match(body, /Confirm the runtime exposes subagent tools/);
  assert.match(body, /Never combine with `tlc-spec-driven`/);
});

test('skill-wolven-swarm: starts up to ten builders with disjoint paths and keeps shared work sequential', async () => {
  const { body } = await readSkill('wolven-swarm');

  assert.match(body, /exact owned paths, dependencies, acceptance criteria and verification commands/);
  assert.match(body, /Split shared files into a separate sequential step/);
  assert.match(body, /Start eligible builders immediately up to 10 parallel agents/);
  assert.match(body, /Ask the Human before exceeding 10/);
});

test('skill-wolven-swarm: audits the integrated diff once and stops after one verified fix pass', async () => {
  const { body } = await readSkill('wolven-swarm');

  assert.match(body, /builder must report edits, commands, outcomes and blockers/);
  assert.match(body, /run the plan's gates against the combined diff/);
  assert.match(body, /one fresh evaluator[\s\S]*without editing the diff/);
  assert.match(body, /one fix pass[\s\S]*rerun the affected gates[\s\S]*Stop after this pass/);
  assert.match(body, /local per-slice commits, with separate Human confirmation required to push/);
});

test('skill-wolven-swarm: the shipped and project skills match', async () => {
  const copies = await Promise.all(
    ['templates/.agents/skills', '.agents/skills'].map((dir) =>
      readFile(path.join(root, dir, 'wolven-swarm', 'SKILL.md')),
    ),
  );

  assert.deepEqual(copies[0], copies[1]);
});
