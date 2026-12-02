import assert from 'node:assert/strict';
import { mkdir, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { execGit } from '../src/git.js';
import { claudeGuardCommand } from '../src/setup/runtimes.js';
import { makeRepo, run } from './helpers/fixture.js';
import { readSkill } from './helpers/skill-contract.js';

const QUIET_CONFIG = JSON.stringify({
  version: 1,
  gitHost: 'gh',
  runtimes: ['claude'],
  layout: 'linked',
  harnessHome: '.wolven-harness',
});

for (const { layout, folder, script } of [
  { layout: {}, folder: '.agents/hooks', script: 'default-branch.sh' },
  {
    layout: { layout: 'linked', harnessHome: '.wolven-harness' },
    folder: '.wolven-harness/.agents/hooks',
    script: 'worktree-parity.mjs',
  },
]) {
  test(`proof-wtr-rule-untracked: ${folder} warns before its first commit and errors after untracking`, async () => {
    const cwd = await makeRepo(
      {
        '.wolven-harness.json': JSON.stringify({ version: 1, gitHost: 'gh', runtimes: ['claude'], ...layout }),
      },
      { git: true },
    );
    const hookFile = `${folder}/${script}`;
    await mkdir(path.join(cwd, folder), { recursive: true });
    await writeFile(path.join(cwd, hookFile), '');

    const firstInstall = await run(['validate'], { cwd });
    assert.equal(firstInstall.code, 0, firstInstall.stdout + firstInstall.stderr);
    assert.ok(firstInstall.stdout.includes(`warn [worktree-hooks-untracked] ${folder}/:`), firstInstall.stdout);
    assert.match(firstInstall.stdout, /Commit the hook scripts in this folder/);

    await execGit(cwd, ['add', '--', hookFile]);
    await execGit(cwd, ['commit', '-m', 'Track installed hook']);
    const tracked = await run(['validate'], { cwd });
    assert.equal(tracked.code, 0, tracked.stdout + tracked.stderr);
    assert.doesNotMatch(tracked.stdout, /worktree-hooks-untracked/);

    await execGit(cwd, ['rm', '--cached', '--', hookFile]);
    const untracked = await run(['validate'], { cwd });
    assert.equal(untracked.code, 1, untracked.stdout + untracked.stderr);
    assert.ok(untracked.stdout.includes(`error [worktree-hooks-untracked] ${folder}/:`), untracked.stdout);
    assert.match(untracked.stdout, /Commit the hook scripts in this folder/);
  });
}

test('proof-wtr-rule-untracked: a repository with no commits warns', async () => {
  const cwd = await makeRepo({
    '.wolven-harness.json': QUIET_CONFIG,
    '.wolven-harness/.agents/hooks/worktree-parity.mjs': '',
  });
  await execGit(cwd, ['init', '-q']);

  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /warn \[worktree-hooks-untracked\] \.wolven-harness\/\.agents\/hooks\//);
});

test('proof-wtr-rule-untracked: skips installs without Claude Code', async () => {
  const cwd = await makeRepo(
    { '.wolven-harness.json': JSON.stringify({ version: 1, gitHost: 'gh', runtimes: ['codex'] }) },
    { git: true },
  );
  await mkdir(path.join(cwd, '.agents/hooks'), { recursive: true });
  await writeFile(path.join(cwd, '.agents/hooks/guard.mjs'), '');

  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /validate: ok/);
});

test('proof-wtr-rule-include: removes non-ignored entries and names each local entry point to add', async () => {
  const cwd = await makeRepo(
    {
      '.wolven-harness.json': QUIET_CONFIG,
      '.gitignore': 'CLAUDE.local.md\n.claude/\n',
      '.worktreeinclude': '# local files\nREADME.md\n',
      'README.md': '# Tracked\n',
      'CLAUDE.local.md': 'local\n',
      '.claude/rules/example.md': '',
      '.claude/settings.local.json': '{}',
    },
    { git: true },
  );
  await mkdir(path.join(cwd, '.claude/skills'));
  await symlink('../../.wolven-harness/.agents/skills/harness-init', path.join(cwd, '.claude/skills/harness-init'));
  await symlink('../../client-skill', path.join(cwd, '.claude/skills/client'));

  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /\[worktreeinclude-drift\] \.worktreeinclude: Remove README\.md/);
  for (const entry of [
    'CLAUDE.local.md',
    '.claude/rules/',
    '.claude/settings.local.json',
    '.claude/skills/harness-init',
  ]) {
    assert.ok(result.stdout.includes(`[worktreeinclude-drift] .worktreeinclude: Add ${entry}`), result.stdout);
  }
  assert.doesNotMatch(result.stdout, /\.claude\/skills\/client/);
});

test('proof-wtr-rule-include: ignored paths may be absent in CI', async () => {
  const cwd = await makeRepo(
    {
      '.wolven-harness.json': QUIET_CONFIG,
      '.gitignore': 'CLAUDE.local.md\n.claude/\n',
      '.worktreeinclude': 'CLAUDE.local.md\n.claude/rules/\n.claude/rules/*.md\n.claude/settings.local.json\n',
    },
    { git: true },
  );
  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.doesNotMatch(result.stdout, /worktreeinclude-drift/);
});

const LOCAL_SETTINGS = '.claude/settings.local.json';
const QUIET_PARITY = '.wolven-harness/.agents/hooks/worktree-parity.mjs';
const FULL_GUARD = '.agents/hooks/secret-path-guard.mjs';

function settings(event: string, command: string): string {
  return JSON.stringify({ hooks: { [event]: [{ hooks: [{ type: 'command', command }] }] } });
}

async function guardedParity(): Promise<string> {
  const layout = await (await readSkill('harness-init')).read('references/layout.md');
  const example = /```json\n([\s\S]*?)```/.exec(layout.slice(layout.indexOf('### Claude Code hooks')))?.[1];
  assert.ok(example);
  return JSON.parse(example).hooks.SessionStart[0].hooks[0].command;
}

function hookRepo(files: Record<string, string> = {}): Promise<string> {
  return makeRepo(
    {
      '.wolven-harness.json': QUIET_CONFIG,
      '.gitignore': `${LOCAL_SETTINGS}\n`,
      '.worktreeinclude': `${LOCAL_SETTINGS}\n`,
      ...files,
    },
    { git: true },
  );
}

test('proof-wtr-rule-unguarded: both Claude settings files report and show the guarded form', async () => {
  const oldSecret = `node "$CLAUDE_PROJECT_DIR/${FULL_GUARD}" || exit 2`;
  const oldParity = `node "$CLAUDE_PROJECT_DIR/${QUIET_PARITY}"`;
  const cwd = await hookRepo({
    [FULL_GUARD]: '',
    [QUIET_PARITY]: '',
    '.claude/settings.json': settings('PreToolUse', oldSecret),
    [LOCAL_SETTINGS]: settings('SessionStart', oldParity),
  });

  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 1, result.stdout + result.stderr);
  for (const [file, command, guarded] of [
    ['.claude/settings.json', oldSecret, claudeGuardCommand(FULL_GUARD)],
    [LOCAL_SETTINGS, oldParity, await guardedParity()],
  ]) {
    assert.ok(
      result.stdout.includes(
        `[hook-command-unguarded] ${file}: Replace command ${JSON.stringify(command)} with the guarded form ${JSON.stringify(guarded)}`,
      ),
      result.stdout,
    );
  }

  await writeFile(path.join(cwd, '.claude/settings.json'), settings('PreToolUse', claudeGuardCommand(FULL_GUARD)));
  await writeFile(path.join(cwd, LOCAL_SETTINGS), settings('SessionStart', await guardedParity()));
  const fixed = await run(['validate'], { cwd });
  assert.equal(fixed.code, 0, fixed.stdout + fixed.stderr);
});

test('proof-wtr-rule-dangling: a guarded command pointing at a removed script still fails', async () => {
  const cwd = await hookRepo({ [LOCAL_SETTINGS]: settings('SessionStart', await guardedParity()) });
  const result = await run(['validate'], { cwd });
  assert.equal(result.code, 1, result.stdout + result.stderr);
  assert.match(
    result.stdout,
    /\[hook-target-missing\] \.claude\/settings\.local\.json:.*missing script .*worktree-parity\.mjs/,
  );
  assert.doesNotMatch(result.stdout, /hook-command-unguarded/);
});

test('proof-wtr-rule-absent-settings: absent settings are skipped and invalid JSON raises one finding', async () => {
  const cwd = await hookRepo();
  const absent = await run(['validate'], { cwd });
  assert.equal(absent.code, 0, absent.stdout + absent.stderr);

  await mkdir(path.join(cwd, '.claude'));
  await writeFile(path.join(cwd, LOCAL_SETTINGS), '{"hooks":');
  const invalid = await run(['validate'], { cwd });
  assert.equal(invalid.code, 1, invalid.stdout + invalid.stderr);
  const errors = invalid.stdout.split('\n').filter((line) => line.startsWith('error '));
  assert.equal(errors.length, 1, invalid.stdout);
  assert.match(errors[0], /\[hook-command-unguarded\] \.claude\/settings\.local\.json: invalid JSON/);
});
