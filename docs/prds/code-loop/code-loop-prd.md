---
type: prd
title: Code loop
description: Requires a ship-set skill that, on the Human's explicit ask, runs the code lane from one ask to a merge-ready pull request, stopping for the Human only at PRD approval, sizing the run to its scope, reviewing on a different model than the builder, and leaving each review round on the pull request.
status: stable
---

# Code loop

## Problem

- **Who:** A developer working in a repo with the harness installed who wants a change taken from an ask to a merge-ready pull request.
- **Pain:** The developer drives every hand-off of the code lane by hand: `create-prd`, `code-spec`, `code-plan`, `code-execute`, `code-commit`, `code-pr`, `code-review` and `code-ci`. They retype the next step and its context each time. The harness has no skill that runs the lane from one ask to a merge-ready pull request. Its skills keep the hand-offs manual on purpose. `code-pr` and `code-ci` run only on an explicit ask, and `code-ci` refuses to auto-chain.
- **Why now:** The Human asked for it on 2026-12-11, together with the [orchestrate PRD](../archived/orchestrate/orchestrate-prd.md) it builds on.
- **Evidence:** The Human's report. `code-ci`'s hard gate "never auto-chain into this loop" and the `disable-model-invocation` flag on `code-pr`, `code-review` and `code-ci` show the hand-offs are manual by design.

This PRD uses the terms orchestrate mode, orchestrator and model ladder from the [orchestrate PRD](../archived/orchestrate/orchestrate-prd.md). It also uses merge-ready, Blocking and Nit findings, TRIED / NEED, typed Unresolved rows, the commit-cadence opt and pre-merge closure as `code-ci`, `code-review`, `code-execute`, `code-spec` and `code-pr` define them. It adds:

- **Run:** one pass of `code-loop` from the Human's ask to a merge-ready report or a stop.
- **Run size:** `small` or `large`. A small run builds straight from the PRD and skips `code-spec` and `code-plan`. A large run writes a spec and a plan and locks them itself. The depth follows the scope, as in the `tlc-spec-driven` flow, while the full `code-spec` and `code-plan` path with the Human's sign-offs stays the normal route outside the loop.
- **Review round:** one fresh review of the pull request, then one `code-ci` pass on its findings and the checks.

## Goals

- One ask takes a change to a merge-ready pull request, and the Human only approves the PRD.
  - Success signal: after `/code-loop` and an ask, the only Human input the run needs is the grilling answers and the PRD approval, unless the run stops.
- The run's depth fits its scope.
  - Success signal: the PRD approval summary states the run size and the reason for it, and a small run writes no spec or plan file.
- The change is reviewed by an agent that did not build it.
  - Success signal: every review round names a reviewer model different from the builders' model, or says that none was available and that the reviewer ran with no session context.
- Each review round shows on the pull request.
  - Success signal: every finding thread has a reply naming its fix commit or the reason it was declined, and each round has a summary comment.
- Consumers get it from setup.
  - Success signal: `wolven-harness setup --skills ship` installs `code-loop` beside `orchestrate` and the other code-lane skills.

**Non-goals**

- Merging the pull request, or turning on auto-merge.
- Starting a run from an existing PRD, spec or plan.
- Stopping for the Human on a spec or plan, or on a typed Unresolved row.
- Changing how `create-prd`, `code-spec`, `code-plan`, `code-execute`, `code-commit`, `code-pr`, `code-review` or `code-ci` behave when the Human runs them by hand.
- The agent starting a run, or offering to start one, on its own.

## User stories

### US-1: Start a run from an ask

**As a** developer with an ask,
**I want** one command to take it through the whole code lane,
**so that** I stop driving each hand-off.

Traces to goal: One ask takes a change to a merge-ready pull request, and the Human only approves the PRD.

#### AC-1.1: Explicit start

**Given** a repo with the harness installed
**When** the Human runs `/code-loop` with an ask, or explicitly asks for a code loop
**Then** the run starts at `create-prd` and grills the problem as `create-prd` does
**And** that ask counts as the Human's explicit ask for `code-pr`, `code-review`, `code-ci` and orchestrate mode for the rest of the run.

#### AC-1.2: No start without the ask

**Given** a session where the Human has not asked for a code loop
**When** the agent meets any ask, or any approved PRD, spec or plan
**Then** it does not start a run and does not offer to.

#### AC-1.3: Only from an ask

**Given** the Human points `/code-loop` at an existing PRD, spec or plan
**When** the run would start
**Then** it does not pick up from that document
**And** it says that a run starts only from an ask, and that the existing document goes through the code-lane skills by hand.

### US-2: Approve once, sized to the scope

**As a** developer,
**I want** to approve the PRD and the run size together, and then not be asked again,
**so that** one approval covers the run.

Traces to goal: The run's depth fits its scope.

#### AC-2.1: Size in the approval

**Given** a drafted PRD in a run
**When** the run asks for approval
**Then** the approval summary states the run size, `small` or `large`, and why
**And** the run goes on only on the Human's explicit approval of both, as `create-prd` requires.

#### AC-2.2: Small run

**Given** an approved PRD with run size `small`
**When** the run builds
**Then** it writes no spec or plan file and builds from the PRD
**And** the pull request description lists the steps it took and the PRD acceptance each one meets.

#### AC-2.3: Large run

**Given** an approved PRD with run size `large`
**When** the run reaches `code-spec` and `code-plan`
**Then** it writes the spec and plan and locks them without asking the Human
**And** it settles every typed Unresolved row itself, Human-typed rows included, by taking the recommended option and recording the choice in the spec.

#### AC-2.4: Work outgrows a small run

**Given** a small run whose build turns out to need more than the PRD sized
**When** the run notices it
**Then** it stops and asks the Human before switching to a large run.

### US-3: Build in orchestrate mode

**As a** developer,
**I want** the run's build done by subagents that an orchestrator briefs and checks,
**so that** the build gets the same evidence checks as orchestrate mode.

Traces to goal: One ask takes a change to a merge-ready pull request, and the Human only approves the PRD.

#### AC-3.1: The run orchestrates

**Given** a runtime that can spawn subagents
**When** the run reaches the build
**Then** it is in orchestrate mode, and the builders run on the model the model ladder gives, unless the Human named one
**And** a locked plan's `Subagent` column still decides which units run inline.

#### AC-3.2: Runtime without subagents

**Given** a runtime with no tool to spawn subagents
**When** the run starts
**Then** it runs every step in the session itself
**And** it says so to the Human and marks the run as not orchestrated in the pull request description.

#### AC-3.3: Branch

**Given** the session is on the default branch
**When** the PRD is approved
**Then** the run creates a branch named from the PRD slug and builds there
**And** on any other branch it builds on the current branch.

#### AC-3.4: Commit cadence

**Given** the build passes a unit or step
**When** the repo sets a commit-cadence opt
**Then** the run commits as that opt says
**And** with no opt set, it commits once per passing unit or step through `code-commit`.

#### AC-3.5: Build stop

**Given** `code-execute` hits one of its stops, such as a gate that keeps failing, an undecided discrepancy with the plan, or dirty paths it cannot isolate
**When** the run reaches that stop
**Then** it stops with the TRIED / NEED report and opens no pull request.

### US-4: Independent review with traces

**As a** developer,
**I want** the pull request reviewed by an agent that didn't build it, with each round left on the pull request,
**so that** the review catches what the builder missed and I can read how the change converged.

Traces to goal: The change is reviewed by an agent that did not build it. Each review round shows on the pull request.

#### AC-4.1: Reviewer choice

**Given** an open pull request from a run
**When** a review round starts
**Then** the reviewer is a fresh agent with no session context
**And** it runs on a model from another vendor the machine can call, else on a different tier of the builders' vendor, else on the builders' model
**And** the round summary names the reviewer model, and says when no different model was available.

#### AC-4.2: Findings and replies

**Given** a review round with findings
**When** the reviewer finishes
**Then** each finding is a pull-request review comment labelled Blocking or Nit, as `code-review` posts them
**And** `code-ci` replies on each thread with the fix commit, or the reason it was declined, and resolves it.

#### AC-4.3: Round summary

**Given** a review round whose `code-ci` pass has finished
**When** the round ends
**Then** the pull request has one comment for that round, giving the round number, the count of findings fixed and declined, the reviewer model and the check status.

#### AC-4.4: Merge-ready

**Given** a review round with no Blocking findings and green checks
**When** the run closes
**Then** it runs pre-merge closure as its last batch and checks CI again
**And** it reports merge-ready, citing the round summaries and the check read, and does not merge.

#### AC-4.5: Round cap

**Given** three review rounds that each left Blocking findings
**When** the third round ends
**Then** the run stops as blocked, with the open Blocking findings and TRIED / NEED
**And** it does not start a fourth round.

### US-5: Install with the ship set

**As a** consumer running `wolven-harness setup` or `wolven-harness skills`,
**I want** `code-loop` installed with the ship set,
**so that** I get it with the skills it runs.

Traces to goal: Consumers get it from setup.

#### AC-5.1: Ship set installs it

**Given** a repo with no harness
**When** the consumer runs `wolven-harness setup --skills ship`
**Then** `code-loop` is installed for each chosen runtime, beside `orchestrate`.

#### AC-5.2: Not installed without ship

**Given** a repo set up with `--skills none` or `--skills discovery`
**When** setup finishes
**Then** `code-loop` is not installed
**And** `wolven-harness skills --skills code-loop` installs it on its own.

## Scope

**In**

- A new `code-loop` skill under `templates/.agents/skills/`, in the ship set, that only the Human can start, with this repo's own copy under `.agents/skills/code-loop/`.
- The run order: `create-prd`, the run-size decision, `code-spec` and `code-plan` on large runs, the build in orchestrate mode, `code-commit`, `code-pr`, review rounds of `code-review` and `code-ci`, then pre-merge closure.
- The reviewer choice, the thread replies, the round summaries and the three-round cap.
- Both git hosts that `code-pr`'s host operations support.

**Out**

- Changes to the other code-lane skills' behaviour when run by hand.
- Any CLI code beyond adding the skill to the ship set's member list.
- A config key, a new finding code, or any other change to the [public contract](../../adrs/adr-008-harness-06-public-contract.md).
- Merging, auto-merge, and starting from an existing document.

## Open questions

- How the run finds a model from another vendor it can call, for example the Codex CLI or an Orca worker, and how it hands that reviewer the pull request. — owner: `code-spec`, with a `research` note if a runtime's docs are needed
- The rule that sizes a run `small` or `large`. `tlc-spec-driven`'s scope table is the starting point. — owner: `code-spec`
- How the loop starts `code-pr`, `code-review` and `code-ci`, which carry `disable-model-invocation`, without changing how they behave by hand. — owner: `code-spec`
- Depends on the [orchestrate PRD](../archived/orchestrate/orchestrate-prd.md) being built first. — owner: the Human, when ordering the work

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
