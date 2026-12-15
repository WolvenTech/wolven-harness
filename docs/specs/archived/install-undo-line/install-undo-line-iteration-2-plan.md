---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 2 plan
description: Single-wave review-fix plan for PR #124 finding F3, covering harness links from earlier runs in the quiet setup undo copy and proving the two-run path.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 2 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-2-spec.md` (status `stable`)

## Structural gate

Confirmed: the 4 delta obligations (`I2-R1.1`, `I2-R1.2`, `I2-R1.3`, `I2-R2.1`) map 1:1 to 4 unique named proofs. All nine dimensions land, every `n/a` cites an unchanged surface, and no blocking decision is open.

## Finding → Unit map

Source review: GitHub PR #124 `pullrequestreview-6338334667` at `ed92cf3`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F3 | Blocking | `src/setup/summary.ts:227` | A rerun that adds a runtime lists only the new link, so following the undo copy leaves the earlier `.claude/skills/harness-init` link dangling; the `quietNextSteps` removal step has the same gap. | 01, 02 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Cover earlier-run links in the undo copy, drop the duplicate removal step, and prove the two-run path (`F3`) | — | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` | `inline` | [x] `quietSummary` links-created branch returns the iteration 2 undo line; `quietNextSteps` has no `To drop the harness instead` step; the snapshot, unit tests, and the new `claude` then `claude,codex` CLI test pass (`proof-install-undo-line-iter2-links-created-copy`, `proof-install-undo-line-iter2-single-removal-step`, `proof-install-undo-line-iter2-two-run-cli`) |
| 02 | **Wave 1 / ship gate and finding closeout** | 01 | `docs/specs/archived/install-undo-line/install-undo-line-iteration-2-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-iteration-2-plan.md` | `inline` | [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` all exit 0; spec acceptance boxes ticked; `F3` set to `fixed`; the wave committed atomically (`proof-install-undo-line-iter2-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 02 | The six repo gates pass; tick the spec acceptance boxes, set `F3` to `fixed`, and commit the wave |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `01` → **02 STOP**

Unit `01` is one small copy and test change in two files, so it runs inline; a subagent would cost more context than the edit.

## Execution / resume section

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Wave 1 / ship gate and finding closeout (Iteration 2 Wave 1 complete) |
| Obligation / proof status | I2-R1.1–I2-R2.1 done: `pnpm build`, `pnpm test` 1,212/1,212, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` all exit 0; `F3` fixed |
| `HEAD` commit | `ed92cf3` before the wave commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts`, the iteration 2 spec and plan |
| Decision on every discrepancy | none |
