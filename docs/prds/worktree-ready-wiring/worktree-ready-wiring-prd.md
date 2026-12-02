---
type: prd
title: Worktree-ready harness wiring
description: Make the first harness wiring safe in Claude Code and Orca worktrees, with the secret guard failing closed and loudly, and add validate checks that keep worktree wiring tidy.
status: stable
---

# Worktree-ready harness wiring

## Problem

A person who opens a Claude Code or Orca worktree in a repo with a harness
install can get a session where the harness hooks crash or the secret guard
is silently off. The first wiring copies settings that point at hook scripts
the worktree does not have, either because they are untracked or because they
are not yet committed on the base commit, and nothing checks this before it
happens.

- **Who:** people working in a consumer repo through Claude Code or Orca
  worktrees, which are now the usual way to work.
- **Pain:** the SessionStart parity hook fails with `MODULE_NOT_FOUND`, and
  the PreToolUse secret guard cannot start. Without `|| exit 2` the guard is
  off with no warning. With it, every read and shell command is blocked with
  no explanation.
- **Why now:** worktrees are the default, and the quiet install (the quiet-install contract ADR)
  keeps the hooks under `.wolven-harness/`, which a worktree gets only after
  they are committed on its base commit.
- **Evidence:** issue #109. In a consumer repo, Orca copied the
  `.worktreeinclude` paths (`CLAUDE.local.md`, `.claude/rules/`, skills,
  `.claude/settings.local.json`) into a worktree branched before the harness
  commit. It did not copy `.wolven-harness/.agents/hooks/`, which is listed
  but is not gitignored, so both hooks pointed at missing files.
  A probe on 2026-12-02 confirmed the rule: in a new Orca worktree, files and
  folders listed in `.worktreeinclude` are copied only when they are
  gitignored; listed paths that are untracked but not ignored are not copied.
  This matches Claude Code's rule.

## Goals

- A Claude Code or Orca worktree never shows a hook stack trace — success
  signal: in a worktree without the harness home, the session starts with one
  warning that names the missing path and the next step.
- The secret guard is never silently off — success signal: in such a
  worktree, reads and shell commands are blocked with a message that says why
  and how to fix it.
- Worktree wiring problems are caught before a worktree is opened — success
  signal: `validate` fails on an install whose hooks are untracked, whose
  `.worktreeinclude` has drifted, or whose hook commands are unguarded or
  dangling.

**Non-goals**

- Making plain `git worktree add` sessions, or Codex and other runtimes in a
  worktree, work with no manual steps.
- Copying or repairing the harness home into a worktree automatically.

## User stories

### US-1: A worktree without the harness home starts cleanly

**As a** person opening a Claude Code or Orca worktree,
**I want** a clear warning when the worktree lacks the harness home,
**so that** I know what is missing and how to fix it instead of reading a
stack trace.

Traces to goal: a worktree never shows a hook stack trace.

#### AC-1.1: Harness home present

**Given** a worktree whose harness home and hooks are present
**When** a Claude Code session starts
**Then** the parity hook runs as before and prints nothing when the entry
points are complete

#### AC-1.2: Harness home missing

**Given** a worktree with `.claude/settings.local.json` but no harness home
**When** a Claude Code session starts
**Then** the session shows one warning that names the harness home and the
next step, the hook exits 0, and no stack trace appears

### US-2: The secret guard fails closed and says why

**As a** person working in a worktree,
**I want** the secret guard to block calls, with an explanation, when it
cannot run,
**so that** secret paths are never readable just because a script is missing.

Traces to goal: the secret guard is never silently off.

#### AC-2.1: Guard present

**Given** a worktree whose guard script exists
**When** the agent reads a file or runs a shell command
**Then** the guard allows or denies the call as it does today

#### AC-2.2: Guard missing

**Given** a worktree whose guard script does not exist
**When** the agent reads a file or runs a shell command
**Then** the call is blocked with a message that names the missing harness
home and the next step, not a node error

### US-3: Validate keeps worktree wiring tidy

**As a** maintainer of a repo with a harness install,
**I want** `validate` to fail on wiring that would break in a new worktree,
**so that** I fix it before anyone opens one.

Traces to goal: worktree wiring problems are caught before a worktree is
opened.

#### AC-3.1: Tidy install

**Given** an install whose hooks folder is tracked, whose `.worktreeinclude`
lists exactly the local-only paths the harness needs, and whose hook commands
are guarded and point at existing scripts
**When** `validate` runs
**Then** it reports no worktree finding

#### AC-3.2: Hooks not tracked

**Given** an install whose hooks folder is not tracked by git, and a
commit has touched that folder before
**When** `validate` runs
**Then** it fails and names the folder to commit

#### AC-3.2b: New install before its first commit

**Given** a new install whose hooks have never been committed
**When** `validate` runs
**Then** it passes with a warning that names the folder to commit

#### AC-3.3: `.worktreeinclude` drift

**Given** a `.worktreeinclude` that is missing a local-only path the harness
needs, or lists a path that does not exist
**When** `validate` runs
**Then** it fails and names each path to add or remove

#### AC-3.4: Unguarded or dangling hook command

**Given** Claude settings with a hook command in the old unguarded form, or
one that points at a script that does not exist
**When** `validate` runs
**Then** it fails, names the command, and states the guarded form to use

#### AC-3.5: Local-only settings absent

**Given** a CI checkout with no `.claude/settings.local.json`
**When** `validate` runs
**Then** the settings checks are skipped and only the tracked-file checks run

### US-4: Old hook commands are repaired

**As a** maintainer of an install wired before this change,
**I want** `harness-doctor` to offer the guarded hook commands,
**so that** I fix my local settings without editing JSON by hand.

Traces to goal: the secret guard is never silently off.

#### AC-4.1: Repair approved

**Given** `.claude/settings.local.json` with a hook command in the old
unguarded form
**When** `harness-doctor` runs and the Human approves the fix
**Then** that command is replaced by the guarded form, every other setting is
kept, and `validate` no longer reports it

#### AC-4.2: Repair declined

**Given** the same old command
**When** the Human declines the fix
**Then** the file is unchanged and the closing summary keeps the finding as
failing

## Scope

**In**

- The hook commands that `setup` and `harness-init` write for Claude Code,
  in quiet and full installs.
- The warning or block shown when the harness home or a hook script is
  missing.
- New `validate` checks: hooks tracked, `.worktreeinclude` drift, unguarded
  hook commands, dangling hook targets.
- The layout reference and hooks README that document the wiring.
- A `doctor` finding and a `harness-doctor` repair for old unguarded hook
  commands.

**Out**

- Plain `git worktree add`, Codex and other runtimes in worktrees.
- Automatic copy or repair of the harness home.
- Full-install choice in `setup` (#110) and QMD install (#111).

## Open questions

None.

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
