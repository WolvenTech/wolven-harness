---
type: spec
title: Orchestrate model selection review fix plan
description: Orders the model selection corrections, updated proofs and review follow-through.
status: deprecated
---

# Orchestrate model selection review fix plan

[Iteration spec](orchestrate-iteration-1-spec.md) maps the three findings to obligations and evidence.

| # | Unit | Depends | Owns | Subagent | Done when |
| --- | --- | --- | --- | --- | --- |
| 01 | Correct model selection instructions and their proofs | — | `templates/.agents/skills/orchestrate/references/model-ladder.md`, `.agents/skills/orchestrate/references/model-ladder.md`, `test/skill-orchestrate.test.ts`, `test/setup-skill-sets.test.ts` | spawn | [x] The quiet-path, same-tier notice and unavailable-model proofs pass. |
| 02 | Reconcile standalone lookup, regenerate and validate | 01 | Unit 01 paths for lookup wording and proofs, `known-forms.json`, plan completion | inline | [x] Known forms and the full repository gate pass. All round findings have a recorded disposition. |

## Finding map

The quiet path, same-tier notice and unavailable-model findings are fixed in units 01 and 02. The documentation type and PRD family-name nits are declined with the reason recorded on each thread.

## Execution / resume section

| Field | Value |
| --- | --- |
| Unit identifier | 01, correct model selection instructions and their proofs |
| Spec/plan paths | `docs/specs/orchestrate/orchestrate-iteration-1-spec.md` and `docs/specs/orchestrate/orchestrate-iteration-1-plan.md` |
| Obligation / proof status | Three findings corrected and focused proofs passed |
| HEAD commit | `1353347` |
| git status summary | New iteration docs and unrelated QMD lock files |
| Intended diff scope | Unit 01 Owns, iteration docs, generated forms |
| Decision on every discrepancy | Exclude QMD files and keep the same wave cadence. |

### Unit 02

| Field | Value |
| --- | --- |
| Unit identifier | 02, reconcile standalone lookup, regenerate and validate |
| Spec/plan paths | `docs/specs/orchestrate/orchestrate-iteration-1-spec.md` and `docs/specs/orchestrate/orchestrate-iteration-1-plan.md` |
| Obligation / proof status | Quiet lookup for setup and standalone copies passed along with the full repository gate, including 1196 tests. |
| HEAD commit | `1353347` |
| git status summary | Unit 01 changes and iteration docs, plus unrelated QMD lock files |
| Intended diff scope | Lookup proof and wording, known forms, plan completion |
| Decision on every discrepancy | Select the override by repository layout in both setup and standalone copies. Exclude QMD files. |
