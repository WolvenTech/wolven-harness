---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 6 plan
description: Single-wave review-fix plan for PR #124 finding F9, sending a shared harness folder to an agent-led removal plan in both undo lines and the install guide.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 6 plan

**Spec:** `docs/specs/archived/install-undo-line/install-undo-line-iteration-6-spec.md` (status `stable`)

## Structural gate

Confirmed: the 5 delta obligations (`I6-R1.1`, `I6-R1.2`, `I6-R1.3`, `I6-R1.4`, `I6-R2.1`) map 1:1 to 5 unique named proofs. All nine dimensions land, every `n/a` cites an unchanged surface, and no blocking decision is open.

## Finding → Unit map

Source review: GitHub PR #124 review at `98ec0f4`.

| Finding | Severity | Location | Summary | Units | Status |
|---------|----------|----------|---------|-------|--------|
| F9 | Blocking | `src/setup/summary.ts:228`, `site/install.md:65`, Step 6 | The uninstall list names only `.agents`, so the cancel clause misses project files inside it, and the guide named `.agents/` as safe to remove whole. | 01, 02 | fixed |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Agent-led route in both lines and the guide, mirror, forms and tests (`F9`) | — | `site/install.md`, `src/setup/summary.ts`, both `harness-init` `SKILL.md` copies, `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | `inline` | [x] Both lines and the guide hold the route; the copies match; the targeted tests pass (`proof-install-undo-line-iter6-agent-route-copy`, `proof-install-undo-line-iter6-shared-folder-guide`, `proof-install-undo-line-iter6-shared-folder-cli`, `proof-install-undo-line-iter6-template-sync-and-forms`) |
| 02 | **Wave 1 / ship gate and finding closeout** | 01 | the iteration 6 spec and plan | `inline` | [x] The six repo gates and the docs build exit 0; acceptance ticked; `F9` set to `fixed`; the wave committed atomically (`proof-install-undo-line-iter6-gates-pass`) |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1 (Ship)** | Unit 02 | The gates pass; tick acceptance, set `F9` to `fixed`, and commit the wave |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|

None.

## Frontier order

**Wave 1:** `01` → **02 STOP**

## Execution / resume section

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Wave 1 / ship gate and finding closeout (Iteration 6 Wave 1 complete) |
| Obligation / proof status | I6-R1.1–I6-R2.1 done: the six repo gates and `pnpm docs:build` exit 0, `pnpm test` 1,222/1,222; `F9` fixed |
| `HEAD` commit | `98ec0f4` before the wave commit |
| Intended diff scope | the Unit 01 Owns, the iteration 6 spec and plan |
| Decision on every discrepancy | Further shared-folder edge cases go to #125 (Human decision, 2026-12-15) |
