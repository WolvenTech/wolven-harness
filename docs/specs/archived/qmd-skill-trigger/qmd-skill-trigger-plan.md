---
type: spec
title: QMD skill trigger and structured query guidance — plan
description: Single-wave work-unit plan to update the QMD skill description and QMD-first rule, regenerate known-forms.json, add contract and upgrade-drift tests, and run the ship gate.
status: deprecated
---

# QMD skill trigger and structured query guidance — plan

**Spec:** `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` (status `deprecated`)

## Structural gate

Confirmed (`proof-qmd-skill-trigger-spec-obligations`): every obligation in `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` maps 1:1 to a unique named proof:

- R1.1 → `proof-qmd-skill-trigger-description`
- R1.2 → `proof-qmd-skill-trigger-skill-parity`
- R2.1 → `proof-qmd-skill-trigger-rule-guidance`
- R2.2 → `proof-qmd-skill-trigger-rule-parity`
- R2.3 → `proof-qmd-skill-trigger-rule-invariants`
- R3.1 → `proof-qmd-skill-trigger-known-forms`
- R3.2 → `proof-qmd-skill-trigger-upgrade-drift`
- R4.1 → `proof-qmd-skill-trigger-repo-gates`

All nine dimensions are landed, every `n/a` cites an unchanged surface, and no unresolved blockers remain.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Update `qmd` skill description, `qmd-first` rule guidance, mirrors, and skill contract tests | — | `templates/.agents/skills/qmd/SKILL.md`<br>`.agents/skills/qmd/SKILL.md`<br>`AGENTS.md`<br>`templates/.agents/rules/qmd-first.md`<br>`.agents/rules/qmd-first.md`<br>`.cursor/rules/wolven-qmd-first.mdc`<br>`test/skill-qmd.test.ts` | `spawn` | [x] `templates/.agents/skills/qmd/SKILL.md` and `.agents/skills/qmd/SKILL.md` byte-match with the exact proactive `description` (no `\|`) and `AGENTS.md` Skills table `qmd` row matches it; `templates/.agents/rules/qmd-first.md`, `.agents/rules/qmd-first.md`, and `.cursor/rules/wolven-qmd-first.mdc` carry the explicit first-search `qmd` skill-load directive and one worked structured `qmd query` example (`intent:`, `lex:`, `vec:`, `hyde:`) under `## Then`, item 1 with zero unmapped bare `docs/` paths; `pnpm exec tsx --test test/skill-qmd.test.ts test/quiet-install-qmd.test.ts test/rules-frontmatter.test.ts test/doctor-runtime.test.ts test/skill-qmd-empty-index.test.ts` exits 0 (`proof-qmd-skill-trigger-description`, `proof-qmd-skill-trigger-skill-parity`, `proof-qmd-skill-trigger-rule-guidance`, `proof-qmd-skill-trigger-rule-parity`, `proof-qmd-skill-trigger-rule-invariants`). |
| 02 | Regenerate `known-forms.json` and add upgrade-drift tests | 01 | `known-forms.json`<br>`test/doctor-drift.test.ts` | `spawn` | [x] `pnpm gen:known-forms` updates `known-forms.json` append-only (retaining every prior hash and adding the new full and quiet-mapped forms for `.agents/skills/qmd/SKILL.md` and `.agents/rules/qmd-first.md`); `pnpm exec tsx --test test/doctor-drift.test.ts` exits 0 proving prior forms classify as `doctor-drift-stale` (not `doctor-drift-edited`), locally edited copies classify as `doctor-drift-edited`, and refreshed copies report zero drift (`proof-qmd-skill-trigger-known-forms`, `proof-qmd-skill-trigger-upgrade-drift`). |
| 03 | **Wave 1 / ship gate** — full verification, spec acceptance tick, resume update, and atomic commit | 02 | `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md`<br>`docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` | `inline` | [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` exits 0; all Wave 1 acceptance checkboxes in `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` are ticked; the execution/resume section in `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` is refreshed; and the completed wave is committed atomically (`proof-qmd-skill-trigger-repo-gates`, `proof-qmd-skill-trigger-spec-obligations`). |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | Unit 03 | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` PASS (exit 0); spec acceptance boxes ticked and plan resume section refreshed — ready for PR |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| None | — | — | Non-blocking | All decisions settled; optional skill-chaining refused under pragmatic-guard | — |

## Frontier order

`01 → 02 → 03 STOP`

Wave 1 runs sequentially: Unit 01 lands the template, mirror, and rule edits plus contract tests; Unit 02 regenerates `known-forms.json` against the updated templates and locks upgrade-drift coverage in `test/doctor-drift.test.ts`; Unit 03 runs the full repository ship gate, ticks spec acceptance checkboxes, updates the plan resume section, and commits atomically.

## Execution / resume section

### Unit 01 — Update `qmd` skill description, `qmd-first` rule guidance, mirrors, and skill contract tests

| Field | Value |
|-------|-------|
| Unit identifier | 01 — Update `qmd` skill description, `qmd-first` rule guidance, mirrors, and skill contract tests (Wave 1) |
| Spec/plan paths | `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` / `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` |
| Obligation / proof status | R1.1, R1.2, R2.1, R2.2, R2.3 — done (40/40 targeted tests, 53/53 expanded tests, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `ef480ee` |
| `git status` summary | dirty — Unit 01 Owns modified, pending wave commit |
| Intended diff scope | `templates/.agents/skills/qmd/SKILL.md`, `.agents/skills/qmd/SKILL.md`, `AGENTS.md`, `templates/.agents/rules/qmd-first.md`, `.agents/rules/qmd-first.md`, `.cursor/rules/wolven-qmd-first.mdc`, `test/skill-qmd.test.ts` |
| Decision on every discrepancy | none |

### Unit 02 — Regenerate `known-forms.json` and add upgrade-drift tests

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Regenerate `known-forms.json` and add upgrade-drift tests (Wave 1) |
| Spec/plan paths | `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` / `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` |
| Obligation / proof status | R3.1, R3.2 — done (`pnpm gen:known-forms`, 20/20 `known-forms` + `doctor-drift` tests, `comments: ok`, `validate: ok`) |
| `HEAD` commit | `ef480ee` |
| `git status` summary | dirty — Wave 1 Owns modified, pending wave commit |
| Intended diff scope | `known-forms.json`, `test/doctor-drift.test.ts` |
| Decision on every discrepancy | none |

### Unit 03 — Wave 1 / ship gate

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Wave 1 / ship gate (Wave 1 complete) |
| Spec/plan paths | `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md` / `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` |
| Obligation / proof status | R1.1–R4.1 — done (`pnpm build`, `pnpm test` 1,203/1,203, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` L3 100%) |
| `HEAD` commit | `ef480ee` |
| `git status` summary | dirty — Wave 1 Owns + spec acceptance ticks + plan completion marks ready for atomic commit |
| Intended diff scope | `templates/.agents/skills/qmd/SKILL.md`, `.agents/skills/qmd/SKILL.md`, `AGENTS.md`, `templates/.agents/rules/qmd-first.md`, `.agents/rules/qmd-first.md`, `.cursor/rules/wolven-qmd-first.mdc`, `known-forms.json`, `test/skill-qmd.test.ts`, `test/doctor-drift.test.ts`, `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-spec.md`, `docs/specs/archived/qmd-skill-trigger/qmd-skill-trigger-plan.md` |
| Decision on every discrepancy | none |
