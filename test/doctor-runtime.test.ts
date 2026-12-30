import assert from 'node:assert/strict';
import { appendFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import type { DoctorContext } from '../src/doctor/index.js';
import { type DoctorFinding, formatFinding } from '../src/doctor/report.js';
import { runRuntimeChecks } from '../src/doctor/runtime-checks.js';
import { readConfig } from '../src/setup/config.js';
import { runtimeRow } from '../src/setup/runtimes.js';
import type { Runtime } from '../src/setup/types.js';
import { makeRepo, run } from './helpers/fixture.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = path.join(ROOT, 'templates');

const MARKER = '<!-- wolven-harness:start -->';

const ALL_RUNTIMES: readonly Runtime[] = [
  'claude',
  'codex',
  'cursor',
  'opencode',
  'amp',
  'copilot',
  'gemini',
  'kiro',
  'antigravity',
];

/** The primary runtimes that get a Layer-1 router rule and its file path. */
const ROUTER_FILES = [
  ['claude', '.claude/rules/wolven-router.md'],
  ['cursor', '.cursor/rules/wolven-router.mdc'],
  ['antigravity', '.agents/rules/wolven-router.md'],
] as const;

/** The doctor context for a fixture, read the way `runDoctor` builds it. */
async function contextFor(dir: string, overrides: Partial<DoctorContext> = {}): Promise<DoctorContext> {
  const config = await readConfig(dir);
  assert.ok(config, 'fixture has a valid config');
  const harnessHome =
    config.layout === 'linked' && config.harnessHome !== undefined ? path.resolve(dir, config.harnessHome) : dir;
  return {
    root: dir,
    harnessHome,
    config,
    env: {},
    templatesDir: TEMPLATES,
    packageVersion: '0.0.0',
    ...overrides,
  };
}

/** A fresh repo with a quiet install `setup` wrote for `runtime`. */
async function install(runtime: Runtime): Promise<string> {
  const dir = await makeRepo({}, { git: true });
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', runtime, '--offline'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);
  return dir;
}

/** Asserts a finding exists for `code`, names `runtime`, and carries a fix when it is an error. */
function assertFinding(findings: readonly DoctorFinding[], code: DoctorFinding['code'], runtime: Runtime): void {
  const row = runtimeRow(runtime);
  const found = findings.find((finding) => finding.code === code);
  assert.ok(found, `${runtime}: expected ${code}, got ${JSON.stringify(findings)}`);
  assert.match(found.message, new RegExp(row.name), `${runtime}: message names the runtime`);
  if (found.level === 'error') assert.ok(found.fix.length > 0, `${runtime}: ${code} has a fix`);
}

test('doctor-runtime: every wired runtime with its full wiring has no findings', async () => {
  for (const runtime of ALL_RUNTIMES) {
    const dir = await install(runtime);

    const findings = await runRuntimeChecks(await contextFor(dir));

    assert.deepEqual(findings, [], `${runtime}: ${JSON.stringify(findings)}`);
  }
});

test('doctor-runtime: all four primary runtimes wired together have no findings', async () => {
  const dir = await makeRepo({}, { git: true });
  const result = await run(
    ['setup', '--git-host', 'gh', '--runtimes', 'claude,cursor,codex,antigravity', '--offline'],
    {
      cwd: dir,
    },
  );
  assert.equal(result.code, 0, result.stderr);

  assert.deepEqual(await runRuntimeChecks(await contextFor(dir)), []);
});

test('doctor-entry: a missing marked AGENTS.md block fires for every runtime', async () => {
  for (const runtime of ALL_RUNTIMES) {
    const dir = await install(runtime);
    await writeFile(path.join(dir, 'AGENTS.md'), '# Agents\n\nno harness block\n', 'utf8');

    assertFinding(await runRuntimeChecks(await contextFor(dir)), 'doctor-entry', runtime);
  }
});

test('doctor-entry: claude requires CLAUDE.local.md to import AGENTS.md', async () => {
  const dir = await install('claude');
  await writeFile(path.join(dir, 'CLAUDE.local.md'), '# hand-written\n\nno import\n', 'utf8');

  assertFinding(await runRuntimeChecks(await contextFor(dir)), 'doctor-entry', 'claude');
});

test('doctor-rules: a missing Layer-1 router rule fires for each primary runtime', async () => {
  for (const [runtime, file] of ROUTER_FILES) {
    const dir = await install(runtime);
    await rm(path.join(dir, file));

    assertFinding(await runRuntimeChecks(await contextFor(dir)), 'doctor-rules', runtime);
  }
});

test('doctor-rules-stale: an edited router rule fires for each primary runtime', async () => {
  for (const [runtime, file] of ROUTER_FILES) {
    const dir = await install(runtime);
    await appendFile(path.join(dir, file), '\nA local edit.\n', 'utf8');

    assertFinding(await runRuntimeChecks(await contextFor(dir)), 'doctor-rules-stale', runtime);
  }
});

test('doctor-skills: a missing wolven-guide bootstrap skill fires for each runtime', async () => {
  for (const runtime of ALL_RUNTIMES) {
    const dir = await install(runtime);
    const guide = path.join(dir, runtimeRow(runtime).quietInstall.skillsPath, 'wolven-guide');
    await rm(guide, { recursive: true, force: true });

    assertFinding(await runRuntimeChecks(await contextFor(dir)), 'doctor-skills', runtime);
  }
});

test('doctor-runtime: a broken source skill in the harness home still fails the reach check', async () => {
  const dir = await install('claude');
  const ctx = await contextFor(dir);
  await rm(path.join(ctx.harnessHome, '.agents/skills/wolven-guide', 'SKILL.md'));

  assertFinding(await runRuntimeChecks(ctx), 'doctor-skills', 'claude');
});

test('doctor-runtime: a missing harness home reports a skills finding, not a throw', async () => {
  const dir = await makeRepo({
    '.wolven-harness.json': `${JSON.stringify(
      { version: 1, gitHost: 'gh', runtimes: ['claude'], layout: 'linked', harnessHome: 'gone' },
      null,
      2,
    )}\n`,
    'AGENTS.md': `${MARKER}\n\n# Agents\n`,
  });

  const findings = await runRuntimeChecks(await contextFor(dir));

  assertFinding(findings, 'doctor-rules', 'claude');
  assertFinding(findings, 'doctor-skills', 'claude');
});

test('doctor-voice: rendered findings keep a next step and drop the obsolete phrases', async () => {
  const banned = /Nothing changed\.|harness home|does not resolve|run "harness-(init|doctor)"|isn't connected yet/;
  const lines: string[] = [];
  const render = (findings: readonly DoctorFinding[]) => {
    for (const finding of findings) {
      lines.push(...formatFinding(finding));
      if (finding.level === 'error') assert.ok(finding.fix.length > 0, finding.message);
    }
  };

  const dir = await makeRepo({
    '.wolven-harness.json': `${JSON.stringify(
      { version: 1, gitHost: 'gh', runtimes: ALL_RUNTIMES, layout: 'linked', harnessHome: '.wolven-harness' },
      null,
      2,
    )}\n`,
  });
  render(await runRuntimeChecks(await contextFor(dir)));

  const broken = await install('claude');
  await writeFile(path.join(broken, 'AGENTS.md'), '# Agents\n', 'utf8');
  await rm(path.join(broken, '.claude/rules/wolven-router.md'));
  await rm(path.join(broken, '.claude/skills/wolven-guide'), { recursive: true, force: true });
  render(await runRuntimeChecks(await contextFor(broken)));

  assert.ok(lines.length > 0);
  for (const line of lines) assert.doesNotMatch(line, banned);
});
