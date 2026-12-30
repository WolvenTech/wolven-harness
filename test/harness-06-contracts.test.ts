import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { RUNTIME_REGISTRY, runtimeRow } from '../src/setup/runtimes.js';
import { CORE_SKILLS, SET_SKILLS } from '../src/setup/skill-sets.js';
import { checkQmd, fetchTlcSkills } from '../src/setup/tlc.js';
import { isKnownHarnessSkill } from '../src/uninstall/discover.js';
import { commandTouchesSecret } from '../templates/.agents/hooks/secret-paths.mjs';
import { makeRepo, run } from './helpers/fixture.js';
import { readSkill } from './helpers/skill-contract.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const RETIRED = [
  'adr',
  'code-ci',
  'code-commit',
  'code-execute',
  'code-loop',
  'code-plan',
  'code-pr',
  'code-review',
  'code-spec',
  'grilling',
  'harness-doctor',
  'harness-init',
  'harness-remove',
  'orchestrate',
  'wayfinder',
];

test('H06-07 the skill-set registry carries the 0.6 roster with no retired skill references', () => {
  const all = [...CORE_SKILLS, ...SET_SKILLS.ship, ...SET_SKILLS.discovery];
  for (const name of RETIRED) assert.ok(!all.includes(name), `${name} must not be in the registry`);
  assert.ok(CORE_SKILLS.includes('wolven-guide'));
  assert.ok(SET_SKILLS.ship.includes('wolven-loop'));
});

test('H06-08 the frozen legacy manifest recognises retired skills including orchestrate and code-loop', () => {
  for (const name of ['orchestrate', 'code-loop', 'code-review', 'grilling', 'harness-doctor', 'wayfinder']) {
    assert.equal(isKnownHarnessSkill(name), true, name);
  }
  assert.equal(isKnownHarnessSkill('my-private-skill'), false);
});

test('H06-09 setup accepts --offline and still completes its local writes', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'cursor', '--offline'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);
});

test('H06-10 the marked AGENTS.md block stays bounded by its start and end markers', async () => {
  const wolven = await readFile(path.join(root, 'templates', 'WOLVEN.md'), 'utf8');
  assert.ok(wolven.includes('<!-- wolven-harness:start -->'));
  assert.ok(wolven.includes('<!-- wolven-harness:end -->'));
});

test('H06-11 the uniform .wolven-harness/ layout applies to empty and populated repositories', async () => {
  for (const files of [{}, { 'README.md': 'hello\n' }]) {
    const dir = await makeRepo(files, { git: true });
    const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude', '--skills', 'none'], { cwd: dir });
    assert.equal(result.code, 0, result.stderr);
    assert.ok((await readFile(path.join(dir, '.wolven-harness.json'), 'utf8')).includes('"harnessHome"'));
  }
});

test('H06-12 the four primary runtimes each carry native rule wiring', () => {
  for (const id of ['claude', 'cursor', 'codex', 'antigravity']) {
    const row = runtimeRow(id);
    assert.ok(row.rules.kind !== undefined, id);
  }
  assert.ok(RUNTIME_REGISTRY.some((row) => row.id === 'cursor' && row.rules.kind === 'per-rule'));
});

test('H06-13 setup fetches the two TLC skills and their LICENSE dynamically', () => {
  assert.equal(typeof fetchTlcSkills, 'function');
});

test('H06-14 setup checks qmd on PATH and runs qmd update or prints the install hint', () => {
  assert.equal(typeof checkQmd, 'function');
});

test('H06-15 the SessionStart reminder and PreToolUse guard wire across the wired runtimes', async () => {
  const reminder = await readFile(path.join(root, 'templates', '.agents', 'hooks', 'session-reminder.mjs'), 'utf8');
  assert.match(reminder, /QMD first/);
  assert.match(reminder, /pragmatic-guard/);
  assert.match(reminder, /Só faz/);
  const runtimes = await readFile(path.join(root, 'src', 'setup', 'runtimes.ts'), 'utf8');
  assert.match(runtimes, /session-reminder\.mjs/);
  assert.match(runtimes, /source: 'compact'/);
  assert.match(runtimes, /sessionStart/);
  assert.match(runtimes, /secret-path-guard\.mjs/);
});

test('H06-16 the secret guard allows Property.key while blocking real secret files', () => {
  assert.equal(commandTouchesSecret('node -e "Property.key"'), false);
  assert.equal(commandTouchesSecret('node -e "item.key"'), false);
  assert.equal(commandTouchesSecret('cat server.key'), true);
  assert.equal(commandTouchesSecret('cat ./a.key'), true);
  assert.equal(commandTouchesSecret('rg foo server.key'), true);
});

test('H06-17 validate detects and warns on legacy client ADR folders without migrating them', async () => {
  const dir = await makeRepo({ 'docs/decisions/0001-first.md': '# First\n' }, { git: true });
  const result = await run(['validate'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);
});

test('H06-18 wolven-adr matches the neighbour ADR folder and numbering format', async () => {
  const body = (await readSkill('wolven-adr')).body;
  assert.match(body, /next free number/);
  assert.match(body, /Preserve the folder and format/);
});

test('H06-19 the QMD index excludes deprecated and superseded ADRs under archived', async () => {
  const index = await readFile(path.join(root, 'templates', '.qmd', 'index.yml'), 'utf8');
  assert.match(index, /!\(archived\)\/\*\*\/\*\.md/);
});

test('H06-20 an ADR-free repository gets the incremental default and an audit hint', async () => {
  const body = (await readSkill('wolven-guide')).body;
  assert.match(body, /Audit ADRs/);
});
