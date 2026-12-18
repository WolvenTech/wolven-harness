---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 3 plan
description: Single-wave review-fix plan for PR #124 findings F4 and F5, pointing both closings at the uninstall command and the install guide's hand-removal steps.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 3 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-3-spec.md` (status `stable`)

## Structural gate

Confirmed: the 5 delta obligations (`I3-R1.1`, `I3-R1.2`, `I3-R2.1`, `I3-R2.2`, `I3-R3.1`) map 1:1 to 5 unique named proofs. All nine dimensions land, every `n/a` cites an unchanged surface, and no blocking decision is open.

## Finding → Unit map

Source review: GitHub PR #124 review at `00b8a3c`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F4 | Blocking | `src/setup/summary.ts:227` | The undo line names `.wolven-harness/` even when the config sets another home. | 01, 03 | fixed |
| F5 | Blocking | `src/setup/summary.ts:228`, Step 6 | The manual steps save only docs, so edited skills and rules are deleted. | 01, 02, 03 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | One setup undo line and the custom-home CLI test (`F4`, `F5`) | — | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` | `inline` | [x] `quietSummary` returns the spec's section 1 line in both branches; the snapshot, unit tests, and the `.client-harness` first-run and rerun CLI test pass (`proof-install-undo-line-iter3-setup-line`, `proof-install-undo-line-iter3-custom-home-cli`) |
| 02 | Step 6 undo lines, mirror, `known-forms.json`, skill test (`F5`) | — | `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts` | `inline` | [x] Step 6 holds the spec's section 2 lines; the copies match; `pnpm gen:known-forms` appends; `test/skill-harness-init.test.ts`, `test/quiet-install-copy.test.ts`, `test/skill-copies.test.ts`, `test/known-forms.test.ts` pass (`proof-install-undo-line-iter3-init-lines`, `proof-install-undo-line-iter3-template-sync-and-forms`) |
| 03 | **Wave 1 / ship gate and finding closeout** | 01, 02 | the iteration 3 spec and plan | `inline` | [x] The six repo gates exit 0; acceptance boxes ticked; `F4` and `F5` set to `fixed`; the wave committed atomically (`proof-install-undo-line-iter3-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 03 | The six repo gates pass; tick acceptance, set `F4` and `F5` to `fixed`, and commit the wave |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `01` → `02` → **03 STOP**

Both units are short copy and test edits, so they run inline in order.

## Execution / resume section

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Wave 1 / ship gate and finding closeout (Iteration 3 Wave 1 complete) |
| Obligation / proof status | I3-R1.1–I3-R3.1 done: `pnpm build`, `pnpm test` 1,213/1,213, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` all exit 0; `F4` and `F5` fixed |
| `HEAD` commit | `00b8a3c` before the wave commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts`, both `harness-init` `SKILL.md` copies, `known-forms.json`, `test/skill-harness-init.test.ts`, the iteration 3 spec and plan |
| Decision on every discrepancy | The Human chose the uninstall command plus the guide link over an inline recipe (2026-12-14) |
