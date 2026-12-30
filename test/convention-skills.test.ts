import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatten } from './helpers/prose.js';
import { readSkill } from './helpers/skill-contract.js';

const name = 'wolven-pr';

test(`convention-skills: ${name} reads the recorded commitConvention for codeRepo work`, async () => {
  const flat = flatten((await readSkill(name)).body);

  assert.match(flat, /commitConvention/);
  assert.match(flat, /`codeRepo` work/);
});

test(`convention-skills: ${name} keeps Conventional Commits in the harness home`, async () => {
  const flat = flatten((await readSkill(name)).body);

  assert.match(flat, /harness home[\s\S]{0,200}?Conventional Commits/i);
});

test(`convention-skills: ${name} names both recorded shapes`, async () => {
  const flat = flatten((await readSkill(name)).body);

  assert.match(flat, /conventional/);
  assert.match(flat, /pattern/);
  assert.match(flat, /example/);
});

test(`proof-quiet-install-convention: ${name} applies the root commitConvention to every commit in a quiet install`, async () => {
  const flat = flatten((await readSkill(name)).body);

  assert.match(flat, /quiet install[\s\S]{0,300}?no `codeRepo`/);
  assert.match(flat, /root `\.wolven-harness\.json`/);
  assert.match(flat, /every commit[\s\S]{0,80}?harness paths included/);
});

test(`proof-quiet-install-no-home-staging: ${name} stages a home path only when named, never add -A or add .`, async () => {
  const flat = flatten((await readSkill(name)).body);

  assert.match(flat, /Stage a path under `\.wolven-harness\/` only when you name it/);
  assert.match(flat, /never stage with `git add -A` or `git add \.`/);
});
