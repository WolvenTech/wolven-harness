---
type: spec
title: Undo line in setup summary and harness-init closing
description: Add a plain one-line undo notice to quietSummary notes and require harness-init's Step 6 hand-back to list tracked files changed and end with an undo line.
status: deprecated
---

# Undo line in setup summary and harness-init closing

**Source:** `docs/prds/archived/install-undo-line/install-undo-line-prd.md` (status `stable`)
**Next:** `code-plan` → `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `src/setup/summary.ts` | yes | `quietSummary()` currently returns `notes: []`; gains the one-line undo notice. `buildSummary()` and `quietNextSteps()` live here and stay unchanged. |
| `src/setup/ui.ts` | yes | `plainUi` and `clackUi` render `summary.notes` as `• <line>` at the end of the closing summary; unchanged. |
| `src/setup/index.ts` | yes | Calls `quietSummary()` and defines `outsideSummary()`; unchanged. |
| `src/cli.ts`, `src/uninstall/**` | yes | `wolven-harness uninstall` is already wired in the CLI; referenced in copy, behavior unchanged. |
| `templates/.agents/skills/harness-init/SKILL.md` | yes | Step 6 closing hand-back (lines 333–350) gains tracked-files-changed reporting and the closing undo line. |
| `.agents/skills/harness-init/SKILL.md` | yes | Repo's own mirror of the template skill (`.claude/skills` symlinks to `../.agents/skills`); must stay byte-identical to `templates/.agents/skills/harness-init/SKILL.md`. |
| `known-forms.json`, `scripts/known-forms.mjs` | yes | Append-only template hash table updated via `pnpm gen:known-forms` so prior `harness-init/SKILL.md` hashes remain classified as stale (pre-0.6 quiet-install contract). |
| `test/setup-quiet-install.test.ts` | yes | Pins plain stdout snapshot of quiet `setup` and checks no `linked`/`home` jargon; updated snapshot plus new `quietSummary` unit tests. |
| `test/setup-quiet-output.test.ts` | yes | Guards that quiet `setup` stdout/stderr contains zero backticks; unchanged regression guard. |
| `test/skill-harness-init.test.ts` | yes | Pins Step 6 three-part hand-back (`proof-handback-three-parts`, `proof-handback-next-work`); extended with tracked-files and undo-line assertions. |
| `test/quiet-install-copy.test.ts` | yes | Guards against banned terms in double-quoted questions across `harness-init`; unchanged regression guard. |
| `test/skill-copies.test.ts` | yes | Guards byte parity between `templates/.agents/skills/**` and `.agents/skills/**`; unchanged regression guard. |
| `test/known-forms.test.ts` | yes | Guards that `known-forms.json` equals `pnpm gen:known-forms` output and retains prior forms; unchanged regression guard. |
| Pre-0.6 quiet-install ADR | yes (stable at delivery) | The pre-0.6 quiet-install contract confirms human-readable messages and skill text are outside the breaking contract and defines append-only `known-forms.json` drift classification. |

## Surface walk

- **In scope:**
  - `src/setup/summary.ts` (`quietSummary` only)
  - `test/setup-quiet-install.test.ts`
  - `templates/.agents/skills/harness-init/SKILL.md` and `.agents/skills/harness-init/SKILL.md` (Step 6 closing hand-back only)
  - `known-forms.json` (regenerated append-only via `pnpm gen:known-forms`)
  - `test/skill-harness-init.test.ts`
- **Out of mutate scope (unchanged):**
  - `src/setup/summary.ts` functions `buildSummary` and `quietNextSteps`
  - `src/setup/index.ts` (`outsideSummary`, `nextSteps`, `outsideNextSteps`, `runSetup`)
  - `src/setup/ui.ts` (`plainUi`, `clackUi`)
  - `src/uninstall/**` (`wolven-harness uninstall` command)
  - `site/install.md` and all other `site/` pages
  - `templates/.agents/skills/harness-init/references/**`
  - `test/setup-quiet-output.test.ts`, `test/quiet-install-copy.test.ts`, `test/skill-copies.test.ts`, `test/known-forms.test.ts`

## Design

### 1. Quiet setup closing summary (`src/setup/summary.ts`)

In `quietSummary(apply, bootstrap, runtimes)`, return `notes` with one entry as the final line of the summary:

- When `bootstrap.created.length > 0`:
  `To remove: run wolven-harness uninstall, or delete .wolven-harness/, .wolven-harness.json, and the links listed above.`
- When `bootstrap.created.length === 0`:
  `To remove: run wolven-harness uninstall, or delete .wolven-harness/ and .wolven-harness.json.`

Both `plainUi` and `clackUi` (`src/setup/ui.ts`) render `summary.notes` as `• <line>` after `done` and `kept`, placing this line at the bottom of the summary in both non-TTY and TTY runs. Neither string contains backticks (`` ` ``) or the words `linked` or `home`.

### 2. `harness-init` Step 6 closing hand-back (`templates/.agents/skills/harness-init/SKILL.md` and `.agents/skills/harness-init/SKILL.md`)

Keep both files byte-identical. In Step 6's closing hand-back:

- Preserve all existing pinned phrases verbatim:
  - `hand the run back to the Human in one closing message with three parts`
  - `**What's installed:** the skills and the runtimes they are ready in, the \`AGENTS.md\` change`
  - `**Left for later:** every step this run did not run`
  - `**Next steps:** a numbered list fitted to the installed skill sets`
  - `Nothing starts without a yes`
- Extend part 1 (`**What's installed:**`) to explicitly include every tracked file this run changed (or `"none"` if it touched no tracked files), so tracked edits are reported even when `git remote` is empty and the commit offer does not run.
- Require the closing message to end with one undo line on how to remove what was just installed:
  - Quiet install: ``To remove: run `wolven-harness uninstall`, or delete `.wolven-harness/`, `.wolven-harness.json`, and the lines listed above.``
  - Full install: `To remove: revert the tracked files listed above and delete the untracked harness files.`
- Keep banned terms (`the Human`, `deferrals`, `stubs`, `drift`, `entry points`, `harness home`, `unwired`, `codeRepo`, `` `linked` ``, `` `home` ``) out of any double-quoted questions (`test/quiet-install-copy.test.ts`), and do not introduce the word `lean` in the Workflow section (`test/skill-harness-init.test.ts`).

### 3. Template forms (`known-forms.json`)

After updating `templates/.agents/skills/harness-init/SKILL.md`, run `pnpm gen:known-forms` so `known-forms.json` appends the new full and quiet-mapped hashes while retaining every prior `harness-init/SKILL.md` hash.

## Requirements (obligation ↔ proof)

### R1 — Quiet setup summary undo line (US-1)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | `quietSummary` returns `To remove: run wolven-harness uninstall, or delete .wolven-harness/, .wolven-harness.json, and the links listed above.` as the final entry of `notes` when `bootstrap.created.length > 0`, and plain stdout renders it as the final summary line (AC-1.1) | `proof-install-undo-line-quiet-summary-with-links` | Unit test on `quietSummary` + updated plain stdout snapshot in `test/setup-quiet-install.test.ts` |
| R1.2 | `quietSummary` returns `To remove: run wolven-harness uninstall, or delete .wolven-harness/ and .wolven-harness.json.` as the final entry of `notes` when `bootstrap.created.length === 0` (AC-1.2) | `proof-install-undo-line-quiet-summary-no-links` | Unit test on `quietSummary` with empty `bootstrap.created` in `test/setup-quiet-install.test.ts` |
| R1.3 | Both `quietSummary` undo-line variants contain zero backticks and neither `linked` nor `home` jargon (AC-1.1, AC-1.2) | `proof-install-undo-line-quiet-summary-clean-copy` | Unit assertion in `test/setup-quiet-install.test.ts` + unchanged `test/setup-quiet-output.test.ts` |

### R2 — `harness-init` closing tracked files and undo line (US-2)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | Step 6 part 1 (`**What's installed:**`) in `templates/.agents/skills/harness-init/SKILL.md` requires listing every tracked file this run changed (or `"none"` if it touched no tracked files), while preserving the pinned three-part hand-back and `Nothing starts without a yes` strings (AC-2.1, AC-2.2) | `proof-install-undo-line-init-tracked-files` | Test in `test/skill-harness-init.test.ts` + existing `proof-handback-three-parts` and `proof-handback-next-work` |
| R2.2 | Step 6 in `templates/.agents/skills/harness-init/SKILL.md` requires the closing message to end with the exact quiet-install or full-install undo line, without introducing banned terms in double-quoted questions or `lean` wording in Workflow (AC-2.1, AC-2.3) | `proof-install-undo-line-init-undo-lines` | Test in `test/skill-harness-init.test.ts` + unchanged `test/quiet-install-copy.test.ts` |
| R2.3 | `.agents/skills/harness-init/SKILL.md` stays byte-identical to `templates/.agents/skills/harness-init/SKILL.md`, and `known-forms.json` is regenerated append-only via `pnpm gen:known-forms` preserving prior hashes | `proof-install-undo-line-template-sync-and-forms` | Existing `test/skill-copies.test.ts` and `test/known-forms.test.ts` passing |

### R3 — Ship gates and regression floor

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R3.1 | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 with all out-of-scope surfaces untouched | `proof-install-undo-line-gates-pass` | Command outputs at Wave 1 ship gate |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | R1.3 / `proof-install-undo-line-quiet-summary-clean-copy` (zero backticks and zero banned jargon in `quietSummary`), R2.2 / `proof-install-undo-line-init-undo-lines` (no banned terms in quoted questions), and R2.3 / `proof-install-undo-line-template-sync-and-forms` (`known-forms.json` matches generator) |
| failure modes | n/a | Unchanged surface: `src/setup/index.ts` (`runSetup`) and `src/uninstall/**` — `quietSummary` formats strings from an already-resolved `BootstrapResult` with no new I/O, flags, or error branches |
| idempotency and retry | obligation ↔ proof | R1.2 / `proof-install-undo-line-quiet-summary-no-links` — on a rerun where bootstrap links already exist (`bootstrap.created` is empty), the undo line omits "and the links listed above" instead of referring to links not printed |
| authorization | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**` — copy-only change to summary output and skill instructions; no permission, credential, or network boundary changes |
| concurrency and ordering | obligation ↔ proof | R1.1 / `proof-install-undo-line-quiet-summary-with-links` — undo notice is the last entry of `summary.notes` so `src/setup/ui.ts` (unchanged) always prints it last; R2.2 / `proof-install-undo-line-init-undo-lines` — undo line ends the Step 6 closing message after the three parts |
| data lifecycle | obligation ↔ proof | R2.3 / `proof-install-undo-line-template-sync-and-forms` — `known-forms.json` is append-only so upgrading consumers' earlier `harness-init/SKILL.md` files classify as stale rather than edited (pre-0.6 quiet-install contract) |
| external-dependency failure | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**` — no runtime dependency added and no network or subprocess call changed |
| state transitions | obligation ↔ proof | R2.1 / `proof-install-undo-line-init-tracked-files` — Step 6 closing hand-back explicitly covers both tracked-changes-present and no-tracked-changes ("none") end states regardless of whether a commit offer ran |
| observability | obligation ↔ proof | R1.1–R1.2 / `proof-install-undo-line-quiet-summary-with-links`, `proof-install-undo-line-quiet-summary-no-links` — removal instructions are visible at the end of `setup` summary output; R2.1–R2.2 / `proof-install-undo-line-init-tracked-files`, `proof-install-undo-line-init-undo-lines` — tracked changes and removal instructions are visible in `harness-init`'s closing message |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Modifying full-install (`buildSummary`) or outside-repository (`outsideSummary`) setup summaries.
- Modifying `quietNextSteps` in `src/setup/summary.ts`.
- Modifying `wolven-harness uninstall` behavior or CLI options (`src/uninstall/**`).
- Modifying `site/install.md` or other VitePress docs under `site/`.
- Modifying reference files under `templates/.agents/skills/harness-init/references/`.

## Pragmatic-guard refuses

- Refuse modifying `buildSummary` or `outsideSummary` — Issue #95 targets quiet setup's summary; full and outside summaries stay untouched to avoid copy churn outside the ask.
- Refuse modifying `quietNextSteps` — its existing drop line and tests remain stable without rewriting next steps.
- Refuse changing `wolven-harness uninstall` or `site/install.md` — the command and guide already exist; this change only surfaces them in install copy.
- Refuse adding a shared undo-copy helper across TypeScript CLI output and Markdown skill prose — the two surfaces have distinct formatting rules (plain terminal text with no backticks vs. Markdown with backticks and a full-install branch).

## Acceptance

### Wave 1

- [x] `quietSummary` appends the links-created undo line when `bootstrap.created.length > 0`, and the plain stdout snapshot in `test/setup-quiet-install.test.ts` matches (pairs with R1.1, `proof-install-undo-line-quiet-summary-with-links`)
- [x] `quietSummary` appends the no-links undo line when `bootstrap.created.length === 0`, covered by a unit test in `test/setup-quiet-install.test.ts` (pairs with R1.2, `proof-install-undo-line-quiet-summary-no-links`)
- [x] Both `quietSummary` undo-line variants contain zero backticks and neither `linked` nor `home` jargon (pairs with R1.3, `proof-install-undo-line-quiet-summary-clean-copy`)
- [x] `templates/.agents/skills/harness-init/SKILL.md` Step 6 part 1 requires listing every tracked file this run changed (or `"none"`), keeping pinned hand-back phrases intact, covered in `test/skill-harness-init.test.ts` (pairs with R2.1, `proof-install-undo-line-init-tracked-files`)
- [x] `templates/.agents/skills/harness-init/SKILL.md` Step 6 requires the closing message to end with the quiet-install or full-install undo line, with no banned terms in quoted questions, covered in `test/skill-harness-init.test.ts` (pairs with R2.2, `proof-install-undo-line-init-undo-lines`)
- [x] `.agents/skills/harness-init/SKILL.md` is byte-identical to `templates/.agents/skills/harness-init/SKILL.md` and `known-forms.json` is regenerated append-only via `pnpm gen:known-forms` (pairs with R2.3, `proof-install-undo-line-template-sync-and-forms`)
- [x] `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 (pairs with R3.1, `proof-install-undo-line-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Build | `pnpm build` | End of Wave 1 | exit 0 | Fix TypeScript errors; do not ship |
| Test suite | `pnpm test` | End of Wave 1 | exit 0 | Fix failing tests; do not ship |
| Lint | `pnpm lint` | End of Wave 1 | exit 0 | Fix Biome lint/format findings |
| Integrity | `pnpm validate` | End of Wave 1 | exit 0 | Fix profile docs or ADR claims |
| Comments | `pnpm comments` | End of Wave 1 | exit 0 | Fix added comment lines |
| Score | `pnpm score` | End of Wave 1 | exit 0 | Fix harness score regression |
| Spec obligations | `proof-install-undo-line-spec-obligations` — 1:1 obligation ↔ unique named proof matrix; all nine landings; every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `wolven-harness uninstall` command logic or flags | Out of mutate scope (`src/uninstall/**` unchanged) |
| Edits to `buildSummary`, `outsideSummary`, or `quietNextSteps` | Pragmatic-guard refuses |
| Edits to `site/install.md` | Out of mutate scope |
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
