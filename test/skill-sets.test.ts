import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CORE_SKILLS, SET_SKILLS, skillFolders } from '../src/setup/skill-sets.js';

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

test('skill-sets: base installs the Wolven and vendor skills, with the loop in the optional ship set', () => {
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
  assert.deepEqual(SET_SKILLS.ship, ['wolven-loop']);
});
