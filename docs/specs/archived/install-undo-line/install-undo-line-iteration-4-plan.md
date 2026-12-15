---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 4 plan
description: Single-wave review-fix plan for PR #124 findings F6 and F7, fixing the install guide's removal steps for a custom harness folder and naming edited rules in both undo lines.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 4 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-4-spec.md` (status `stable`)

## Structural gate

Confirmed: the 4 delta obligations (`I4-R1.1`, `I4-R1.2`, `I4-R1.3`, `I4-R2.1`) map 1:1 to 4 unique named proofs. All nine dimensions land, every `n/a` cites an unchanged surface, and no blocking decision is open.

## Finding → Unit map

Source review: GitHub PR #124 review at `8c2dd13`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F6 | Blocking | `src/setup/summary.ts:228` via `site/install.md` | The linked guide names `.wolven-harness/` and never reads `harnessHome`. | 01, 03 | fixed |
| F7 | Blocking | `src/setup/summary.ts:228`, Step 6 | `uninstall` removes edited rules too, but both lines warn only about skills. | 01, 02, 03 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Guide steps, setup line, and their tests (`F6`, `F7`) | — | `site/install.md`, `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` | `inline` | [x] The guide opens "Remove it by hand" with the `harnessHome` step and its uninstall paragraph names skills and rules; `QUIET_UNDO_LINE` names rules; `test/setup-quiet-install.test.ts` passes (`proof-install-undo-line-iter4-guide`, `proof-install-undo-line-iter4-rules-copy`) |
| 02 | Step 6 line, mirror, `known-forms.json`, skill test (`F7`) | — | both `harness-init` `SKILL.md` copies, `known-forms.json`, `test/skill-harness-init.test.ts` | `inline` | [x] The Step 6 quiet line names rules; the copies match; `pnpm gen:known-forms` appends; the skill, copy and forms tests pass (`proof-install-undo-line-iter4-rules-copy`, `proof-install-undo-line-iter4-template-sync-and-forms`) |
| 03 | **Wave 1 / ship gate and finding closeout** | 01, 02 | the iteration 4 spec and plan | `inline` | [x] The six repo gates exit 0; acceptance ticked; `F6` and `F7` set to `fixed`; the wave committed atomically (`proof-install-undo-line-iter4-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 03 | The six repo gates pass; tick acceptance, set `F6` and `F7` to `fixed`, and commit the wave |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `01` → `02` → **03 STOP**

Both units are short text and test edits, so they run inline in order.

## Execution / resume section

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Wave 1 / ship gate and finding closeout (Iteration 4 Wave 1 complete) |
| Obligation / proof status | I4-R1.1–I4-R2.1 done: `pnpm build`, `pnpm test` 1,214/1,214, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score`, and `pnpm docs:build` all exit 0; `F6` and `F7` fixed |
| `HEAD` commit | `8c2dd13` before the wave commit |
| Intended diff scope | `site/install.md`, `src/setup/summary.ts`, `test/setup-quiet-install.test.ts`, both `harness-init` `SKILL.md` copies, `known-forms.json`, `test/skill-harness-init.test.ts`, the iteration 4 spec and plan |
| Decision on every discrepancy | none |
