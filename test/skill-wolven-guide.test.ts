import assert from 'node:assert/strict';
import { test } from 'node:test';
import { flatten } from './helpers/prose.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

test('proof-harness-06-wolven-skill-behaviors: guide routes setup, upgrades, and targeted skill installation through the CLI', async () => {
  await assertSkillBasics('wolven-guide');
  const { body } = await readSkill('wolven-guide');
  const setup = flatten(body.split('## Install or update')[1]?.split('## Choose skills')[0] ?? '');
  assert.match(setup, /`wolven-harness setup`/);
  assert.match(setup, /exact managed AGENTS\.md block and its single confirmation/);
  assert.match(setup, /0\.4 or 0\.5 installation, surface setup's legacy cleanup offer/);
  assert.match(setup, /ownership detection.*preserve modified or unowned files/);
  const choose = flatten(body.split('## Choose skills')[1]?.split('## Diagnose')[0] ?? '');
  assert.match(choose, /catalogue choices/);
  assert.match(choose, /`wolven-harness skills --help` and target the selected skill, runtime, and project scope/);
});

test('proof-harness-06-wolven-skill-behaviors: guide checks repairs, preserves docs in removal, and audits ADRs in place', async () => {
  const { body } = await readSkill('wolven-guide');
  const diagnosis = flatten(body.split('## Diagnose and repair')[1]?.split('## Remove')[0] ?? '');
  assert.match(diagnosis, /`wolven-harness doctor`/);
  assert.match(diagnosis, /Show a diff and obtain approval before replacing an edited shared file/);
  assert.match(diagnosis, /Rerun doctor and `wolven-harness validate`/);
  const removal = flatten(body.split('## Remove')[1]?.split('## Optional ADR audit')[0] ?? '');
  assert.match(removal, /On an explicit removal request, run `wolven-harness uninstall`/);
  assert.match(removal, /Preserve all documentation/);
  assert.match(removal, /obtain approval before each shared-file edit or deletion/);
  assert.match(removal, /Check that authored documentation stayed intact/);
  const audit = flatten(body.split('## Optional ADR audit')[1] ?? '');
  assert.match(audit, /When requested, locate existing ADRs using QMD or direct reads/);
  assert.match(audit, /Keep ADRs in place and follow their local format/);
});
