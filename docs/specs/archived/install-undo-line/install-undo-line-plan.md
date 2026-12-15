---
type: spec
title: Undo line in setup summary and harness-init closing — plan
description: Single-wave execution plan for adding the undo line to quietSummary and harness-init Step 6, regenerating known-forms.json, and passing all ship gates.
status: deprecated
---

# Undo line in setup summary and harness-init closing — plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-spec.md` (status `stable`)

## Structural gate

Confirmed: all 7 obligations (`R1.1`, `R1.2`, `R1.3`, `R2.1`, `R2.2`, `R2.3`, `R3.1`) map 1:1 to 7 unique named proofs (`proof-install-undo-line-quiet-summary-with-links`, `proof-install-undo-line-quiet-summary-no-links`, `proof-install-undo-line-quiet-summary-clean-copy`, `proof-install-undo-line-init-tracked-files`, `proof-install-undo-line-init-undo-lines`, `proof-install-undo-line-template-sync-and-forms`, `proof-install-undo-line-gates-pass`). All nine dimensions land cleanly with every `n/a` citing an unchanged surface from Surface walk, and zero unresolved blocking decisions remain.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Add undo line to `quietSummary` and update/add tests | — | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` | `spawn` | [x] `quietSummary` appends `To remove: run wolven-harness uninstall, or delete .wolven-harness/, .wolven-harness.json, and the links listed above.` when `bootstrap.created.length > 0` and `To remove: run wolven-harness uninstall, or delete .wolven-harness/ and .wolven-harness.json.` when `bootstrap.created.length === 0`, with zero backticks and no `linked` or `home` jargon; plain stdout snapshot updated and unit tests for both branches pass in `test/setup-quiet-install.test.ts` alongside unchanged `test/setup-quiet-output.test.ts` (`proof-install-undo-line-quiet-summary-with-links`, `proof-install-undo-line-quiet-summary-no-links`, `proof-install-undo-line-quiet-summary-clean-copy`) |
| 02 | Update `harness-init` Step 6 closing instructions, sync mirror, regenerate `known-forms.json`, and add skill tests | — | `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts` | `spawn` | [x] Step 6 part 1 requires listing every tracked file this run changed (or `"none"` if it touched no tracked files) while keeping all pinned three-part hand-back phrases and `Nothing starts without a yes` intact; Step 6 requires ending the closing message with the quiet-install or full-install undo line with no banned terms in double-quoted questions and no `lean` wording in Workflow; `.agents/skills/harness-init/SKILL.md` is byte-identical to the template; `pnpm gen:known-forms` appends the new hashes while keeping prior forms; `test/skill-harness-init.test.ts`, `test/quiet-install-copy.test.ts`, `test/skill-copies.test.ts`, and `test/known-forms.test.ts` pass (`proof-install-undo-line-init-tracked-files`, `proof-install-undo-line-init-undo-lines`, `proof-install-undo-line-template-sync-and-forms`) |
| 03 | **Wave 1 / ship gate** | 01, 02 | `docs/specs/archived/install-undo-line/install-undo-line-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-plan.md` | `inline` | [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` all exit 0; all Wave 1 acceptance checkboxes in `docs/specs/archived/install-undo-line/install-undo-line-spec.md` are ticked; Execution / resume section below is populated; wave is committed atomically (`proof-install-undo-line-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 03 | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` PASS; tick spec acceptance boxes, update plan resume section, and commit wave atomically |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `(01 ∥ 02)` → **03 STOP**

Units `01` and `02` are parallel-safe because their `Owns` sets are strictly disjoint (`src/setup/summary.ts` and `test/setup-quiet-install.test.ts` vs. `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, and `test/skill-harness-init.test.ts`). Unit `03` runs inline after both `01` and `02` complete to run the full ship gate, tick spec acceptance boxes, record the resume summary, and commit the wave atomically.

## Execution / resume section

### Unit 01 — Add undo line to `quietSummary` and update/add tests

| Field | Value |
|-------|-------|
| Unit identifier | 01 — Add undo line to `quietSummary` and update/add tests (Wave 1, parallel with 02) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-plan.md` |
| Obligation / proof status | R1.1, R1.2, R1.3 — done (32/32 targeted tests, `biome check`, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `49c7b37` |
| `git status` summary | dirty — Unit 01 Owns modified, pending wave commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts` |
| Decision on every discrepancy | none |

### Unit 02 — Update `harness-init` Step 6 closing instructions, sync mirror, regenerate `known-forms.json`, and add skill tests

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Update `harness-init` Step 6 closing instructions, sync mirror, regenerate `known-forms.json`, and add skill tests (Wave 1, parallel with 01) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-plan.md` |
| Obligation / proof status | R2.1, R2.2, R2.3 — done (49/49 targeted tests, `pnpm gen:known-forms`, `biome check`, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `49c7b37` |
| `git status` summary | dirty — Unit 02 Owns modified, pending wave commit |
| Intended diff scope | `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts` |
| Decision on every discrepancy | none |

### Unit 03 — Wave 1 / ship gate

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Wave 1 / ship gate (Wave 1 complete) |
| Spec/plan paths | `docs/specs/archived/install-undo-line/install-undo-line-spec.md` / `docs/specs/archived/install-undo-line/install-undo-line-plan.md` |
| Obligation / proof status | R1.1–R3.1 — done (`pnpm build`, `pnpm test` 1,202/1,202, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` L3 100%) |
| `HEAD` commit | `49c7b37` |
| `git status` summary | dirty — Wave 1 Owns + spec acceptance ticks + plan completion marks ready for atomic commit |
| Intended diff scope | `src/setup/summary.ts`, `test/setup-quiet-install.test.ts`, `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md`, `known-forms.json`, `test/skill-harness-init.test.ts`, `docs/specs/archived/install-undo-line/install-undo-line-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-plan.md` |
| Decision on every discrepancy | none |
