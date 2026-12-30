---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 1
description: Review-fix delta for PR #124 updating quietSummary and harness-init Step 6 undo lines to warn about checking the uninstall manifest for global skills, preserving local docs, and cleaning up existing harness links on reruns.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 1

**Source:** GitHub PR #124 review `pullrequestreview-6338198187` (commit `d80ce43`), delta against `docs/specs/archived/install-undo-line/install-undo-line-spec.md` (status `stable`)
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-1-plan.md`) → `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter1-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `docs/specs/archived/install-undo-line/install-undo-line-spec.md` | yes (`status: stable`) | Base spec implemented in PR #124; remains unchanged. This iteration freezes only the review-fix delta. |
| `src/setup/summary.ts` | yes | `quietSummary()` (lines 224–239) returns `notes: [undoLine]`; updated in both `bootstrap.created` branches to address `F1` and `F2`. `buildSummary()` and `quietNextSteps()` stay unchanged. |
| `src/setup/ui.ts` | yes | `plainUi` and `clackUi` render `summary.notes` as `• <line>` at the bottom of the closing summary; unchanged. |
| `src/setup/index.ts` | yes | Calls `quietSummary()` and defines `outsideSummary()`; unchanged. |
| `src/uninstall/**` | yes | `wolven-harness uninstall` builds a removal manifest that can include previously installed global skills outside the repo, and confirms the whole manifest at once; behavior unchanged, addressed in copy (`F2`). |
| `templates/.agents/skills/harness-init/SKILL.md` | yes | Step 6 closing hand-back (lines 333–351) holds the quiet-install and full-install undo lines; updated to address `F1` and `F2` while keeping tracked-files reporting and pinned hand-back phrases intact. |
| `.agents/skills/harness-init/SKILL.md` | yes | Repo mirror of `templates/.agents/skills/harness-init/SKILL.md`; must stay byte-identical. |
| `known-forms.json`, `scripts/known-forms.mjs` | yes | Append-only template hash table regenerated via `pnpm gen:known-forms` so prior `harness-init/SKILL.md` forms remain recognized as stale (pre-0.6 quiet-install contract). |
| `test/setup-quiet-install.test.ts` | yes | Pins plain stdout snapshot of quiet `setup` and unit-tests both `quietSummary` branches; updated for new copy and explicit rerun coverage (`bootstrap.skipped` non-empty, `bootstrap.created` empty). |
| `test/setup-quiet-output.test.ts` | yes | Guards zero backticks across quiet `setup` stdout/stderr; unchanged regression guard. |
| `test/skill-harness-init.test.ts` | yes | Pins Step 6 three-part hand-back, tracked-files reporting, and undo lines; updated for revised quiet and full undo lines while preserving existing hand-back and Workflow assertions. |
| `test/quiet-install-copy.test.ts` | yes | Guards against banned terms in double-quoted questions across `harness-init`; unchanged regression guard. |
| `test/skill-copies.test.ts` | yes | Guards byte parity between `templates/.agents/skills/**` and `.agents/skills/**`; unchanged regression guard. |
| `test/known-forms.test.ts` | yes | Guards that `known-forms.json` matches `pnpm gen:known-forms` and retains prior forms; unchanged regression guard. |
| Pre-0.6 quiet-install ADR | yes (stable at delivery) | The pre-0.6 quiet-install contract establishes that human-readable messages and skill text are outside the breaking CLI contract and governs append-only `known-forms.json` updates. |

## Surface walk

- **In scope:**
  - `src/setup/summary.ts` (`quietSummary` undo-line strings only)
  - `test/setup-quiet-install.test.ts` (snapshot + `quietSummary` branch and rerun tests)
  - `templates/.agents/skills/harness-init/SKILL.md` and `.agents/skills/harness-init/SKILL.md` (Step 6 quiet-install and full-install undo lines only)
  - `known-forms.json` (regenerated append-only via `pnpm gen:known-forms`)
  - `test/skill-harness-init.test.ts` (updated Step 6 undo-line assertions)
- **Out of mutate scope (unchanged):**
  - `docs/specs/archived/install-undo-line/install-undo-line-spec.md` and `docs/specs/archived/install-undo-line/install-undo-line-plan.md`
  - `src/setup/summary.ts` functions `buildSummary` and `quietNextSteps`
  - `src/setup/index.ts` (`outsideSummary`, `nextSteps`, `outsideNextSteps`, `runSetup`)
  - `src/setup/ui.ts` (`plainUi`, `clackUi`)
  - `src/uninstall/**` (`wolven-harness uninstall` command and manifest logic)
  - `site/**` (VitePress docs)
  - `templates/.agents/skills/harness-init/references/**`
  - `test/setup-quiet-output.test.ts`, `test/quiet-install-copy.test.ts`, `test/skill-copies.test.ts`, `test/known-forms.test.ts`

## Design

### Review findings addressed

- **F1 (Blocking — `src/setup/summary.ts:228` and `templates/.agents/skills/harness-init/SKILL.md:348`):** Manual removal previously told users to delete `.wolven-harness/` wholesale without first saving local-only docs under `.wolven-harness/docs/` (such as existing notes on a setup rerun or the session note Step 6 just saved), and omitted link cleanup when `bootstrap.created` is empty on a rerun (leaving existing harness symlinks dangling).
- **F2 (Blocking — `src/setup/summary.ts:227` and `templates/.agents/skills/harness-init/SKILL.md:347`):** Bare `wolven-harness uninstall` can include previously installed global skills outside the repo in its removal manifest, and confirmation deletes the entire manifest. Both quiet-install undo lines must instruct users to check the manifest for global skills before confirming.

### 1. Quiet setup closing summary (`src/setup/summary.ts`)

In `quietSummary(apply, bootstrap, runtimes)`, keep `notes` as a single-element array containing the closing undo line:

- When `bootstrap.created.length > 0`:
  `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and the links listed above.`
- When `bootstrap.created.length === 0`:
  `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and any harness links.`

Invariants preserved:

- Exactly one entry in `summary.notes`, rendered last as `• <line>` by `src/setup/ui.ts`.
- Zero backticks (`` ` ``) and neither `linked` nor `home` jargon in either branch.
- `test/setup-quiet-install.test.ts` updates the plain stdout snapshot and covers both `quietSummary` branches, including a rerun case where an existing bootstrap link appears in `bootstrap.skipped` and `bootstrap.created` is empty.

### 2. `harness-init` Step 6 closing hand-back (`templates/.agents/skills/harness-init/SKILL.md` and `.agents/skills/harness-init/SKILL.md`)

Keep both files byte-identical. In Step 6, replace only the two undo-line bullets with:

- Quiet install:
  ``To remove: run `wolven-harness uninstall` (check the manifest for global skills before confirming), or move any docs to keep out of `.wolven-harness/docs/` first and delete `.wolven-harness/`, `.wolven-harness.json`, the harness symlinks, and the lines listed above.``
- Full install:
  `To remove: save any local docs you want to keep, revert the tracked files listed above, and delete the untracked harness files.`

Invariants preserved:

- Step 6 part 1 (`**What's installed:**`) still requires reporting every tracked file this run changed (or `"none"` even when no commit offer ran).
- All pinned three-part hand-back phrases and `Nothing starts without a yes` remain verbatim.
- No banned terms in double-quoted questions (`test/quiet-install-copy.test.ts`) and no `lean` wording in the Workflow section (`test/skill-harness-init.test.ts`).

### 3. Template forms (`known-forms.json`)

After updating `templates/.agents/skills/harness-init/SKILL.md` and mirroring it to `.agents/skills/harness-init/SKILL.md`, run `pnpm gen:known-forms` so `known-forms.json` appends the new full and quiet-mapped hashes while retaining all earlier forms (pre-0.6 quiet-install contract).

## Requirements (obligation ↔ proof)

### I1-R1 — Safe quiet-setup undo copy (`src/setup/summary.ts`)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I1-R1.1 | When `bootstrap.created.length > 0`, `quietSummary` returns `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and the links listed above.` as the sole and final entry of `notes`, rendered last in plain stdout, with zero backticks and zero `linked`/`home` jargon (fixes `F1`, `F2`) | `proof-install-undo-line-iter1-quiet-summary-with-links` | Updated plain stdout snapshot + unit test and clean-copy assertion in `test/setup-quiet-install.test.ts` alongside unchanged `test/setup-quiet-output.test.ts` |
| I1-R1.2 | When `bootstrap.created.length === 0` (including a rerun where an existing bootstrap link is in `bootstrap.skipped` and `bootstrap.created` is empty), `quietSummary` returns `To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, and any harness links.` as the sole and final entry of `notes`, with zero backticks and zero `linked`/`home` jargon (fixes `F1`, `F2`) | `proof-install-undo-line-iter1-quiet-summary-rerun-no-links` | Unit test on `quietSummary` with empty `bootstrap.created` and populated `bootstrap.skipped` + clean-copy assertion in `test/setup-quiet-install.test.ts` |

### I1-R2 — Safe `harness-init` Step 6 undo copy, mirror parity, and `known-forms.json`

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I1-R2.1 | Step 6 in `templates/.agents/skills/harness-init/SKILL.md` specifies the exact updated quiet-install undo line (manifest check for global skills, move docs out of `.wolven-harness/docs/`, delete `.wolven-harness/`, `.wolven-harness.json`, the harness symlinks, and the lines listed above) and full-install undo line (save local docs first, revert tracked files, delete untracked harness files), while preserving tracked-files reporting, pinned three-part hand-back phrases, `Nothing starts without a yes`, zero banned terms in double-quoted questions, and zero `lean` wording in Workflow (fixes `F1`, `F2`) | `proof-install-undo-line-iter1-init-undo-lines` | Updated assertions in `test/skill-harness-init.test.ts` + unchanged `test/quiet-install-copy.test.ts` |
| I1-R2.2 | `.agents/skills/harness-init/SKILL.md` is byte-identical to `templates/.agents/skills/harness-init/SKILL.md`, and `known-forms.json` is regenerated append-only via `pnpm gen:known-forms` retaining all prior forms (pre-0.6 quiet-install contract) | `proof-install-undo-line-iter1-template-sync-and-forms` | Existing `test/skill-copies.test.ts` and `test/known-forms.test.ts` passing |

### I1-R3 — Iteration 1 ship gates and finding closeout

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I1-R3.1 | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 with all out-of-scope surfaces untouched and both review findings (`F1`, `F2`) verified fixed | `proof-install-undo-line-iter1-gates-pass` | Command outputs at Wave 1 ship gate + Finding → Unit map updated to `fixed` |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I1-R1.1` / `proof-install-undo-line-iter1-quiet-summary-with-links` and `I1-R1.2` / `proof-install-undo-line-iter1-quiet-summary-rerun-no-links` verify exact strings, single-line `notes`, zero backticks, and zero `linked`/`home` jargon; `I1-R2.1` / `proof-install-undo-line-iter1-init-undo-lines` checks exact Step 6 copy and preserved hand-back/quiet-copy guards; `I1-R2.2` / `proof-install-undo-line-iter1-template-sync-and-forms` checks mirror parity and `known-forms.json` generator output |
| failure modes | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**` — `quietSummary` formats strings from an already-resolved `BootstrapResult` with no new I/O, flags, or error branches |
| idempotency and retry | obligation ↔ proof | `I1-R1.2` / `proof-install-undo-line-iter1-quiet-summary-rerun-no-links` — on a setup rerun where bootstrap links already exist in `bootstrap.skipped` and `bootstrap.created` is empty, the undo line tells users to save `.wolven-harness/docs/` and delete "any harness links" so rerun links are not left dangling (`F1`) |
| authorization | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**` — copy-only delta to summary output and skill text; no permission, credential, or network boundary changes |
| concurrency and ordering | obligation ↔ proof | `I1-R1.1` / `proof-install-undo-line-iter1-quiet-summary-with-links` and `I1-R1.2` / `proof-install-undo-line-iter1-quiet-summary-rerun-no-links` keep the undo notice as the sole and final entry of `summary.notes` so `src/setup/ui.ts` (unchanged) prints it last; `I1-R2.1` / `proof-install-undo-line-iter1-init-undo-lines` keeps the undo lines after the three Step 6 hand-back parts |
| data lifecycle | obligation ↔ proof | `I1-R1.1`, `I1-R1.2`, and `I1-R2.1` (`proof-install-undo-line-iter1-quiet-summary-with-links`, `proof-install-undo-line-iter1-quiet-summary-rerun-no-links`, `proof-install-undo-line-iter1-init-undo-lines`) protect local-only docs under `.wolven-harness/docs/` (and local docs in full installs) and warn users to check the uninstall manifest for global skills before confirming (`F1`, `F2`); `I1-R2.2` (`proof-install-undo-line-iter1-template-sync-and-forms`) keeps `known-forms.json` append-only (pre-0.6 quiet-install contract) |
| external-dependency failure | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**` — no runtime dependency added and no network or subprocess call changed |
| state transitions | obligation ↔ proof | `I1-R1.2` / `proof-install-undo-line-iter1-quiet-summary-rerun-no-links` covers the rerun state with existing links in `bootstrap.skipped` and empty `bootstrap.created`; `I1-R2.1` / `proof-install-undo-line-iter1-init-undo-lines` covers both quiet-install (including harness symlinks and the newly saved session note in `.wolven-harness/docs/`) and full-install end states |
| observability | obligation ↔ proof | `I1-R1.1`–`I1-R1.2` (`proof-install-undo-line-iter1-quiet-summary-with-links`, `proof-install-undo-line-iter1-quiet-summary-rerun-no-links`) make the manifest check, doc preservation, and link cleanup visible at the end of `setup` output; `I1-R2.1` (`proof-install-undo-line-iter1-init-undo-lines`) makes the same guidance visible at the end of `harness-init`'s closing message |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Changing `wolven-harness uninstall` manifest construction, confirmation prompts, or CLI flags (`src/uninstall/**`).
- Modifying `buildSummary`, `outsideSummary`, or `quietNextSteps` in `src/setup/summary.ts` / `src/setup/index.ts`.
- Modifying `site/install.md` or other VitePress docs under `site/`.
- Modifying `templates/.agents/skills/harness-init/references/**`.
- Editing the locked base spec or plan (`docs/specs/archived/install-undo-line/install-undo-line-spec.md`, `docs/specs/archived/install-undo-line/install-undo-line-plan.md`).

## Pragmatic-guard refuses

- Refuse changing `wolven-harness uninstall` behavior or adding a new uninstall flag in this review-fix iteration — `F2` is resolved directly and accurately by warning users to inspect the manifest for global skills before confirming, keeping `src/uninstall/**` out of mutate scope.
- Refuse rewriting `quietNextSteps`, `buildSummary`, or `outsideSummary` — neither finding targets them, and leaving them untouched avoids unrelated snapshot and copy churn.
- Refuse adding a shared undo-copy helper across TypeScript terminal output and Markdown skill prose — the two surfaces have distinct formatting constraints (no backticks in terminal output vs. Markdown code spans and a full-install branch in the skill).
- Refuse retroactively editing `install-undo-line-spec.md` or `install-undo-line-plan.md` — review-fix deltas live in iteration artifacts so the audit trail stays intact.

## Acceptance

### Wave 1

- [x] `quietSummary` returns the updated links-created undo line as the sole entry of `notes` when `bootstrap.created.length > 0`, matching the updated plain stdout snapshot with zero backticks and zero `linked`/`home` jargon in `test/setup-quiet-install.test.ts` alongside unchanged `test/setup-quiet-output.test.ts` (pairs with I1-R1.1, `proof-install-undo-line-iter1-quiet-summary-with-links`)
- [x] `quietSummary` returns the updated rerun/no-links undo line (`...and any harness links.`) as the sole entry of `notes` when `bootstrap.created.length === 0` (including an explicit rerun case with an existing link in `bootstrap.skipped`), with zero backticks and zero `linked`/`home` jargon in `test/setup-quiet-install.test.ts` (pairs with I1-R1.2, `proof-install-undo-line-iter1-quiet-summary-rerun-no-links`)
- [x] `templates/.agents/skills/harness-init/SKILL.md` Step 6 uses the exact updated quiet-install and full-install undo lines while preserving tracked-files reporting, pinned hand-back phrases, `Nothing starts without a yes`, and clean copy rules, verified by `test/skill-harness-init.test.ts` and unchanged `test/quiet-install-copy.test.ts` (pairs with I1-R2.1, `proof-install-undo-line-iter1-init-undo-lines`)
- [x] `.agents/skills/harness-init/SKILL.md` is byte-identical to `templates/.agents/skills/harness-init/SKILL.md` and `known-forms.json` is regenerated append-only via `pnpm gen:known-forms`, verified by `test/skill-copies.test.ts` and `test/known-forms.test.ts` (pairs with I1-R2.2, `proof-install-undo-line-iter1-template-sync-and-forms`)
- [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` all exit 0 with `F1` and `F2` verified fixed (pairs with I1-R3.1, `proof-install-undo-line-iter1-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Build | `pnpm build` | End of Wave 1 | exit 0 | Fix TypeScript errors; do not ship |
| Test suite | `pnpm test` | End of Wave 1 | exit 0 | Fix failing tests; do not ship |
| Lint | `pnpm lint` | End of Wave 1 | exit 0 | Fix Biome lint/format findings |
| Integrity | `pnpm validate` | End of Wave 1 | exit 0 | Fix profile docs or ADR claims |
| Comments | `pnpm comments` | End of Wave 1 | exit 0 | Fix added comment lines |
| Score | `pnpm score` | End of Wave 1 | exit 0 | Fix harness score regression |
| Spec obligations | `proof-install-undo-line-iter1-spec-obligations` — 1:1 delta obligation ↔ unique named proof matrix; all nine landings; every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `wolven-harness uninstall` manifest or CLI flags | Out of mutate scope (`src/uninstall/**` unchanged) |
| Edits to `buildSummary`, `outsideSummary`, or `quietNextSteps` | Pragmatic-guard refuses |
| Edits to `site/install.md` or other `site/` pages | Out of mutate scope |
| Retroactive edits to `install-undo-line-spec.md` or `install-undo-line-plan.md` | Pragmatic-guard refuses |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed this initiative. Under the pre-0.6 quiet-install contract, human-readable setup messages and template skill text are outside the breaking CLI contract, and `known-forms.json` already provides the append-only upgrade-drift mechanism.

## Section checklist

| Section | Required when | Present |
|---------|-----------------|---------|
| Source | Always | yes |
| Repository grounding | Always | yes |
| Surface walk | Always | yes |
| Waves | Multi-batch work | omitted (single wave) |
| Requirements with obligation ↔ proof | Always | yes |
| Nine-dimension landings | Always — all nine named | yes |
| Unresolved | Always — empty table when none open | yes |
| Out of scope | Always | yes |
| Pragmatic-guard refuses | Always | yes |
| Acceptance | Always — unchecked until evidence exists | yes |
| Eval / gates | Always | yes |
| Cross-domain leak table | Always | yes |
| ADR | Always | yes |
