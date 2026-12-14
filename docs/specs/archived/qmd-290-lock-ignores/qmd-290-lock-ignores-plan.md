---
type: spec
title: QMD 2.9.0 lock-file ignores plan
description: Work units that ignore the QMD 2.9.0 lock files and document 2.9.0 as the tested QMD CLI.
status: deprecated
---

# QMD 2.9.0 lock-file ignores plan

## Structural gate

Every obligation in `docs/specs/archived/qmd-290-lock-ignores/qmd-290-lock-ignores-spec.md` (R1.1, R1.2, R2.1) pairs with one named proof (`proof-qmd-290-lock-ignores-rules`, `proof-qmd-290-lock-ignores-setup`, `proof-qmd-290-lock-ignores-guide`). No gaps.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Ignore the lock files in this repo and in setup's template, proved by the setup test | — | `.qmd/.gitignore`<br>`templates/.qmd/gitignore`<br>`test/setup-qmd-ignore.test.ts`<br>`known-forms.json` (regenerated with `pnpm gen:known-forms`) | `inline` | [x] `git check-ignore` ignores each lock file and companion here, not `.qmd/index.yml`; `pnpm test` passes (`proof-qmd-290-lock-ignores-rules`, `proof-qmd-290-lock-ignores-setup`) |
| 02 | Name 2.9.0 as the tested CLI in the search guide | — | `site/search.md` | `inline` | [x] The guide names 2.9.0 and the lock files, and keeps the bootstrap and live-file read; `pnpm docs:build` exits 0 (`proof-qmd-290-lock-ignores-guide`) |
| 03 | Wave 1 closeout | 01, 02 | `docs/specs/archived/qmd-290-lock-ignores/` | `inline` | [x] `pnpm build && pnpm validate`, `pnpm test`, `pnpm lint` and `pnpm comments` exit 0; spec boxes ticked (`proof-qmd-290-lock-ignores-spec-obligations`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | Unit 03 | `pnpm test && pnpm lint && pnpm validate` exit 0 |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| — | none | — | — | — | — |

## Frontier order

**Wave 1:** 01, 02 → **03 STOP**
