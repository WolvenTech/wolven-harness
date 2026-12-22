---
type: spec
title: Silent score — plan
description: Orders the silent-score work into three parallel builders, one wiring unit and one gate.
status: stable
---

# Silent score — plan

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Native score and leaked-key warning | — | `src/doctor/**`, `test/doctor*.test.ts` | spawn | R4 to R7 tests pass |
| 02 | Remove scoring from setup | — | `src/setup/**`, `templates/.harness-score.json`, `.harness-score.json`, setup, package-manager, comments-install and uninstall tests | spawn | R1 and R3 tests pass |
| 03 | Remove scoring from skills, repo config and docs | — | `templates/WOLVEN.md`, `templates/.agents/skills/harness-*/**`, `.agents/skills/harness-*/**`, `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `site/**`, `.github/workflows/ci.yml`, `package.json`, `pnpm-lock.yaml`, skill, note and pr-gate tests | spawn | R2 tests pass; the guide builds |
| 04 | Contract record, deferrals, known forms | 01, 02, 03 | `docs/adrs/**`, `docs/deferrals/**`, `known-forms.json` | inline | `pnpm validate` exits 0 |
| 05 | Gate | 04 | — | inline | R8 grep is clean and every gate command exits 0 |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | 03 | Each builder shows passing output for its own tests |
| **2** | 05 | The full gate |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| U-contract | Confirm the contract record and the waiver | Human | Merge | Resolved: the Human confirmed both on 2026-12-22 | 04 |

## Frontier order

01, 02 and 03 run in parallel on disjoint paths. 04 and 05 follow in order.
