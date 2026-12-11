---
type: spec
title: Orchestrate mode plan
description: Orders the shipped skill implementation and the final repository checks.
status: deprecated
---

# Orchestrate mode plan

## Structural gate

All 16 criteria in the [spec](orchestrate-spec.md) name distinct proofs. The acceptance list and obligation table match, and the nine dimensions have landings.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
| --- | --- | --- | --- | --- | --- |
| 01 | Ship ask-only orchestrate mode | — | `templates/.agents/skills/orchestrate/`, `.agents/skills/orchestrate/`, `.claude/skills/orchestrate/`, `AGENTS.md`, `src/setup/skill-sets.ts`, `test/ask-only.test.ts`, `test/skill-orchestrate.test.ts`, `test/skill-sets.test.ts`, `test/setup-skill-sets.test.ts`, `test/skills-command.test.ts` | spawn | [x] The skill implements mode entry, model selection, evidence-based dispatch and exit. Ship and standalone install proofs pass, and none and discovery omit the skill. |
| 02 | Keep the skill inventories current | 01 for generated forms | `README.md`, `site/skills.md`, `test/readme-install.test.ts`, `test/doctor-runtime.test.ts`, `known-forms.json` | inline | [x] The README and guide list the new ship member. The skill inventory and installed forms checks pass. |
| 03 | Ship gate | 01, 02 | Plan completion | inline | [x] All commands in the spec's ship gate pass. |

## Wave stops

| Stop | After | Gate |
| --- | --- | --- |
| Ship | 01, 02 | Unit 03 runs the full repository gate before commit or push. |

## Unresolved

Both open decisions are resolved in the spec. No unit is blocked.

## Frontier order

Units 01 and 02 own disjoint paths. Documentation can proceed while unit 01 runs. Generate installed forms after unit 01 finishes editing its templates. Unit 03 follows both. The repository's wave cadence commits the single wave after validation.

## Execution / resume section

| Field | Value |
| --- | --- |
| Unit identifier | 01, ship ask-only orchestrate mode |
| Spec/plan paths | `docs/specs/orchestrate/orchestrate-spec.md` and `docs/specs/orchestrate/orchestrate-plan.md` |
| Obligation / proof status | AC-1.1 through AC-5.2 accepted by inspection and 67 targeted tests |
| HEAD commit | `4953e47` |
| git status summary | New initiative docs and unrelated untracked QMD lock files |
| Intended diff scope | Unit 01 Owns and the initiative docs |
| Decision on every discrepancy | Exclude QMD lock files. Use configured wave cadence. |

### Unit 02

| Field | Value |
| --- | --- |
| Unit identifier | 02, keep the skill inventories current |
| Spec/plan paths | `docs/specs/orchestrate/orchestrate-spec.md` and `docs/specs/orchestrate/orchestrate-plan.md` |
| Obligation / proof status | Skill inventory and installed forms checks passed |
| HEAD commit | `4953e47` |
| git status summary | Units 01 and 02 dirty in owned paths, with new initiative docs and unrelated QMD lock files |
| Intended diff scope | README, guide skill inventory and its test, doctor fixture, and generated known forms |
| Decision on every discrepancy | Full tests identified two ship inventory dependencies. Include the fixture and generated forms in this unit. Keep existing doctor behavior and exclude QMD locks. |

### Unit 03

| Field | Value |
| --- | --- |
| Unit identifier | 03, ship gate |
| Spec/plan paths | `docs/specs/orchestrate/orchestrate-spec.md` and `docs/specs/orchestrate/orchestrate-plan.md` |
| Obligation / proof status | Full repository gate passed with 1196 tests, zero validation and comment findings, and score 83/83. |
| HEAD commit | `4953e47` |
| git status summary | Units 01 and 02 dirty in their owned paths, new initiative docs, unrelated QMD lock files |
| Intended diff scope | Plan completion |
| Decision on every discrepancy | Validate against the final generated inventory and keep the QMD lock files out of the commit. |
