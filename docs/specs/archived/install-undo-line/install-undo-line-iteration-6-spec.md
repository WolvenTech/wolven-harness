---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 6
description: Review-fix delta for PR #124 sending a harness folder shared with project files to an agent-led removal plan that uses the grilling skill, instead of uninstall or whole-folder deletion.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 6

**Source:** GitHub PR #124 review at commit `98ec0f4` (verdict Needs the Human), a delta against `docs/specs/archived/install-undo-line/install-undo-line-iteration-5-spec.md` (status `stable`)
**Human decision (2026-12-15):** when the project shares the harness folder, suggest a `grilling` session so an agent can learn the surface and settle a safe uninstall with the person. Further shared-folder edge cases go to [#125](https://github.com/WolvenTech/wolven-harness/issues/125), not to another round here.
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-6-plan.md`), then `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter6-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `src/uninstall/discover.ts` | yes | Lines 310–320 list only the top-level entries of the harness folder, so a project skill inside `.agents/` is never named. Unchanged; tracked in #125. |
| `site/install.md` | yes | Uninstall paragraph and hand-removal step 5 change; a new section covers a shared harness folder. |
| `src/setup/summary.ts` | yes | `QUIET_UNDO_LINE` swaps the cancel clause for the agent-led route. |
| `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md` | yes | The Step 6 quiet line changes the same way. The copies stay byte-identical. |
| `src/setup/skill-sets.ts` | yes | `grilling` is in the core set, so every install has it, even with `--skills none`. Unchanged. |
| `templates/.agents/skills/harness-remove/SKILL.md` | yes | Cleans up after `uninstall` has run. Unchanged. |
| `known-forms.json` | yes | Append-only template hashes (pre-0.6 quiet-install contract). Regenerated. |
| `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | yes | Pin the lines and the guide. Updated, with one new CLI test. |

## Surface walk

- **In scope:** `site/install.md` (uninstall and hand-removal sections, and the new section), `src/setup/summary.ts` (`QUIET_UNDO_LINE` only), the two `harness-init` `SKILL.md` copies (Step 6 quiet line only), `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts`
- **Out of mutate scope (unchanged):** `src/uninstall/**`, `src/setup/skill-sets.ts`, the `grilling` and `harness-remove` skills, other `site/` pages, earlier spec and plan files

## Design

### Review finding addressed

- **F9 (Blocking, `src/setup/summary.ts:228`, `site/install.md:65`, Step 6):** a project skill in `.config/.agents/skills/` is deleted although the list names only `.config/.agents`, so the cancel clause never applies. The guide also named `.agents/` as safe to remove whole.

### 1. Undo lines

Both quiet lines replace the cancel clause. They say to copy any skill or rule you added or edited, and that a project with its own files in the harness folder should not run `uninstall`, but ask its agent to use the grilling skill to sort out which files are theirs and agree on a safe removal.

### 2. Guide

- The uninstall and hand-removal sections point to the new section before their first action.
- "If your project shares the harness folder" says when it applies and gives a prompt to paste. The prompt forbids `uninstall` and any deletion before the person confirms, reads `harnessHome`, looks at every file including inside `.agents/`, asks about unclear files, and removes only the agreed list.

## Requirements (obligation ↔ proof)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I6-R1.1 | Both undo lines send a shared harness folder to the grilling skill instead of `uninstall`, and the setup line stays free of backticks and `linked`/`home` wording (fixes `F9`) | `proof-install-undo-line-iter6-agent-route-copy` | Updated pins in `test/setup-quiet-install.test.ts` and `test/skill-harness-init.test.ts` |
| I6-R1.2 | The guide points to the shared-folder section before either removal path acts, and the prompt covers nested files and waits for confirmation (fixes `F9`) | `proof-install-undo-line-iter6-shared-folder-guide` | Test reading `site/install.md` in `test/setup-quiet-install.test.ts` |
| I6-R1.3 | Setup with `--skills none` in a folder that already holds a project skill keeps that skill and ships `grilling`, so the route the line names exists | `proof-install-undo-line-iter6-shared-folder-cli` | New CLI test in `test/setup-quiet-install.test.ts` |
| I6-R1.4 | The two `SKILL.md` copies are byte-identical and `known-forms.json` is regenerated append-only (pre-0.6 quiet-install contract) | `proof-install-undo-line-iter6-template-sync-and-forms` | `test/skill-copies.test.ts` and `test/known-forms.test.ts` |
| I6-R2.1 | The six repo gates and `pnpm docs:build` exit 0, with `F9` marked fixed | `proof-install-undo-line-iter6-gates-pass` | Command output at the Wave 1 ship gate |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I6-R1.1` / `proof-install-undo-line-iter6-agent-route-copy` pins both lines |
| failure modes | n/a | Unchanged surface: `src/uninstall/**`. #125 tracks the behavior |
| idempotency and retry | n/a | Unchanged surface: `src/setup/index.ts`. The iteration 3 rerun test still covers the printed line |
| authorization | obligation ↔ proof | `I6-R1.2` / `proof-install-undo-line-iter6-shared-folder-guide`: the prompt allows no deletion before the person confirms |
| concurrency and ordering | obligation ↔ proof | `I6-R1.2` / `proof-install-undo-line-iter6-shared-folder-guide` checks the pointer comes before the first removal action |
| data lifecycle | obligation ↔ proof | `I6-R1.3` / `proof-install-undo-line-iter6-shared-folder-cli` covers a project skill inside `.agents/`; `I6-R1.4` / `proof-install-undo-line-iter6-template-sync-and-forms` keeps the hashes append-only |
| external-dependency failure | n/a | Unchanged surface: `.github/workflows/pages.yml`. The published guide updates when `main` deploys |
| state transitions | n/a | Unchanged surface: `src/setup/config.ts`. No new install state |
| observability | obligation ↔ proof | `I6-R1.1` / `proof-install-undo-line-iter6-agent-route-copy` puts the route in the last line of both closings |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Changing what `uninstall` lists or removes, and any further shared-folder edge case. Tracked in #125.

## Pragmatic-guard refuses

- Refuse a new removal skill, or a pre-uninstall mode in `harness-remove`. `grilling` ships in every install and a guide prompt gives it the context.

## Acceptance

### Wave 1

- [x] Both undo lines name the agent-led route (pairs with I6-R1.1, `proof-install-undo-line-iter6-agent-route-copy`)
- [x] The guide points to the shared-folder section first, and its prompt waits for confirmation (pairs with I6-R1.2, `proof-install-undo-line-iter6-shared-folder-guide`)
- [x] The shared-folder CLI test passes (pairs with I6-R1.3, `proof-install-undo-line-iter6-shared-folder-cli`)
- [x] The `SKILL.md` copies match and `known-forms.json` is regenerated (pairs with I6-R1.4, `proof-install-undo-line-iter6-template-sync-and-forms`)
- [x] The six repo gates and the docs build exit 0 with `F9` fixed (pairs with I6-R2.1, `proof-install-undo-line-iter6-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Repo gates | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score && pnpm docs:build` | End of Wave 1 | exit 0 | Fix and rerun; do not ship |
| Spec obligations | `proof-install-undo-line-iter6-spec-obligations`: each obligation maps to one unique named proof, all nine dimensions land, every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `uninstall`, `grilling` or `harness-remove` | Out of mutate scope |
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
