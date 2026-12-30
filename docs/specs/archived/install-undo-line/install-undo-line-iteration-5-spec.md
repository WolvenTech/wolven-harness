---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 5
description: Review-fix delta for PR #124 warning, in both undo lines and the install guide, that a harness folder shared with project files must not be removed whole.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 5

**Source:** GitHub PR #124 review at commit `1b74996` (verdict Needs the Human), a delta against `docs/specs/archived/install-undo-line/install-undo-line-iteration-4-spec.md` (status `stable`)
**Human decision (2026-12-15):** make this small copy fix, and track the root cause in [#125](https://github.com/WolvenTech/wolven-harness/issues/125).
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-5-plan.md`), then `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter5-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `src/uninstall/discover.ts` | yes | Lines 310–320 list every entry of the harness folder except `docs/`. Reproduced: with `harnessHome: ".config"`, `uninstall --yes` deleted the project's own `.config/tool.conf`. Unchanged here; tracked in #125. |
| `site/install.md` | yes | The uninstall paragraph does not say when to cancel, and "Remove it by hand" step 5 removes the whole harness folder. Both change. |
| `src/setup/summary.ts` | yes | `QUIET_UNDO_LINE` gains the cancel clause. |
| `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md` | yes | The Step 6 quiet line gains the same clause. The copies stay byte-identical. |
| `known-forms.json` | yes | Append-only template hashes (pre-0.6 quiet-install contract). Regenerated. |
| `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | yes | Pin both lines. Updated, with one new guide test. |

## Surface walk

- **In scope:** `site/install.md` (uninstall paragraph and hand-removal step 5 only), `src/setup/summary.ts` (`QUIET_UNDO_LINE` only), the two `harness-init` `SKILL.md` copies (Step 6 quiet line only), `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts`
- **Out of mutate scope (unchanged):** `src/uninstall/**`, `src/setup/index.ts`, `src/setup/config.ts`, other `site/` pages, earlier spec and plan files

## Design

### Review finding addressed

- **F8 (Blocking, `site/install.md:75`):** when `harnessHome` names a folder that already holds project files, the guide's step 5 deletes them with the install, and `uninstall` lists them for deletion.

### 1. Undo lines

`QUIET_UNDO_LINE` and the Step 6 quiet line say `copy any skill or rule you edited before you confirm, and cancel if the list names project files.` Nothing else in either line changes.

### 2. Guide

- The uninstall paragraph says to cancel and remove the harness by hand if the list names the project's own files.
- Step 5 says not to delete a harness folder that also holds project files. It names what the harness adds to it, and says to check `AGENTS.md`, `.gitignore` and `docs/`, which setup keeps when they were already there.

## Requirements (obligation ↔ proof)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I5-R1.1 | Both undo lines hold the cancel clause, and the setup line stays free of backticks and `linked`/`home` wording (fixes `F8`) | `proof-install-undo-line-iter5-cancel-copy` | Updated pins in `test/setup-quiet-install.test.ts` and `test/skill-harness-init.test.ts` |
| I5-R1.2 | The guide's uninstall paragraph says when to cancel, and step 5 keeps project files in a shared harness folder (fixes `F8`) | `proof-install-undo-line-iter5-shared-folder-guide` | New test in `test/setup-quiet-install.test.ts` reading `site/install.md` |
| I5-R1.3 | The two `SKILL.md` copies are byte-identical and `known-forms.json` is regenerated append-only (pre-0.6 quiet-install contract) | `proof-install-undo-line-iter5-template-sync-and-forms` | `test/skill-copies.test.ts` and `test/known-forms.test.ts` |
| I5-R2.1 | The six repo gates and `pnpm docs:build` exit 0, with `F8` marked fixed | `proof-install-undo-line-iter5-gates-pass` | Command output at the Wave 1 ship gate |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I5-R1.1` / `proof-install-undo-line-iter5-cancel-copy` pins both lines |
| failure modes | n/a | Unchanged surface: `src/uninstall/**`. No code path changes; #125 tracks the behavior |
| idempotency and retry | n/a | Unchanged surface: `src/setup/index.ts`. The iteration 3 first-run and rerun test still covers the printed line |
| authorization | n/a | Unchanged surface: `src/uninstall/**`. The confirmation prompt is the same |
| concurrency and ordering | n/a | Unchanged surface: `src/setup/index.ts`. The undo note stays the last summary entry |
| data lifecycle | obligation ↔ proof | `I5-R1.2` / `proof-install-undo-line-iter5-shared-folder-guide` keeps project files out of manual removal; `I5-R1.3` / `proof-install-undo-line-iter5-template-sync-and-forms` keeps `known-forms.json` append-only |
| external-dependency failure | n/a | Unchanged surface: `.github/workflows/pages.yml`. The published guide updates when `main` deploys |
| state transitions | n/a | Unchanged surface: `src/setup/config.ts`. No new install state |
| observability | obligation ↔ proof | `I5-R1.1` / `proof-install-undo-line-iter5-cancel-copy` puts the warning in the last line of both closings |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Changing what `uninstall` lists, or having setup refuse or warn about a shared folder. Tracked in #125.

## Pragmatic-guard refuses

- Refuse fixing `uninstall` in this PR. The PRD lists its behavior as a non-goal, and #125 holds the open choice between the two possible fixes.

## Acceptance

### Wave 1

- [x] Both undo lines hold the cancel clause (pairs with I5-R1.1, `proof-install-undo-line-iter5-cancel-copy`)
- [x] The guide says when to cancel and keeps project files in a shared folder (pairs with I5-R1.2, `proof-install-undo-line-iter5-shared-folder-guide`)
- [x] The `SKILL.md` copies match and `known-forms.json` is regenerated (pairs with I5-R1.3, `proof-install-undo-line-iter5-template-sync-and-forms`)
- [x] The six repo gates and the docs build exit 0 with `F8` fixed (pairs with I5-R2.1, `proof-install-undo-line-iter5-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Repo gates | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score && pnpm docs:build` | End of Wave 1 | exit 0 | Fix and rerun; do not ship |
| Spec obligations | `proof-install-undo-line-iter5-spec-obligations`: each obligation maps to one unique named proof, all nine dimensions land, every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `uninstall` or to setup's config checks | Out of mutate scope; #125 |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed. Under the pre-0.6 quiet-install contract, setup messages and skill text are outside the breaking CLI contract.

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
