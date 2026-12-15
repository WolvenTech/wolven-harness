---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 1 plan
description: Single-wave review-fix execution plan for PR #124 findings F1 and F2 updating quietSummary, harness-init Step 6, known-forms.json, and tests.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 1 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` (status `stable`)

## Structural gate

Confirmed: all 5 delta obligations (`I1-R1.1`, `I1-R1.2`, `I1-R2.1`, `I1-R2.2`, `I1-R3.1`) map 1:1 to 5 unique named proofs (`proof-install-undo-line-iter1-quiet-summary-with-links`, `proof-install-undo-line-iter1-quiet-summary-rerun-no-links`, `proof-install-undo-line-iter1-init-undo-lines`, `proof-install-undo-line-iter1-template-sync-and-forms`, `proof-install-undo-line-iter1-gates-pass`). All nine dimensions land cleanly with every `n/a` citing an unchanged surface from Surface walk, and zero unresolved blocking decisions remain.

## Finding → Unit map

Source review: GitHub PR #124 `pullrequestreview-6338198187` at `d80ce43`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F1 | Blocking | `src/setup/summary.ts:228`, `templates/.agents/skills/harness-init/SKILL.md:348` | Manual undo directed users to delete `.wolven-harness/` wholesale without preserving local-only docs under `.wolven-harness/docs/` (including notes on a setup rerun and the session note Step 6 just saved) and omitted link cleanup when `bootstrap.created` is empty on a rerun. | 01, 02, 03 | fixed |
| F2 | Blocking | `src/setup/summary.ts:227`, `templates/.agents/skills/harness-init/SKILL.md:347` | Bare `wolven-harness uninstall` can include previously installed global skills outside the repo in its removal manifest, and confirmation deletes the whole manifest; quiet-install undo lines must tell users to check the manifest for global skills before confirming. | 01, 02, 03 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Update `quietSummary` undo lines and quiet-install tests (`F1`, `F2`) | — | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` | `spawn` | [x] `quietSummary` returns `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and the links listed above.` when `bootstrap.created.length > 0` and `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and any harness links.` when `bootstrap.created.length === 0`, as the sole and final entry of `notes` with zero backticks and zero `linked`/`home` jargon; plain stdout snapshot and unit tests for both branches (including a rerun case with an existing bootstrap link in `bootstrap.skipped` and empty `bootstrap.created`) pass in `test/setup-quiet-install.test.ts` alongside unchanged `test/setup-quiet-output.test.ts` (`proof-install-undo-line-iter1-quiet-summary-with-links`, `proof-install-undo-line-iter1-quiet-summary-rerun-no-links`) |
| 02 | Update `harness-init` Step 6 undo lines, sync mirror, regenerate `known-forms.json`, and update skill tests (`F1`, `F2`) | — | `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts` | `spawn` | [x] Step 6 in `templates/.agents/skills/harness-init/SKILL.md` ends with ``To remove: run `wolven-harness uninstall` (check the manifest for global skills before confirming), or move any docs to keep out of `.wolven-harness/docs/` first and delete `.wolven-harness/`, `.wolven-harness.json`, the harness symlinks, and the lines listed above.`` for a quiet install and `To remove: save any local docs you want to keep, revert the tracked files listed above, and delete the untracked harness files.` for a full install, preserving Step 6 part 1 tracked-files reporting, pinned three-part hand-back phrases, `Nothing starts without a yes`, zero banned terms in double-quoted questions, and zero `lean` wording in Workflow; `.agents/skills/harness-init/SKILL.md` is byte-identical to the template; `pnpm gen:known-forms` updates `known-forms.json` append-only; `test/skill-harness-init.test.ts`, `test/quiet-install-copy.test.ts`, `test/skill-copies.test.ts`, and `test/known-forms.test.ts` pass (`proof-install-undo-line-iter1-init-undo-lines`, `proof-install-undo-line-iter1-template-sync-and-forms`) |
| 03 | **Wave 1 / ship gate & finding closeout** | 01, 02 | `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md` | `inline` | [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` all exit 0; all Wave 1 acceptance checkboxes in `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` are ticked; Execution / resume section below is populated; every finding (`F1`, `F2`) in the Finding → Unit map is re-reported as `fixed`; wave is committed atomically (`proof-install-undo-line-iter1-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 03 | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` PASS; tick iteration-1 spec acceptance boxes, populate execution/resume section, re-report `F1` and `F2` as `fixed`, and commit wave atomically |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `(01 ∥ 02)` → **03 STOP**

Units `01` and `02` are parallel-safe because their `Owns` sets are strictly disjoint (`src/setup/summary.ts` and `test/setup-quiet-install.test.ts` vs. `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, and `test/skill-harness-init.test.ts`). Unit `03` runs inline after both `01` and `02` finish to execute the full ship gate, tick iteration-1 spec acceptance boxes, record the resume state, re-report `F1` and `F2` as `fixed`, and commit the wave atomically.

## Execution / resume section

### Unit 01 — Update `quietSummary` undo lines and quiet-install tests (`F1`, `F2`)

| Field | Value |
|-------|-------|
| Unit identifier | 01 — Update `quietSummary` undo lines and quiet-install tests (Iteration 1 Wave 1, parallel with 02) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md` |
| Obligation / proof status | I1-R1.1, I1-R1.2 — done (32/32 targeted tests, `biome check`, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `8520b2f` |
| `git status` summary | dirty — Unit 01 Owns modified, pending wave commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` |
| Decision on every discrepancy | none |

### Unit 02 — Update `harness-init` Step 6 undo lines, sync mirror, regenerate `known-forms.json`, and update skill tests (`F1`, `F2`)

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Update `harness-init` Step 6 undo lines, sync mirror, regenerate `known-forms.json`, and update skill tests (Iteration 1 Wave 1, parallel with 01) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md` |
| Obligation / proof status | I1-R2.1, I1-R2.2 — done (49/49 targeted tests, `pnpm gen:known-forms`, `biome check`, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `8520b2f` |
| `git status` summary | dirty — Unit 02 Owns modified, pending wave commit |
| Intended diff scope | `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts` |
| Decision on every discrepancy | none |

### Unit 03 — Wave 1 / ship gate & finding closeout

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Wave 1 / ship gate & finding closeout (Iteration 1 Wave 1 complete) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md` |
| Obligation / proof status | I1-R1.1–I1-R3.1 — done (`pnpm build`, `pnpm test` 1,211/1,211, `pnpm lint`, `pnpm validate` 64 claims, `pnpm comments`, `pnpm score` L3 100%; `F1`: fixed, `F2`: fixed) |
| `HEAD` commit | `8520b2f` |
| `git status` summary | dirty — Iteration 1 Wave 1 Owns + spec acceptance ticks + plan completion marks ready for atomic commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts`, `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts`, `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md` |
| Decision on every discrepancy | none |
