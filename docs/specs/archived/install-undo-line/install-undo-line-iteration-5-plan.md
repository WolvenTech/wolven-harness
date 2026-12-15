---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 5 plan
description: Single-wave review-fix plan for PR #124 finding F8, warning about project files in a shared harness folder in both undo lines and the install guide.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 5 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-5-spec.md` (status `stable`)

## Structural gate

Confirmed: the 4 delta obligations (`I5-R1.1`, `I5-R1.2`, `I5-R1.3`, `I5-R2.1`) map 1:1 to 4 unique named proofs. All nine dimensions land, every `n/a` cites an unchanged surface, and no blocking decision is open.

## Finding → Unit map

Source review: GitHub PR #124 review at `1b74996`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F8 | Blocking | `site/install.md:75` | Removing a harness folder that also holds project files deletes them. The `uninstall` root cause is tracked in #125. | 01, 02 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Cancel clause, guide sentences, mirror, forms and tests (`F8`) | — | `site/install.md`, `src/setup/summary.ts`, both `harness-init` `SKILL.md` copies, `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | `inline` | [x] Both lines hold the clause; the guide sentences are in place; the copies match; the targeted tests pass (`proof-install-undo-line-iter5-cancel-copy`, `proof-install-undo-line-iter5-shared-folder-guide`, `proof-install-undo-line-iter5-template-sync-and-forms`) |
| 02 | **Wave 1 / ship gate and finding closeout** | 01 | the iteration 5 spec and plan | `inline` | [x] The six repo gates and the docs build exit 0; acceptance ticked; `F8` set to `fixed`; the wave committed atomically (`proof-install-undo-line-iter5-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 02 | The gates pass; tick acceptance, set `F8` to `fixed`, and commit the wave |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `01` → **02 STOP**

## Execution / resume section

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Wave 1 / ship gate and finding closeout (Iteration 5 Wave 1 complete) |
| Obligation / proof status | I5-R1.1–I5-R2.1 done: the six repo gates and `pnpm docs:build` exit 0, `pnpm test` 1,215/1,215; `F8` fixed |
| `HEAD` commit | `1b74996` before the wave commit |
| Intended diff scope | the Unit 01 Owns, the iteration 5 spec and plan |
| Decision on every discrepancy | The `uninstall` root cause is tracked in #125 (Human decision, 2026-12-15) |
