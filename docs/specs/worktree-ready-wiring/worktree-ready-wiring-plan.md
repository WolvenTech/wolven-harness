---
type: spec
title: Worktree-ready harness wiring — plan
description: Ordered work units for the worktree-ready-wiring spec, in four waves, with the new ADR promoted and ADR-007 superseded in the last wave.
status: stable
---

# Worktree-ready harness wiring — plan

**Spec:** `docs/specs/worktree-ready-wiring/worktree-ready-wiring-spec.md`
(status `stable`).

## Structural gate

Every spec obligation, R1.1 through R4.2, names one proof, and every
acceptance box pairs with one obligation. The gate passes.

One change from the spec's wave order, decided by the Human on 2026-12-02:
the superseding ADR (the draft `worktree-wiring-contract` ADR under `docs/adrs/`)
is promoted at the end, in its own wave 4, not before wave 2. The cost:
`test/contract.test.ts` reads ADR-007, so from the first new code in wave 2
until unit 14 its two code-list cases are red. They are the only allowed
failures, and the work merges as one branch, so `main` stays green.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Guarded SessionStart command | — | `templates/.agents/skills/harness-init/references/layout.md`, `.agents/skills/harness-init/references/layout.md`, `test/harness-init-layout.test.ts` | `inline` | [x] The documented SessionStart command runs the parity script when it exists and prints nothing for a complete folder, and with the home missing prints one `systemMessage`, empty stderr, exit 0; `proof-wtr-parity-present` and `proof-wtr-parity-missing` pass. The missing case is already on this branch; this unit adds the present case and the stderr assertion. |
| 02 | Guarded secret-guard command, quiet and full | 01 | both `layout.md` copies, `src/setup/runtimes.ts`, `test/setup-hook-wiring.test.ts`, `test/harness-init-layout.test.ts` | `inline` | [x] Both guard commands run the guard as today when it exists and keep `\|\| exit 2`; with the script missing they exit 2 with a stderr reason naming the missing folder and no stack trace; `proof-wtr-guard-present` and `proof-wtr-guard-missing` pass for both commands. |
| 03 | Hooks README and template forms in step | 02 | `templates/.agents/hooks/README.md`, `known-forms.json`, `test/harness-init-layout.test.ts` | `inline` | [x] The README states both missing-home behaviors, the two `layout.md` copies are byte-identical, and `pnpm gen:known-forms` leaves no diff; `proof-wtr-docs-in-step` passes. |
| 04 | **Wave 1 gate** | 01, 02, 03 | — | `inline` | [x] `pnpm test`, `pnpm build && pnpm validate` exit 0. |
| 05 | `validate` worktree rules: scaffold and untracked hooks | 04 | `src/validate/worktree.ts` (new), `src/validate/index.ts`, `test/validate-worktree.test.ts` (new) | `spawn` | [x] `validate` runs worktree rules only when Claude Code is wired; a fixture with untracked hook scripts fails with `worktree-hooks-untracked` naming the folder, a tracked one passes; `proof-wtr-rule-untracked` passes. |
| 06 | `.worktreeinclude` drift rule | 05 | `src/validate/worktree.ts`, `test/validate-worktree.test.ts` | `inline` | [x] A listed path that is not gitignored, and an entry point on disk that is not listed, each raise `worktreeinclude-drift` naming the path; a CI checkout with ignored absent paths passes; `proof-wtr-rule-include` passes. |
| 07 | Hook command rules | 06 | `src/validate/worktree.ts`, `test/validate-worktree.test.ts` | `inline` | [x] Old unguarded commands raise `hook-command-unguarded` with the guarded form, a command naming a removed script raises `hook-target-missing`, an absent settings file is skipped and broken JSON is one finding; `proof-wtr-rule-unguarded`, `proof-wtr-rule-dangling` and `proof-wtr-rule-absent-settings` pass. |
| 08 | Drop the hooks row from `.worktreeinclude` | 04 | both `layout.md` copies, `known-forms.json`, `test/harness-init-layout.test.ts` | `inline` | [x] The `.worktreeinclude` row no longer lists `.wolven-harness/.agents/hooks/` and the copies match; `pnpm gen:known-forms` leaves no diff; `proof-wtr-include-row` passes. |
| 09 | **Wave 2 gate** | 05, 06, 07, 08 | `test/comments-install.test.ts`, `test/full-install-route.test.ts`, `src/setup/runtimes.ts` (ownership extension below) | `inline` | [x] `pnpm test` exits 0 except the two `test/contract.test.ts` code-list cases, which fail only on the four new `validate` codes; `pnpm build && pnpm validate` exit 0. |
| 10 | `doctor-hook-unguarded` finding | 09 | `src/doctor/runtime-checks.ts`, `src/doctor/report.ts`, `test/doctor-runtime.test.ts` | `spawn` | [ ] `doctor` on a fixture with old hook commands reports one `doctor-hook-unguarded` error per command, naming file and command, and none for guarded commands; `proof-wtr-doctor-finding` passes. |
| 11 | `harness-doctor` repair | 10 | `templates/.agents/skills/harness-doctor/SKILL.md`, `.agents/skills/harness-doctor/SKILL.md`, `known-forms.json`, a skill contract test | `inline` | [ ] The skill offers one approval per finding, replaces only that command on Yes, leaves the file unchanged on No and keeps the finding failing in the closing summary; copies match; `proof-wtr-doctor-repair` passes. |
| 12 | Guide pages | 11 | `site/commands.md` and the page that lists hook wiring | `inline` | [ ] The guide lists the four `validate` codes and the `doctor` code with their meaning, and describes the missing-home behavior; `pnpm docs:build` exits 0. |
| 13 | **Wave 3 gate** | 10, 11, 12 | — | `inline` | [ ] `pnpm test` exits 0 except the two contract cases, now failing only on the five new codes; `pnpm build && pnpm validate`, `pnpm lint` and `pnpm comments` exit 0. |
| 14 | Promote the new ADR, supersede ADR-007 | 13 | the draft `worktree-wiring-contract` ADR, `docs/adrs/adr-007-quiet-install-contract.md`, `test/contract.test.ts`, every file outside `docs/adrs/` and `archived/` that claims ADR-007 | `inline` | [ ] Only after the Human confirms: the new ADR is `stable`, every ADR-007 claim points to the new ADR, `test/contract.test.ts` reads the new ADR, and ADR-007 is `deprecated` with `superseded_by` naming it; the contract cases pass. |
| 15 | **Ship gate** | 14 | — | `inline` | [ ] `pnpm test`, `pnpm build && pnpm validate`, `pnpm lint`, `pnpm comments` and `pnpm docs:build` all exit 0 with no allowed failures; every spec acceptance box is ticked. The commit that lands the new `validate` errors carries a `BREAKING CHANGE:` footer naming them. |

### Unit 09 ownership extension

The Wave 2 gate exposed two full-install fixtures with untracked hooks and
Claude literals outside the runtime registry. Wave 2 owns the two fixture
updates to commit their installed hooks and the registry fields that
`src/validate/worktree.ts` reads. The four finding codes and the registry
contract test stay as specified.

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | 04 | Wave 1 proofs pass; `pnpm test` and `harness:validate` exit 0 — abort before wave 2 on failure |
| **2** | 09 | Wave 2 proofs pass; only the two named contract cases fail; `harness:validate` exit 0 — abort before wave 3 on failure |
| **3** | 13 | Wave 3 proofs pass; only the two named contract cases fail; `harness:validate`, lint and comments exit 0 — abort before wave 4 on failure |
| **Ship** | 15 | Full suite green with the new ADR `stable`; `harness:validate` exit 0 — before handing off |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| `U-new-adr-confirm` | Confirm the new ADR as written so it can be promoted | Human | Blocks unit 14 | *(empty until decided)* | 14 |

## Frontier order

Frontier now: **01**. Units 01 → 02 → 03 run in order because they share
`layout.md`. Unit 08 also edits `layout.md`, so it runs after 04, before or
after 05. Unit 05 and unit 08 can run in parallel; 06 and 07 follow 05 in
order, because they share `src/validate/worktree.ts`. Wave 3 runs 10 → 11
→ 12. Unit 14 waits on `U-new-adr-confirm`.

## Execution / resume section

### Unit 09 — Wave 2 gate

| Field | Value |
|-------|-------|
| Unit identifier | 09 — **Wave 2 gate** |
| Spec/plan paths | `docs/specs/worktree-ready-wiring/worktree-ready-wiring-spec.md` / `docs/specs/worktree-ready-wiring/worktree-ready-wiring-plan.md` |
| Obligation / proof status | Wave 2 gate — done. Only the expected validate code-list case failed. Build, validation and comments passed. |
| HEAD commit | `c392ccf` |
| Git status summary | M .agents/skills/harness-init/references/layout.md; M docs/specs/worktree-ready-wiring/worktree-ready-wiring-plan.md; M known-forms.json; M src/validate/index.ts; M templates/.agents/skills/harness-init/references/layout.md; M test/harness-init-layout.test.ts; ?? .qmd/.qmd-embed.lock.sqlite; ?? .qmd/index.yml.lock.sqlite; ?? draft ADR under docs/adrs/; ?? docs/prds/worktree-ready-wiring/; ?? docs/specs/worktree-ready-wiring/worktree-ready-wiring-spec.md; ?? src/validate/worktree.ts; ?? test/validate-worktree.test.ts |
| Intended diff scope | Wave 2 units 05–08 and the three paths in the unit 09 ownership extension. |
| Decision on every discrepancy | Commit installed hooks in the existing fixtures and source Claude paths from the runtime registry. Preserve the fixture assertions and registry contract. |
