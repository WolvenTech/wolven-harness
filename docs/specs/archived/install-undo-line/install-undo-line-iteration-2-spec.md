---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 2
description: Review-fix delta for PR #124 making the quiet setup undo copy cover harness links from earlier runs, dropping the conflicting next-step removal line, and proving the two-run path through the CLI.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 2

**Source:** GitHub PR #124 review `pullrequestreview-6338334667` (commit `ed92cf3`), a delta against `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` (status `stable`)
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-2-plan.md`), then `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter2-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `docs/specs/archived/install-undo-line/install-undo-line-iteration-1-spec.md` | yes (`status: stable`) | Iteration 1 delta; stays unchanged. This iteration freezes only the follow-up fix. |
| `src/setup/runtimes.ts` | yes | `wireQuietBootstrap()` (lines 430–460) leaves a link that already points into `.wolven-harness/` out of both `created` and `skipped`, so a rerun that adds a runtime reports only the new link. Unchanged. |
| `src/setup/summary.ts` | yes | `quietSummary()` (lines 224–239) holds the undo line. Its links-created branch says only `the links listed above`. `quietNextSteps()` (lines 242–257) adds a second removal step, `To drop the harness instead, remove .wolven-harness/, .wolven-harness.json and those links.`, with the same gap, and in the no-links branch it names no links at all. |
| `src/setup/index.ts` | yes | Prints `quietSummary()` and then `quietNextSteps()` in one quiet setup run. Unchanged. |
| `test/setup-quiet-install.test.ts` | yes | Holds the plain stdout snapshot and the `quietSummary`/`quietNextSteps` unit tests. The rerun test injects `bootstrap.skipped`, which real setup never does for an already-correct link. |
| `templates/.agents/skills/harness-init/SKILL.md` | yes | Step 6 quiet undo line already names `the harness symlinks` without limit. Unchanged. |

## Surface walk

- **In scope:**
  - `src/setup/summary.ts`: the `quietSummary` links-created undo string, and the removal step in `quietNextSteps`
  - `test/setup-quiet-install.test.ts`: the snapshot, the unit tests for both functions, and one new CLI test for the two-run path
- **Out of mutate scope (unchanged):**
  - `src/setup/runtimes.ts` (`wireQuietBootstrap`, `BootstrapResult`)
  - `src/setup/index.ts`, `src/setup/ui.ts`, `src/uninstall/**`
  - `templates/.agents/skills/harness-init/**`, `.agents/skills/harness-init/**`, `known-forms.json`
  - `site/**`
  - the base and iteration 1 spec and plan

## Design

### Review finding addressed

- **F3 (Blocking, `src/setup/summary.ts:227`):** quiet setup for Claude, then a rerun for Claude and Codex, prints only the new `.agents/skills/harness-init` link and says to delete `the links listed above`. Following that leaves `.claude/skills/harness-init` pointing into the deleted `.wolven-harness/`. The same gap sits in the `quietNextSteps` removal step printed right after it.

### 1. Undo line, links-created branch (`quietSummary`)

When `bootstrap.created.length > 0`, the sole entry of `notes` becomes:

`To remove: run wolven-harness uninstall (check the manifest for global skills before confirming), or save .wolven-harness/docs/ first and delete .wolven-harness/, .wolven-harness.json, the links listed above, and any harness links from earlier runs.`

The no-links branch keeps its iteration 1 string, which already says `and any harness links`.

### 2. One removal instruction per run (`quietNextSteps`)

Remove the `To drop the harness instead, ...` step. The undo note printed just above it is now the one place that says how to remove the harness, so the two can no longer disagree. The remaining steps keep their order and wording.

### 3. CLI proof of the two-run path

A new test runs quiet `setup` for `claude`, then reruns it for `claude,codex` in the same repository. It checks that:

- the second run's stdout lists `harness-init symlink: .agents/skills/harness-init` and not `.claude/skills/harness-init`;
- `.claude/skills/harness-init` is still a symlink that resolves into `.wolven-harness/`, so it is a link from an earlier run;
- the second run's stdout ends the summary with the iteration 2 undo line, and holds no `To drop the harness instead` step.

Invariants kept: one entry in `summary.notes`, printed last; zero backticks; no `linked` or `home` wording.

## Requirements (obligation ↔ proof)

### I2-R1 — Undo copy covers every harness link

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I2-R1.1 | When `bootstrap.created.length > 0`, `quietSummary` returns the section 1 string as the sole entry of `notes`, with zero backticks and no `linked`/`home` wording (fixes `F3`) | `proof-install-undo-line-iter2-links-created-copy` | Updated unit test and plain stdout snapshot in `test/setup-quiet-install.test.ts` |
| I2-R1.2 | `quietNextSteps` returns no `To drop the harness instead` step in either branch, and keeps its other steps in order (fixes `F3`) | `proof-install-undo-line-iter2-single-removal-step` | Updated `quietNextSteps` unit test and plain stdout snapshot in `test/setup-quiet-install.test.ts` |
| I2-R1.3 | A quiet `setup` for `claude` followed by a rerun for `claude,codex` prints the new link only, leaves the earlier link pointing into `.wolven-harness/`, and ends the summary with the section 1 undo line (fixes `F3`) | `proof-install-undo-line-iter2-two-run-cli` | New CLI test in `test/setup-quiet-install.test.ts` |

### I2-R2 — Ship gates and finding closeout

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I2-R2.1 | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 with out-of-scope surfaces untouched and `F3` marked fixed | `proof-install-undo-line-iter2-gates-pass` | Command output at the Wave 1 ship gate, and the Finding → Unit map set to `fixed` |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I2-R1.1` / `proof-install-undo-line-iter2-links-created-copy` and `I2-R1.2` / `proof-install-undo-line-iter2-single-removal-step` check the exact strings and the clean-copy rules |
| failure modes | n/a | Unchanged surface: `src/setup/runtimes.ts` and `src/setup/index.ts`. The fix formats strings from an already-resolved `BootstrapResult` and adds no I/O or error branch |
| idempotency and retry | obligation ↔ proof | `I2-R1.3` / `proof-install-undo-line-iter2-two-run-cli` covers a rerun that adds a runtime while an earlier link stays in place |
| authorization | n/a | Unchanged surface: `src/uninstall/**` and `src/setup/index.ts`. Copy only; no permission, credential, or network change |
| concurrency and ordering | obligation ↔ proof | `I2-R1.1` / `proof-install-undo-line-iter2-links-created-copy` keeps the undo note the sole and final entry of `summary.notes`; `I2-R1.2` / `proof-install-undo-line-iter2-single-removal-step` keeps the remaining next steps in order |
| data lifecycle | obligation ↔ proof | `I2-R1.3` / `proof-install-undo-line-iter2-two-run-cli` proves the copy reaches the earlier link, so manual removal leaves no dangling link into a deleted `.wolven-harness/` |
| external-dependency failure | n/a | Unchanged surface: `src/setup/runtimes.ts`. No dependency, subprocess, or network call changes |
| state transitions | obligation ↔ proof | `I2-R1.3` / `proof-install-undo-line-iter2-two-run-cli` covers the first-run then add-runtime transition end to end through the CLI |
| observability | obligation ↔ proof | `I2-R1.1` / `proof-install-undo-line-iter2-links-created-copy` and `I2-R1.2` / `proof-install-undo-line-iter2-single-removal-step` leave one visible removal instruction at the end of the summary |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Changing `wireQuietBootstrap` to report links that were already correct, or adding a field to `BootstrapResult`.
- Editing the `harness-init` Step 6 undo lines, which already name every harness symlink.
- Changing `wolven-harness uninstall`.
- Editing the base or iteration 1 spec and plan.

## Pragmatic-guard refuses

- Refuse listing already-correct links in the summary. It needs a new `BootstrapResult` field and a `runtimes.ts` change, while one copy change closes `F3`.
- Refuse rewording the `quietNextSteps` removal step instead of removing it. Two removal instructions in one run are what let this gap appear twice; one is enough.

## Acceptance

### Wave 1

- [x] `quietSummary` returns the iteration 2 links-created undo line as the sole entry of `notes`, matching the updated snapshot with zero backticks and no `linked`/`home` wording (pairs with I2-R1.1, `proof-install-undo-line-iter2-links-created-copy`)
- [x] `quietNextSteps` returns no `To drop the harness instead` step in either branch, with the snapshot and unit test updated (pairs with I2-R1.2, `proof-install-undo-line-iter2-single-removal-step`)
- [x] The two-run CLI test passes: the rerun lists only `.agents/skills/harness-init`, `.claude/skills/harness-init` still resolves into `.wolven-harness/`, and the summary ends with the iteration 2 undo line (pairs with I2-R1.3, `proof-install-undo-line-iter2-two-run-cli`)
- [x] `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` all exit 0 with `F3` fixed (pairs with I2-R2.1, `proof-install-undo-line-iter2-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Build | `pnpm build` | End of Wave 1 | exit 0 | Fix TypeScript errors; do not ship |
| Test suite | `pnpm test` | End of Wave 1 | exit 0 | Fix failing tests; do not ship |
| Lint | `pnpm lint` | End of Wave 1 | exit 0 | Fix Biome findings |
| Integrity | `pnpm validate` | End of Wave 1 | exit 0 | Fix profile docs or ADR claims |
| Comments | `pnpm comments` | End of Wave 1 | exit 0 | Fix added comment lines |
| Score | `pnpm score` | End of Wave 1 | exit 0 | Fix the score regression |
| Spec obligations | `proof-install-undo-line-iter2-spec-obligations`: each delta obligation maps to one unique named proof, all nine dimensions land, and every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| A new `BootstrapResult` field or a `wireQuietBootstrap` change | Pragmatic-guard refuses |
| Edits to `harness-init` Step 6 or `known-forms.json` | Out of mutate scope |
| Changes to `wolven-harness uninstall` | Out of mutate scope |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed. Under `ADR-007` (`docs/adrs/adr-007-quiet-install-contract.md`, `status: stable`), human-readable setup messages are outside the breaking CLI contract.

## Section checklist

| Section | Required when | Present |
|---------|-----------------|---------|
| Source | Always | yes |
| Repository grounding | Always | yes |
| Surface walk | Always | yes |
| Waves | Multi-batch work | omitted (single wave) |
| Requirements with obligation ↔ proof | Always | yes |
| Nine-dimension landings | Always, all nine named | yes |
| Unresolved | Always, empty table when none open | yes |
| Out of scope | Always | yes |
| Pragmatic-guard refuses | Always | yes |
| Acceptance | Always, unchecked until evidence exists | yes |
| Eval / gates | Always | yes |
| Cross-domain leak table | Always | yes |
| ADR | Always | yes |
