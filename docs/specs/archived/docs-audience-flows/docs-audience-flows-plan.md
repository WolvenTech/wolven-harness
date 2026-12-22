---
type: spec
title: Docs written for their reader, plan
description: Orders the work in two waves. The first ships both writing skills as core, the second routes the flows through them and cleans the templates.
status: deprecated
---

# Docs written for their reader: plan

**Spec:** `docs/specs/archived/docs-audience-flows/docs-audience-flows-spec.md`
**Run ID:** `daf-20261222-67cd668`

## Structural gate

Each obligation in the spec maps to one named proof. All nine dimensions land.

## Work units

Paths under `.agents/skills/` always mean both trees: `.agents/skills/` and `templates/.agents/skills/`.

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Ship both writing skills as core | none | `docs-for-agents/`, `docs-for-humans/`, `src/setup/skill-sets.ts`, `AGENTS.md`, `README.md`, `site/skills.md`, `site/layout.md`, `test/skill-docs-audience.test.ts`, `test/helpers/writing-skill.ts`, `test/skill-sets.test.ts`, `test/readme-install.test.ts`, `test/ask-only.test.ts`, `known-forms.json` | spawn | [x] `setup --skills none` installs both skills and the shared list, and a repo's own copy keeps its bytes; R1.1 to R1.7, R2.5, R3.1 and R3.2 proofs pass |
| 02 | Wave 1 gate | 01 | none | inline | [x] Every wave 1 gate in the spec passes |
| 03 | Route PRDs, specs and plans | 02 | `create-prd/`, `code-spec/`, `code-plan/`, and their tests `test/skill-create-prd.test.ts`, `test/skill-code-spec.test.ts`, `test/skill-code-plan.test.ts`, `test/skill-copies.test.ts` | spawn | [x] Each flow names `docs-for-agents` with its fallback, and the approval summary reuses the blocks; R2.1 and R2.4 for these three, R3.3, and R4.1 for their files pass |
| 04 | Route ADRs, notes, deferrals, maps and setup docs | 02 | `adr/`, `research/`, `pragmatic-guard/`, `wayfinder/`, `harness-init/`, and their tests | spawn | [x] Each flow names `docs-for-agents` with its fallback; R2.1 and R2.4 for these five, and R4.1 for their note and ADR templates pass |
| 05 | Route pull requests and code units | 02 | `code-pr/`, `code-execute/`, and their tests | spawn | [x] `code-pr` names `docs-for-humans`, `code-execute` names both; R2.2, R2.3, R2.4 and R4.1 for the PR body pass |
| 06 | Ship gate | 03, 04, 05 | `known-forms.json` (generated once, after the three parallel units) | inline | [x] Every wave 2 gate in the spec passes, R4.2 and R4.3 hold on the full diff |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | 01 | Unit 02: build, validate, tests, lint, comments, score and guide build pass. Failure blocks wave 2 |
| **2** | 03, 04, 05 | Unit 06: the same checks without the guide build, plus the scope and shape read. Failure blocks the pull request |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| `U-long-table` | How many rows make a table long | Human | Non-blocking | More than ten rows | 01 |
| `U-examples` | Whether worked examples count as templates | Human | Non-blocking | Yes | 03 |
| `U-stub-template` | Whether to clean `stub-template.md` | Human | Non-blocking | No | 04 |

## Frontier order

Unit 01, then gate 02. Units 03, 04 and 05 run in parallel because their paths do not overlap. Gate 06 closes the build.

## Execution / resume section

### Unit 01: Ship both writing skills as core

| Field | Value |
|-------|-------|
| Unit identifier | 01, first on the frontier |
| Spec/plan paths | `docs/specs/archived/docs-audience-flows/docs-audience-flows-spec.md` / `docs/specs/archived/docs-audience-flows/docs-audience-flows-plan.md` |
| Obligation / proof status | R1.1 to R1.7, R2.5, R3.1, R3.2: pass |
| `HEAD` commit | `67cd668` |
| `git status` summary | dirty: this run's PRD, spec and plan only |
| Intended diff scope | Unit 01 Owns |
| Decision on every discrepancy | The spec wrongly listed `known-forms.json` as unchanged. It hashes the current templates, so it is regenerated; `test/ask-only.test.ts` lists every skill, so it gains both names |

### Unit 03: Route PRDs, specs and plans

| Field | Value |
|-------|-------|
| Unit identifier | 03, wave 2, parallel |
| Spec/plan paths | `docs/specs/archived/docs-audience-flows/docs-audience-flows-spec.md` / `docs/specs/archived/docs-audience-flows/docs-audience-flows-plan.md` |
| Obligation / proof status | R2.1, R2.4, R3.3, R4.1: pass |
| `HEAD` commit | `6678808` |
| `git status` summary | dirty: spec, plan and the shared test helper |
| Intended diff scope | Unit 03 Owns |
| Decision on every discrepancy | The fallback says "by this skill's own steps", since some skills have no template |

### Unit 04: Route ADRs, notes, deferrals, maps and setup docs

| Field | Value |
|-------|-------|
| Unit identifier | 04, wave 2, parallel |
| Spec/plan paths | `docs/specs/archived/docs-audience-flows/docs-audience-flows-spec.md` / `docs/specs/archived/docs-audience-flows/docs-audience-flows-plan.md` |
| Obligation / proof status | R2.1, R2.4, R4.1: pass |
| `HEAD` commit | `6678808` |
| `git status` summary | dirty: spec, plan and the shared test helper |
| Intended diff scope | Unit 04 Owns |
| Decision on every discrepancy | The fallback says "by this skill's own steps", since some skills have no template |

### Unit 05: Route pull requests and code units

| Field | Value |
|-------|-------|
| Unit identifier | 05, wave 2, parallel |
| Spec/plan paths | `docs/specs/archived/docs-audience-flows/docs-audience-flows-spec.md` / `docs/specs/archived/docs-audience-flows/docs-audience-flows-plan.md` |
| Obligation / proof status | R2.2, R2.3, R2.4, R4.1: pass |
| `HEAD` commit | `6678808` |
| `git status` summary | dirty: spec, plan and the shared test helper |
| Intended diff scope | Unit 05 Owns |
| Decision on every discrepancy | The fallback says "by this skill's own steps", since some skills have no template |
