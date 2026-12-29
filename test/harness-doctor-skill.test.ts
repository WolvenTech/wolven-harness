import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { CORE_SKILLS } from '../src/setup/skill-sets.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

async function diagnosis(): Promise<string> {
  const { body } = await readSkill('wolven-guide');
  const section = body.split('**Diagnose.**')[1]?.split('**Remove or clean up.**')[0];
  assert.ok(section, 'wolven-guide documents diagnosis before removal');
  return section;
}

test('skill-wolven-guide: passes the shared skill contract checks', async () => {
  await assertSkillBasics('wolven-guide');
});

test('skill-wolven-guide: is a core skill and AGENTS.md lists its current description', async () => {
  const { frontmatter } = await readSkill('wolven-guide');

  assert.ok(CORE_SKILLS.includes('wolven-guide'));
  const agents = await readFile(new URL('../AGENTS.md', import.meta.url), 'utf8');
  assert.ok(agents.includes(`| wolven-guide | ${frontmatter.description} |`));
});

test('proof-install-experience-doctor-skill: runs doctor, shows the repair, gets one approval, and verifies again', async () => {
  const section = await diagnosis();

  assert.match(section, /Run `wolven-harness doctor`/);
  assert.match(section, /compare each reported path with the checkout and installed template/);
  assert.match(section, /show the exact repair before applying it/);
  assert.match(section, /one explicit Human yes per repair/);
  assert.match(section, /Rerun the check after repairs/);
});

test('proof-install-experience-doctor-skill: declined findings remain unresolved and appear in the report', async () => {
  assert.match(await diagnosis(), /Leave declined findings unresolved and report them/);
});

test('proof-install-experience-doctor-refresh: chooses a repair by ownership and preserves local edits', async () => {
  const section = await diagnosis();

  assert.match(section, /Refresh a stale owned file from its matching template/);
  assert.match(section, /recreate a missing owned file only if the path is still absent/);
  assert.match(section, /show the diff for an edited file without overwriting project changes/);
});

test('proof-quiet-install-doctor-refresh-pathmap: diagnoses a target installation from its actual paths', async () => {
  const { body } = await readSkill('wolven-guide');

  assert.match(body, /Identify the repository root, active runtimes, and harness version before proposing a change/);
  assert.match(body, /Run `wolven-harness setup` from the target repository/);
  assert.match(await diagnosis(), /each reported path with the checkout and installed template/);
});

test('proof-install-experience-rules-refresh: shared-file repairs are confined to approved owned markers', async () => {
  assert.match(
    await diagnosis(),
    /Apply approved shared-file repairs only inside a harness-owned marked rule or `AGENTS\.md` block/,
  );
});

test('proof-install-experience-doctor-migrate: setup previews the marked entry block and preserves the rest', async () => {
  const { body } = await readSkill('wolven-guide');
  const setup = body.split('**Set up or update.**')[1]?.split('**Diagnose.**')[0];
  assert.ok(setup);

  assert.match(setup, /single setup summary, including the marked `AGENTS\.md` block/);
  assert.match(setup, /Preserve all text outside the markers/);
  assert.match(setup, /Run `wolven-harness doctor` afterward/);
});
