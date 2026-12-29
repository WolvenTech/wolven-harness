import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CORE_SKILLS, SET_SKILLS } from '../src/setup/skill-sets.js';
import { readSkill } from './helpers/skill-contract.js';

const root = new URL('../', import.meta.url);

test('H06-02 uses the 0.6 base roster and makes wolven-loop optional', async () => {
  const expected = [
    'wolven-guide',
    'wolven-grilling',
    'wolven-pr',
    'wolven-review',
    'wolven-adr',
    'wolven-wizard',
    'wolven-swarm',
    'qmd',
    'pragmatic-guard',
    'prototype',
    'the-fool',
    'the-jury',
    'handoff',
  ];
  assert.deepEqual([...CORE_SKILLS].sort(), expected.sort());
  assert.ok(SET_SKILLS.ship.includes('wolven-loop'));
  const retired = [
    'code-spec',
    'code-plan',
    'code-execute',
    'code-commit',
    'code-ci',
    'harness-init',
    'harness-doctor',
    'harness-remove',
    'wayfinder',
    'orchestrate',
  ];
  for (const directory of ['.agents/skills/', 'templates/.agents/skills/']) {
    const onDisk = await readdir(new URL(directory, root));
    for (const name of [...expected, 'wolven-loop']) assert.ok(onDisk.includes(name), name);
    for (const name of retired) assert.ok(!onDisk.includes(name), name);
  }
});

test('H06-03 documents the consolidated guide, commit, ADR and build-ticket flows', async () => {
  const guide = (await readSkill('wolven-guide')).body;
  for (const operation of ['Set up or update', 'Diagnose', 'Remove or clean up', 'Choose skills', 'Audit ADRs']) {
    assert.ok(guide.includes(operation), operation);
  }
  const pr = (await readSkill('wolven-pr')).body;
  assert.match(pr, /Commit locally/);
  assert.match(pr, /Conventional Commits/i);
  const adr = (await readSkill('wolven-adr')).body;
  assert.match(adr, /Human.*tradeoff|tradeoff.*Human/i);
  assert.match(adr, /draft/);
  assert.match(adr, /stable|in-force/);
  const wizard = (await readSkill('wolven-wizard')).body;
  assert.match(wizard, /\x60build\x60: use \x60tlc-spec-lean\x60.*\x60tlc-spec-driven\x60/);
  assert.match(wizard, /continue through ready tickets/);
});

test('H06-04 caps independent Lean builders and uses one evaluator and fix pass', async () => {
  const body = (await readSkill('wolven-swarm')).body;
  assert.match(body, /Lean plan/);
  assert.match(body, /disjoint/);
  assert.match(body, /10/);
  assert.match(body, /ask/i);
  assert.match(body, /one fresh evaluator/i);
  assert.match(body, /one fix pass/i);
  assert.match(body, /Never combine with \x60tlc-spec-driven\x60/);
});

test('H06-05 routes optional loop through Wolven PR and review without auto-merge', async () => {
  const body = (await readSkill('wolven-loop')).body;
  assert.match(body, /router/i);
  assert.match(body, /wolven-pr/);
  assert.match(body, /wolven-review/);
  assert.match(body, /PR is ready/);
  assert.match(body, /TRIED.*NEED/s);
  assert.match(body, /never.*merge|do not merge/i);
  assert.doesNotMatch(body, /code-ci/);
});

test('H06-06 mirrors the compact Cynefin rule with examples and separate push consent', async () => {
  const read = (directory: string) => readFile(new URL(`${directory}wolven-router.md`, root), 'utf8');
  const body = await read('.agents/rules/');
  assert.equal(await read('templates/.agents/rules/'), body);
  assert.ok([10, 11, 12].includes(body.trimEnd().split('\n').length));
  for (const domain of ['Clear', 'Complicated', 'Complex', 'Chaotic', 'Confused']) {
    assert.match(body, new RegExp(`\\*\\*${domain}\\*\\*[^\\n]+Example:`));
  }
  assert.match(body, /QMD.*docs\/adrs\/[\s\S]+pragmatic-guard/);
  assert.match(body, /wolven-adr/);
  assert.match(body, /Só faz.*bypasses/);
  assert.match(body, /local per-slice commits.*git push.*separate/);
});
