---
type: prd
title: Orchestrate mode
description: Requires a ship-set skill that puts a session into orchestrate mode on the Human's explicit ask, so the session plans, briefs and checks while subagents one model tier below it do the hands-on work, and the Human stops retyping those instructions every session.
status: deprecated
---

# Orchestrate mode

## Problem

- **Who:** A developer working in a repo with the harness installed, on a runtime that can spawn subagents.
- **Pain:** Every session, the developer has to retype the same orchestration instructions. They tell the agent to hand hands-on work to subagents, to brief them, to check what they bring back, and which model to spawn them on. The harness has no skill that puts a session into that mode.
- **Why now:** The Human asked for it on 2026-12-11, after retyping the instructions session after session.
- **Evidence:** The archived quiet-install plan records "`sol` for every spawned unit, at the Human's direction on 2026-11-03" (`docs/specs/archived/quiet-install/quiet-install-plan.md`). That is one instance of a model choice the Human gave by hand. Otherwise, the Human's report.

This PRD uses these terms:

- **Orchestrate mode:** a session state in which the agent, called the **orchestrator**, plans, writes briefs, checks results and decides the next step. Subagents do every edit, test run and broad search. The orchestrator may make small reads to brief a subagent or check a result.
- **Model ladder:** a table that maps a model to the model one tier below it in the same runtime. The skill ships this one:

  | Runtime | Model | One tier below |
  | --- | --- | --- |
  | Claude | opus | sonnet |
  | Codex | sol | luna |
  | Cursor | grok | composer |
  | Antigravity | neon | hydrogen |

- **Ladder override:** a file a consumer writes under `.agents/` that replaces or extends the shipped model ladder for that repo.

The terms subagent, `Subagent` column, builder brief and ship set keep their meanings from `code-plan`, `code-execute` and `wolven-harness setup`.

## Goals

- The Human starts orchestrate mode with one invocation per session and never retypes the instructions.
  - Success signal: after `/orchestrate` and a task, with no further instruction, the orchestrator spawns subagents with briefs, checks their evidence and reports. It edits no file itself.
- Subagents run one tier below the orchestrator unless the Human names a model.
  - Success signal: an opus session with no model named spawns sonnet subagents, and a sol session spawns luna subagents.
  - Success signal: a repo with a ladder override gets the override's tier, not the shipped one.
- Subagent results are accepted only on evidence.
  - Success signal: every result the orchestrator reports as done cites command output or a diff from the subagent's run.
- Consumers get it from setup.
  - Success signal: `wolven-harness setup --skills ship` installs `orchestrate` beside `code-commit`, `code-pr`, `code-review` and `code-ci`.

**Non-goals**

- `code-loop`, the chained create-prd → code-ci flow. It gets its own PRD.
- Orca workers in separate worktrees. The user-level `orchestration` skill covers them.
- `setup`, `doctor` or `validate` creating, watching or checking the ladder override.
- A `.wolven-harness.json` key for the ladder.
- The agent entering, or offering to enter, orchestrate mode on its own.
- Sending guidance to a subagent while it runs.
- Writing handoffs for another runtime when this one cannot spawn subagents.

## User stories

### US-1: Enter orchestrate mode

**As a** developer starting a session,
**I want** to turn on orchestrate mode with one command,
**so that** I stop retyping how the agent should delegate.

Traces to goal: The Human starts orchestrate mode with one invocation per session and never retypes the instructions.

#### AC-1.1: Explicit entry

**Given** a session on a runtime that can spawn subagents
**When** the Human runs `/orchestrate` or explicitly asks to enter orchestrate mode
**Then** the orchestrator says it is in orchestrate mode
**And** it asks what the Human wants done
**And** it asks whether the Human wants to name the subagent model, saying which model it will use if not.

#### AC-1.2: No entry without the ask

**Given** a session where the Human has not asked for orchestrate mode
**When** the agent meets a task of any size
**Then** it does not enter orchestrate mode and does not offer to
**Because** the skill can be started only by the Human.

#### AC-1.3: Runtime without subagents

**Given** a runtime with no tool to spawn subagents
**When** the Human runs `/orchestrate`
**Then** the agent says in one line that this runtime cannot spawn subagents
**And** it does not enter orchestrate mode, and the session goes on as before.

### US-2: Pick the subagent model

**As a** developer in orchestrate mode,
**I want** subagents to default to one tier below the orchestrator, or to the model I name,
**so that** hands-on work runs on a cheaper model without my saying so each time.

Traces to goal: Subagents run one tier below the orchestrator unless the Human names a model.

#### AC-2.1: Default tier

**Given** an orchestrator on opus, sol, grok or neon, with no ladder override and no model named
**When** it spawns a subagent
**Then** the subagent runs on sonnet, luna, composer or hydrogen respectively.

#### AC-2.2: Named model holds for the mode

**Given** the Human named a model on entry
**When** the orchestrator spawns any later subagent in the same mode
**Then** that subagent runs on the named model, until the Human names another model or leaves the mode
**And** a one-off ask ("use opus for this one") applies to that spawn only.

#### AC-2.3: Ladder override

**Given** a repo with a ladder override that maps the orchestrator's model to another model
**When** the orchestrator spawns a subagent with no model named
**Then** the subagent runs on the override's model, not the shipped ladder's.

#### AC-2.4: No lower tier known

**Given** an orchestrator whose model is not in the ladder, or is its lowest rung (for example sonnet)
**When** it spawns a subagent with no model named
**Then** the subagent runs on the orchestrator's own model
**And** the orchestrator says in one line that it knows no lower tier.

### US-3: Brief and check subagents

**As a** developer in orchestrate mode,
**I want** the orchestrator to brief each subagent and accept results only on evidence,
**so that** delegated work is as reliable as work the session did itself.

Traces to goal: Subagent results are accepted only on evidence.

#### AC-3.1: Brief and accepted result

**Given** a task in orchestrate mode
**When** the orchestrator spawns a subagent
**Then** the brief states the goal, the paths the subagent may touch, what done means and how to verify it
**And** the orchestrator reports the result as done only with the subagent's command output or diff as evidence.

#### AC-3.2: Result without evidence

**Given** a subagent that returns a claim with no command output or diff, or evidence that does not meet the brief's done-when
**When** the orchestrator reviews it
**Then** it does not report the work as done
**And** it sends the subagent back with a correction, or tells the Human what is missing.

#### AC-3.3: The orchestrator does not edit

**Given** orchestrate mode is on and no locked plan is running
**When** a task needs an edit, a test run or a broad search
**Then** a subagent does it. The orchestrator itself makes only small reads, to brief or to check.

#### AC-3.4: Parallel subagents

**Given** two or more independent tasks
**When** the paths their briefs may touch do not overlap
**Then** the orchestrator may run their subagents at the same time
**And** when the paths overlap, it runs them one after another.

#### AC-3.5: A locked plan wins

**Given** orchestrate mode is on and `code-execute` runs a locked plan
**When** a unit's `Subagent` column reads `inline` or `spawn`
**Then** the unit runs as its column says, and gate units run inline
**And** the model ladder applies only to `spawn` units that name no model.

### US-4: Leave orchestrate mode

**As a** developer,
**I want** orchestrate mode to last until I end it,
**so that** one invocation covers the whole session.

Traces to goal: The Human starts orchestrate mode with one invocation per session and never retypes the instructions.

#### AC-4.1: Mode holds across tasks

**Given** orchestrate mode is on and a task is reported done
**When** the Human gives another task
**Then** the orchestrator handles it in orchestrate mode without being invoked again.

#### AC-4.2: Exit on ask

**Given** orchestrate mode is on
**When** the Human says to leave orchestrate mode
**Then** the agent confirms it has left the mode and stops spawning subagents by default
**And** it reports any subagent still running.

### US-5: Install with the ship set

**As a** consumer running `wolven-harness setup` or `wolven-harness skills`,
**I want** `orchestrate` installed with the ship set,
**so that** I get it with the rest of the code lane.

Traces to goal: Consumers get it from setup.

#### AC-5.1: Ship set installs it

**Given** a repo with no harness
**When** the consumer runs `wolven-harness setup --skills ship`
**Then** `orchestrate` is installed for each chosen runtime, like `code-ci`.

#### AC-5.2: Not installed without ship

**Given** a repo set up with `--skills none` or `--skills discovery`
**When** setup finishes
**Then** `orchestrate` is not installed
**And** `wolven-harness skills --skills orchestrate` installs it on its own.

## Scope

**In**

- A new `orchestrate` skill under `templates/.agents/skills/`, in the ship set, that only the Human can start.
- The shipped model ladder for Claude, Codex, Cursor and Antigravity.
- Reading a ladder override under `.agents/` when one exists.
- The brief, evidence check, parallel rule and exit behaviour above.
- This repo's own copy under `.agents/skills/orchestrate/`.

**Out**

- `code-loop` and any change to the other code-lane skills.
- Any CLI code in `setup`, `doctor` or `validate` beyond adding the skill to the ship set's member list.
- A config key, a new finding code, or any other change to the ADR-007 public contract.
- Orca workers, worktrees, and handoffs to other runtimes.

## Open questions

- The exact path and format of the ladder override: `.agents/orchestrate/ladder.md` with a table like the shipped one is the working choice. A quiet install maps it under `.wolven-harness/`. — owner: `code-spec`
- Full model ids for each ladder rung, such as which Claude model "opus" means on each runtime, and how a runtime's subagent tool takes the model. — owner: `code-spec`, with a `research` note if a runtime's docs are needed

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
