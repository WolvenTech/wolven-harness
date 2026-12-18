---
type: spec
title: Code loop plan
description: Orders the ship skill implementation, the local gate and the independent PR review.
status: stable
---

# Code loop plan

The obligation table in the [spec](code-loop-spec.md) covers every PRD acceptance identifier. The loop's handoff authorizes locking the plan.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|---|---|---|---|---|
| 01 | Ship the code-loop skill | — | `templates/.agents/skills/code-loop/`, `.agents/skills/code-loop/`, `src/setup/skill-sets.ts`, `AGENTS.md`, `test/ask-only.test.ts`, `test/skill-code-loop.test.ts`, `test/skill-sets.test.ts`, `test/setup-skill-sets.test.ts`, `test/skills-command.test.ts` | spawn | [x] The explicit entry, one approval, build, review and closure instructions are in the installed skill, ask-only and both install proofs pass, and the in-repo copy matches. |
| 02 | Publish inventory and known forms | 01 | `README.md`, `site/skills.md`, `test/readme-install.test.ts`, `known-forms.json`, both `code-pr/references/host-operations.md` copies, both `code-loop/SKILL.md` copies | inline | [x] The guide lists the ask-only skill in ship, its build passes, known forms recognize the templates, and the host-contract proof keeps host commands in the shared reference. |
| 03 | STOP — ship gate | 01, 02 | — | inline | [x] The full local gate in the spec passes and the diff is ready for independent review. |

## Wave stop

| Stop | After | Gate |
|---|---|---|
| Ship | 01, 02 | Build, test, lint, validate, comments and score must pass before push. |

## Unresolved

All dispositions are recorded in the spec. The setup proof exercises installation with the companion.

## Frontier

Run 01, 02 and 03 in order. After the build, amend PR #121, run the independent review rounds, then close the initiative once the last round and current-head checks pass.

## Execution / resume section

### Unit 01 — Ship the code-loop skill

| Field | Value |
|---|---|
| Unit identifier | 01 — first frontier unit |
| Spec/plan paths | `docs/specs/code-loop/code-loop-spec.md` and `docs/specs/code-loop/code-loop-plan.md` |
| Obligation / proof status | AC-1.1 through AC-5.2 pending |
| HEAD commit | `14e42f6` |
| Git status | Unit 01 skill and registry changes, new spec and plan, and unrelated untracked QMD lockfiles |
| Intended diff scope | Unit 01 paths and execution bookkeeping |
| Decision on every discrepancy | Integrated the updated companion base without rewriting PR history. Preserved both new skills in the ship and ask-only lists. Keep QMD lockfiles outside the batch. Use the checked-in commit cadence, `autocommit: true` with `autocommit-rule: wave`. |

### Unit 02 — Publish inventory and known forms

| Field | Value |
|---|---|
| Unit identifier | 02 — after skill implementation |
| Spec/plan paths | `docs/specs/code-loop/code-loop-spec.md` and `docs/specs/code-loop/code-loop-plan.md` |
| Obligation / proof status | 72 focused tests passed for Unit 01. Inventory, known forms and shared host routing passed. The final gate passed on Node 22 and 24 with 1,205 tests each. |
| HEAD commit | `14e42f6` |
| Git status | Dirty with Unit 01 changes, initiative artifacts and QMD lockfiles |
| Intended diff scope | Guide, README, guide test, generated forms and review-payload routing through the shared host reference |
| Decision on every discrepancy | The full test run caught a host command in the loop skill. Put its review payloads into the shared reference and rerun the gate. Leave the QMD lockfiles unstaged. |
