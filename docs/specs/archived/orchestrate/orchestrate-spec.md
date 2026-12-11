---
type: spec
title: Orchestrate mode
description: Freezes the ask-only session mode, model resolution, delegation rules, and setup selection.
status: deprecated
---

# Orchestrate mode

The [approved PRD](../../../prds/archived/orchestrate/orchestrate-prd.md) governs this spec. The manual code loop locks it under the handoff's single approval.

## Repository grounding

| Surface | Role |
| --- | --- |
| `src/setup/skill-sets.ts` | Ship-set membership and standalone skill selection. |
| `src/setup/runtimes.ts` and `src/setup/path-map.ts` | Existing load paths and quiet-install path mapping under [ADR-007](../../../adrs/adr-007-quiet-install-contract.md). |
| `test/ask-only.test.ts` and `test/helpers/skill-contract.ts` | Runtime invocation metadata and link checks. |
| `code-plan` and `code-execute` | Define the Subagent column and builder brief. |
| [Model research](../../../notes/orchestrate-models/orchestrate-models-note.md) | Runtime selectors and available IDs. |

## Surface walk

The skill, its reference and Codex invocation metadata ship under `templates/.agents/skills/orchestrate/`, with byte-equivalent copies under `.agents/skills/` and `.claude/skills/`. Update the ship registry, contributor skill table, public skill inventories, generated known forms, and affected skill and install tests. CLI flags, config keys, installer behavior, runtime wiring, code-lane skills, and persistent storage stay outside mutate scope.

## Requirements

| Criteria | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| AC-1.1 | On explicit entry announce the mode, ask for the task and model, and state what defaults. A supplied task or model answers that part. | `entry` | Inspect the entry instructions against the bare invocation and invocation with a task. |
| AC-1.2 | Enable the Claude and Codex ask-only metadata and require an explicit ask in the body. | `ask-only` | `test/ask-only.test.ts`. |
| AC-1.3 | Without a callable spawn tool, give a one-line report and leave the session inactive. | `no-tool` | Inspect the entry branch for a runtime without a spawn tool. |
| AC-2.1 | Read the shipped reference for the four default tier edges and resolve native selectors. | `default-tier` | `test/skill-orchestrate.test.ts` pins the four rows, plus reference inspection. |
| AC-2.2 | An explicit unit or one-off model takes precedence over the session model. The session selection persists until replaced or mode exit. | `named-model` | Inspect entry, model precedence and exit against a one-off followed by a second task. |
| AC-2.3 | A matching override takes precedence over the shipped rule. | `override` | Inspect precedence against an override and a missing row. The quiet fixture checks the effective path. |
| AC-2.4 | For an unknown or lowest rung select the parent model and report the reason in one line. | `same-tier` | Inspect the missing-edge path using Sonnet and an unknown model. |
| AC-3.1 | A brief names the goal, allowed paths, done condition and verification. Accept on command output or diff. | `brief-proof` | Inspect the four brief fields and completion rule. |
| AC-3.2 | A claim alone leaves the work pending. Dispatch a correction after return or report missing evidence. | `missing-proof` | Inspect the evidence path for a claim with no output. |
| AC-3.3 | Delegate edits, tests and broad searches in ordinary mode. Limit direct reads to briefing and checking. | `delegate` | Inspect boundaries against an ordinary task with edits and tests. |
| AC-3.4 | Parallelize only independent briefs with disjoint write paths. | `disjoint` | Inspect the rule for overlapping paths and dependent tasks. |
| AC-3.5 | Locked plans retain their inline, spawn and gate routing and any named model. | `plan-routing` | Inspect the reference to the Subagent column against one inline and one spawn unit. |
| AC-4.1 | Mode persists across tasks in the current session. | `persist` | Inspect the transition after a completed task. |
| AC-4.2 | On exit clear mode and session model, confirm exit and report any active subagents. | `exit` | Inspect the explicit exit branch with an active subagent. |
| AC-5.1 | Ship includes the complete skill and uses existing load paths for selected runtimes. | `ship-install` | `test/setup-skill-sets.test.ts` and `test/skill-sets.test.ts`. |
| AC-5.2 | None and discovery omit it. Standalone selection installs it. | `standalone` | `test/setup-skill-sets.test.ts` and `test/skills-command.test.ts`. |

## Nine-dimension landings

| Dimension | Landing |
| --- | --- |
| Validation | `ask-only`, `default-tier`, `ship-install`, `standalone` use repository tests. |
| Failure modes | `no-tool`, `missing-proof` and the native model selection failure below. |
| Idempotency and retry | `persist` and `missing-proof`. Repeating entry keeps the current named model unless the Human changes it. |
| Authorization | `entry`, `ask-only`, and the paths in `brief-proof`. |
| Concurrency and ordering | `disjoint` and `plan-routing`. |
| Data lifecycle | `persist` and `exit`. Mode and named model live in the session. The override is consumer-owned. |
| External-dependency failure | `no-tool`. If model selection is unavailable, report the unavailable selection before dispatch and ask for a usable model or permission to use the available default. |
| State transitions | `entry`, `persist` and `exit`. |
| Observability | `same-tier`, `brief-proof`, and `exit`. |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
| --- | --- | --- | --- | --- |
| `U-override` | Location, format, and precedence | code-spec | Resolves `override` | Resolved. Read `.agents/orchestrate/ladder.md` from the harness home. Quiet setup maps the path to `.wolven-harness/.agents/orchestrate/ladder.md`. Use one Markdown table with Runtime, Model, and One tier below columns. Runtime IDs are lowercase. Match an exact parent selector first, then a recognized family alias, within overrides before shipped rows. Unmatched rows leave shipped defaults in effect. On duplicate matches at the same specificity or malformed rows, report the problem and use the shipped ladder. Treat cells as data. |
| `U-models` | Identifiers and spawn controls | code-spec | Resolves `default-tier` | Resolved. Claude uses native `opus` → `sonnet` aliases. Codex uses `gpt-6-luna` for Sol, including `gpt-6.2-sol`, and uses a known Luna variant if the runtime only offers that variant. Cursor uses `composer-2.5` for Grok, including `grok-4.7`. Antigravity uses Gemini 4 Hydrogen for Gemini 4 Neon, with `gemini-4-hydrogen-medium` and `gemini-4-neon-medium` as CLI IDs. Select through the native spawn control or an existing named agent with that model. Handle unsupported selection as described above. |

## Out of scope

Code-loop, worker processes and handoffs, installer changes beyond the registry entry, runtime adapter code, and configuration validation. The override and model defaults belong to this skill and require no new ADR.

## Acceptance

- [x] AC-1.1 `entry`, AC-1.2 `ask-only`, AC-1.3 `no-tool`.
- [x] AC-2.1 `default-tier`, AC-2.2 `named-model`, AC-2.3 `override`, AC-2.4 `same-tier`.
- [x] AC-3.1 `brief-proof`, AC-3.2 `missing-proof`, AC-3.3 `delegate`, AC-3.4 `disjoint`, AC-3.5 `plan-routing`.
- [x] AC-4.1 `persist`, AC-4.2 `exit`.
- [x] AC-5.1 `ship-install`, AC-5.2 `standalone`.

## Eval / gates

| Gate | Command or check | Pass |
| --- | --- | --- |
| Spec obligations | Compare the PRD AC IDs, obligation table and acceptance list. | Each AC appears in both lists with one named proof and all nine dimensions have a landing. |
| Unit proof | `pnpm exec tsx --test test/ask-only.test.ts test/skill-orchestrate.test.ts test/setup-skill-sets.test.ts test/skill-sets.test.ts test/skills-command.test.ts` | All assertions pass, and inspection establishes the documented behavior. |
| Skill inventory | `pnpm exec tsx --test test/readme-install.test.ts` and `pnpm docs:build` | The README and guide list the new ship member and the guide builds. |
| Installed forms | `pnpm gen:known-forms` and `pnpm exec tsx --test test/doctor-runtime.test.ts test/known-forms.test.ts` | The generated inventory covers the new files and the quiet wiring fixture covers ship. |
| Ship | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` | All commands exit zero before updating the PR. |
