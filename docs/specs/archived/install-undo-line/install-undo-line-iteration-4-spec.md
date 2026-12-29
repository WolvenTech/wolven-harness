---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 4
description: Review-fix delta for PR #124 making the install guide's removal steps read the configured harness folder, and warning in both undo lines and the guide to copy edited rules as well as skills before uninstall.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 4

**Source:** GitHub PR #124 review at commit `8c2dd13` (verdict Needs the Human), a delta against `docs/specs/archived/install-undo-line/install-undo-line-iteration-3-spec.md` (status `stable`)
**Human decision kept (2026-12-14):** the undo line names `wolven-harness uninstall` and links the guide's "Remove it by hand" steps. The reviewer asked to keep the link and fix the guide.
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-4-plan.md`), then `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter4-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `site/install.md` | yes | "Uninstall a quiet install" says to copy only changed skills and names `.wolven-harness/docs/`; "Remove it by hand" (steps 1–5) names `.wolven-harness/` throughout and never reads `harnessHome`. Both change. |
| `src/uninstall/discover.ts` | yes | Lines 310–320 slate every entry of the harness folder except `docs/`, so edited rules under `.agents/rules/` go too. Unchanged. |
| `src/setup/summary.ts` | yes | `QUIET_UNDO_LINE` says `copy any skill you edited`. Changes to name rules too. |
| `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md` | yes | Step 6 quiet line carries the same phrase. Both change; the copies stay byte-identical. |
| `known-forms.json` | yes | Append-only template hashes (pre-0.6 quiet-install contract). Regenerated. |
| `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | yes | Pin the undo strings. Updated; the setup test file gains a guide check. |

## Surface walk

- **In scope:** `site/install.md` ("Uninstall a quiet install" paragraph and "Remove it by hand" steps only), `src/setup/summary.ts` (`QUIET_UNDO_LINE` only), the two `harness-init` `SKILL.md` copies (Step 6 quiet line only), `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts`
- **Out of mutate scope (unchanged):** `src/uninstall/**`, `src/setup/index.ts`, other `site/` pages, other sections of `site/install.md`, earlier spec and plan files

## Design

### Review findings addressed

- **F6 (Blocking, `src/setup/summary.ts:228` via the linked guide; reopens F4):** the guide's hand-removal steps name `.wolven-harness/`, so with `harnessHome: ".client-harness"` they delete an unrelated folder and leave the install.
- **F7 (Blocking, `src/setup/summary.ts:228` and Step 6):** `uninstall` removes the whole harness folder except `docs/`, so an edited rule goes with it, but both undo lines warn only about skills.

### 1. Guide

- "Uninstall a quiet install": say it removes everything in the harness folder except `docs/`, edited skills and rules included, and to copy any skill or rule you changed before you confirm. Say it keeps the harness folder's `docs/`.
- "Remove it by hand": a new first step says to read `harnessHome` in `.wolven-harness.json`, which names the harness folder (`.wolven-harness/` by default), and to read that folder wherever the steps say `.wolven-harness/`. The other steps keep their content and move down one.

### 2. Undo lines

Replace `copy any skill you edited before you confirm` with `copy any skill or rule you edited before you confirm` in `QUIET_UNDO_LINE` and the Step 6 quiet line. Nothing else in either line changes.

## Requirements (obligation ↔ proof)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I4-R1.1 | The guide's "Remove it by hand" steps open by reading `harnessHome` from `.wolven-harness.json` before naming any file to remove, and its uninstall paragraph says to copy changed skills and rules (fixes `F6`, `F7`) | `proof-install-undo-line-iter4-guide` | New test in `test/setup-quiet-install.test.ts` reading `site/install.md` |
| I4-R1.2 | `QUIET_UNDO_LINE` and the Step 6 quiet line say `copy any skill or rule you edited before you confirm`, with the setup line still free of backticks and `linked`/`home` wording (fixes `F7`) | `proof-install-undo-line-iter4-rules-copy` | Updated tests in `test/setup-quiet-install.test.ts` and `test/skill-harness-init.test.ts` |
| I4-R1.3 | The two `SKILL.md` copies are byte-identical and `known-forms.json` is regenerated append-only (pre-0.6 quiet-install contract) | `proof-install-undo-line-iter4-template-sync-and-forms` | `test/skill-copies.test.ts` and `test/known-forms.test.ts` |
| I4-R2.1 | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0, with `F6` and `F7` marked fixed | `proof-install-undo-line-iter4-gates-pass` | Command output at the Wave 1 ship gate |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I4-R1.1` / `proof-install-undo-line-iter4-guide` and `I4-R1.2` / `proof-install-undo-line-iter4-rules-copy` pin the guide step and both strings |
| failure modes | n/a | Unchanged surface: `src/uninstall/**`. Copy and guide text only; no code path or error branch changes |
| idempotency and retry | n/a | Unchanged surface: `src/setup/index.ts`. The iteration 3 first-run and rerun CLI test still covers the printed line |
| authorization | n/a | Unchanged surface: `src/uninstall/**`. No permission or credential change |
| concurrency and ordering | obligation ↔ proof | `I4-R1.1` / `proof-install-undo-line-iter4-guide` checks the `harnessHome` step comes before the list of files to remove |
| data lifecycle | obligation ↔ proof | `I4-R1.1` / `proof-install-undo-line-iter4-guide` and `I4-R1.2` / `proof-install-undo-line-iter4-rules-copy` keep a custom harness folder and edited rules from being lost; `I4-R1.3` / `proof-install-undo-line-iter4-template-sync-and-forms` keeps `known-forms.json` append-only |
| external-dependency failure | n/a | Unchanged surface: `.github/workflows/pages.yml`. The published guide updates when `main` deploys, as for every guide change |
| state transitions | n/a | Unchanged surface: `src/setup/index.ts`. No new install or rerun state |
| observability | obligation ↔ proof | `I4-R1.2` / `proof-install-undo-line-iter4-rules-copy` keeps one visible removal instruction that names rules |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Changing what `wolven-harness uninstall` removes or keeps.
- Rewriting every `.wolven-harness/` mention in the guide; the new first step maps it to the configured folder.

## Pragmatic-guard refuses

- Refuse making `uninstall` keep edited rules. The ask is a safe undo line, and the reviewer asked for a warning.
- Refuse replacing each `.wolven-harness/` in the guide with a placeholder. One mapping step is clearer and keeps the default case readable.

## Acceptance

### Wave 1

- [x] The guide opens "Remove it by hand" with the `harnessHome` step and its uninstall paragraph names skills and rules (pairs with I4-R1.1, `proof-install-undo-line-iter4-guide`)
- [x] Both undo lines say `copy any skill or rule you edited before you confirm` (pairs with I4-R1.2, `proof-install-undo-line-iter4-rules-copy`)
- [x] The `SKILL.md` copies match and `known-forms.json` is regenerated (pairs with I4-R1.3, `proof-install-undo-line-iter4-template-sync-and-forms`)
- [x] The six repo gates exit 0 with `F6` and `F7` fixed (pairs with I4-R2.1, `proof-install-undo-line-iter4-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Repo gates | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` | End of Wave 1 | exit 0 | Fix and rerun; do not ship |
| Spec obligations | `proof-install-undo-line-iter4-spec-obligations`: each delta obligation maps to one unique named proof, all nine dimensions land, every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `wolven-harness uninstall` | Out of mutate scope |
| Edits to other `site/` pages | Out of mutate scope |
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
