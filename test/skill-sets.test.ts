import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CORE_SKILLS, SET_SKILLS, skillFolders } from '../src/setup/skill-sets.js';
import { readSkill } from './helpers/skill-contract.js';

const skillsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'templates', '.agents', 'skills');

test('skill-sets: core and the optional sets partition the template skill folders exactly', async () => {
  const onDisk = (await readdir(skillsDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  const listed = [...CORE_SKILLS, ...Object.values(SET_SKILLS).flat()];

  assert.deepEqual([...listed].sort(), onDisk, 'every skill folder is in exactly one set and every set entry exists');
  assert.equal(new Set(listed).size, listed.length, 'no skill is in two sets');
});

test('skill-sets: core contains the consolidated and vendor skills, and the loop stays optional', () => {
  assert.deepEqual([...skillFolders([])].sort(), [
    'handoff',
    'pragmatic-guard',
    'prototype',
    'qmd',
    'the-fool',
    'the-jury',
    'wolven-adr',
    'wolven-grilling',
    'wolven-guide',
    'wolven-pr',
    'wolven-review',
    'wolven-swarm',
    'wolven-wizard',
  ]);
  assert.deepEqual(
    skillFolders(['ship']).filter((skill) => !CORE_SKILLS.includes(skill)),
    ['wolven-loop'],
  );
  assert.deepEqual(
    skillFolders(['discovery']).filter((skill) => !CORE_SKILLS.includes(skill)),
    ['create-prd', 'journey-map', 'research'],
  );
});

test('skill-sets: core can commit without an optional skill, and setup owns external TLC delivery', async () => {
  const core = skillFolders([]);
  assert.ok(core.includes('wolven-pr'));
  assert.ok(!core.includes('wolven-loop'));
  assert.match((await readSkill('wolven-pr')).body, /## Commit locally/);
  assert.match((await readSkill('wolven-guide')).body, /If either TLC skill is unavailable[\s\S]*retry setup online/);

  const all = skillFolders(['ship', 'discovery']);
  for (const name of ['code-commit', 'code-execute', 'code-spec', 'tlc-spec-lean', 'tlc-spec-driven']) {
    assert.ok(!all.includes(name), `${name} is not a bundled skill`);
  }
});
