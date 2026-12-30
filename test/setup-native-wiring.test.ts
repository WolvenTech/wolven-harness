import assert from 'node:assert/strict';
import { lstat, readFile, readlink } from 'node:fs/promises';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { test } from 'node:test';
import { wireRuntimeLayers } from '../src/setup/runtimes.js';
import type { Context, Io, Options } from '../src/setup/types.js';
import { makeRepo, run } from './helpers/fixture.js';

function makeCtx(root: string): Context {
  const io: Io = {
    cwd: root,
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    stderr: new PassThrough(),
    isTTY: false,
  };
  return { root, templatesDir: path.resolve('templates'), io };
}

function opts(runtimes: Options['runtimes']): Options {
  return { gitHost: 'gh', runtimes, skillSets: [], keptSets: [], mode: 'root', offline: true };
}

async function assertAbsent(root: string, entries: string[]): Promise<void> {
  for (const rel of entries) {
    await assert.rejects(lstat(path.join(root, rel)), `${rel} must not exist`);
  }
}

async function readCli(dir: string, runtimes: string): Promise<string> {
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', runtimes, '--offline'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);
  return result.stdout;
}

test('native-wiring: claude gets an inline router rule plus CLAUDE.local.md', async () => {
  const dir = await makeRepo({}, { git: true });

  await readCli(dir, 'claude');

  const router = await readFile(path.join(dir, '.claude/rules/wolven-router.md'), 'utf8');
  assert.match(router, /^# Wolven Router/);
  assert.doesNotMatch(router, /^---/, 'no frontmatter for the Claude rules file');
  assert.equal(await readFile(path.join(dir, 'CLAUDE.local.md'), 'utf8'), '@AGENTS.md\n');
});

test('native-wiring: cursor gets one always-applied inline router .mdc', async () => {
  const dir = await makeRepo({}, { git: true });

  await readCli(dir, 'cursor');

  const raw = await readFile(path.join(dir, '.cursor/rules/wolven-router.mdc'), 'utf8');
  assert.ok(raw.startsWith('---\nalwaysApply: true\n---\n\n# Wolven Router'));
  assert.doesNotMatch(raw, /@file/, 'cursor rules must inline the body, never @file');
});

test('native-wiring: antigravity gets trigger always_on rule plus skills.json entries', async () => {
  const dir = await makeRepo({}, { git: true });

  await readCli(dir, 'antigravity');

  const raw = await readFile(path.join(dir, '.agents/rules/wolven-router.md'), 'utf8');
  assert.ok(raw.startsWith('---\ntrigger: always_on\n---\n\n# Wolven Router'));
  const skills = JSON.parse(await readFile(path.join(dir, '.agents/skills.json'), 'utf8')) as {
    entries: { path: string }[];
  };
  assert.deepEqual(skills.entries, [{ path: '.wolven-harness/.agents/skills' }]);
});

test('native-wiring: codex takes the router inline from the marked AGENTS.md block', async () => {
  const dir = await makeRepo({}, { git: true });

  await readCli(dir, 'codex');

  await assertAbsent(dir, ['.codex/rules']);
  const agents = await readFile(path.join(dir, 'AGENTS.md'), 'utf8');
  assert.match(agents, /<!-- wolven-harness:start -->/);
  assert.match(agents, /# Wolven harness — entry router/);
});

test('proof-rules-mode-fix: an inline runtime does not suppress claude native rules', async () => {
  const dir = await makeRepo({}, { git: true });

  const result = await wireRuntimeLayers(opts(['claude', 'codex']), makeCtx(dir), '.wolven-harness');

  assert.ok(result.created.includes('.claude/rules/wolven-router.md'));
  assert.ok(result.created.includes('CLAUDE.local.md'));
  assert.ok(result.created.includes('.codex/hooks.json'));
});

test('proof-secondary-fallback: secondary runtimes get no per-runtime router files', async () => {
  for (const runtime of ['opencode', 'amp', 'copilot', 'gemini', 'kiro']) {
    const dir = await makeRepo({}, { git: true });
    const result = await wireRuntimeLayers(opts([runtime]), makeCtx(dir), '.wolven-harness');
    assert.deepEqual(result.created, [], runtime);
    assert.deepEqual(result.skipped, [], runtime);
  }
});

test('native-wiring: a second run creates no new wiring', async () => {
  const dir = await makeRepo({}, { git: true });
  const args = ['setup', '--git-host', 'gh', '--runtimes', 'claude,cursor', '--offline'];
  const first = await run(args, { cwd: dir });
  assert.equal(first.code, 0, first.stderr);

  const before = await Promise.all(
    [
      '.claude/rules/wolven-router.md',
      'CLAUDE.local.md',
      '.cursor/rules/wolven-router.mdc',
      '.claude/settings.json',
      '.cursor/hooks.json',
    ].map(async (rel) => [rel, await readFile(path.join(dir, rel), 'utf8')] as const),
  );

  const second = await run(args, { cwd: dir });
  assert.equal(second.code, 0, second.stderr);
  assert.deepEqual(
    await Promise.all(
      [
        '.claude/rules/wolven-router.md',
        'CLAUDE.local.md',
        '.cursor/rules/wolven-router.mdc',
        '.claude/settings.json',
        '.cursor/hooks.json',
      ].map(async (rel) => [rel, await readFile(path.join(dir, rel), 'utf8')] as const),
    ),
    before,
  );

  // why: claude links skills but inlines the router, so only the skills path is a symlink.
  assert.equal((await lstat(path.join(dir, '.claude/rules/wolven-router.md'))).isSymbolicLink(), false);
  const skillLink = await readlink(path.join(dir, '.claude/skills/wolven-guide'));
  assert.ok(skillLink.length > 0, '.claude/skills/wolven-guide symlink target is non-empty');
});
