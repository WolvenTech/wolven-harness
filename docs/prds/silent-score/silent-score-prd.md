---
type: prd
title: Silent score
description: Removes harness-score from setup, its prompts and its dependencies, and keeps the maturity score and the leaked-key checks as output of wolven-harness doctor only.
status: stable
---

# Silent score

## Problem

- **Who:** A developer installing or using the harness in their repo.
- **Pain:** The install and use surface is too broad to read. Scoring alone adds an outside dev dependency, a `package.json` script, a config file, an install command to copy, a `harness-init` phase with one question per dimension, and a safety-audit question.
- **Why now:** The Human is simplifying the whole install and use surface, and asked for this part on 2026-12-22.
- **Evidence:** The Human's report. `docs/deferrals/archived/score-quiet/` records that the outside tool also misreads a quiet install.

## Goals

- Scoring adds nothing to install or setup — success signal: a fresh `setup`, quiet or full, and a full `harness-init` run never mention a score, print a score command, write a score file or ask about one.
- The maturity levels survive — success signal: `wolven-harness doctor` prints one `score:` line with the level, the percent and the next gap.
- The leaked-key checks survive — success signal: `doctor` warns about an env file git does not ignore, and about a key pasted into MCP config or harness files.

**Non-goals**

- The rest of the install and use simplification.
- Gating CI or `doctor`'s exit code on a score.
- Matching `harness-score`'s numbers exactly.

## User stories

### US-1: Install without scoring

**As a** developer,
**I want** setup to leave scoring out,
**so that** there is less to read, install and decide.

Traces to goal: Scoring adds nothing to install or setup.

#### AC-1.1: Setup is silent

**Given** a repo with a `package.json`
**When** `setup` runs in the quiet or the full layout
**Then** it writes no `.harness-score.json`, adds no `harness:score` script and prints nothing about scoring.

#### AC-1.2: The guided setup is silent

**Given** a repo that just ran `setup`
**When** the agent runs `harness-init` on either path
**Then** it asks no score or safety-audit question and records no score in the session note.

#### AC-1.3: Older installs stay intact

**Given** an install from an earlier release with a `.harness-score.json` and a `harness:score` script
**When** `setup` runs again
**Then** both are left as they are
**And** `uninstall` still recognizes the score file.

### US-2: See the score in doctor

**As a** developer who runs `doctor`,
**I want** one line saying how mature the harness is,
**so that** I can see the next gap without another tool.

Traces to goal: The maturity levels survive.

#### AC-2.1: One line

**Given** a readable config in a git repository
**When** `doctor` runs
**Then** it prints one `score:` line just before the last line
**And** the counts, the last line and the exit code are the same as without it.

#### AC-2.2: Quiet installs score correctly

**Given** a quiet install
**When** `doctor` runs
**Then** rules and skills are read from `.wolven-harness/`, and tests, linting and CI from the project.

#### AC-2.3: No score to give

**Given** an unreadable config, or a folder git cannot list
**When** `doctor` runs
**Then** no `score:` line prints and the other output is unchanged.

### US-3: Be warned about a leaked key

**As a** developer,
**I want** `doctor` to name a file that exposes a key,
**so that** I can fix it before it is pushed.

Traces to goal: The leaked-key checks survive.

#### AC-3.1: A gap is named, the value is not

**Given** an env file git does not ignore, or a key in MCP config or a harness file
**When** `doctor` runs
**Then** it prints a `warn [doctor-secrets]` line with the file and the kind of match, never the value
**And** it never opens an env or key file.

## Scope

**In**

- `setup`, `doctor`, the shipped templates and skills, this repo's own scripts, CI, docs and guide.

**Out**

- Deleting score files or scripts from consumers' repos.

## Open questions

- Resolved: the Human confirmed the contract record (ADR-009) and its deprecation-release waiver on 2026-12-22. — owner: Human.
