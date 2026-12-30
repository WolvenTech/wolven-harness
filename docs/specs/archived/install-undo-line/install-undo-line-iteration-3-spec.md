---
type: spec
title: Undo line in setup summary and harness-init closing — iteration 3
description: Review-fix delta for PR #124 replacing the inline manual-removal recipe with the uninstall command and a link to the install guide's hand-removal steps, so the undo copy names no fixed path and loses no edited file.
status: deprecated
---

# Undo line in setup summary and harness-init closing — iteration 3

**Source:** GitHub PR #124 review at commit `00b8a3c` (verdict Needs the Human), a delta against `docs/specs/archived/install-undo-line/install-undo-line-iteration-2-spec.md` (status `stable`)
**Human decision (2026-12-14):** end both closings with the uninstall command and a link to the guide's "Remove it by hand" steps, not an inline file list.
**Next:** `code-plan` (`docs/specs/archived/install-undo-line/install-undo-line-iteration-3-plan.md`), then `code-execute` (single wave)
**Named proof (this spec's own structural gate):** `proof-install-undo-line-iter3-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|--------------------------|
| `src/setup/summary.ts` | yes | `quietSummary()` holds two undo strings with a hard-coded `.wolven-harness/` and a docs-only save step. Replaced by one string with no path. |
| `src/setup/index.ts` | yes | Resolves the quiet home from `quietConfig.harnessHome` (lines 128–148). Unchanged. |
| `src/uninstall/remove.ts` | yes | Resolves `install.harnessHome` and keeps its `docs/`. Unchanged; the undo line now relies on it. |
| `site/install.md` | yes | "Uninstall a quiet install" and "Remove it by hand" (lines 57–76) cover a custom home, edited skills and rules, docs, links, and ignore lines. Unchanged; the undo line links to it. |
| `templates/.agents/skills/harness-init/SKILL.md`, `.agents/skills/harness-init/SKILL.md` | yes | Step 6 quiet and full undo lines. Both change; the files stay byte-identical. |
| `known-forms.json` | yes | Append-only hashes of past template forms (pre-0.6 quiet-install contract). Regenerated. |
| `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts` | yes | Pin the undo strings. Updated, with one new CLI test for a custom home. |

## Surface walk

- **In scope:** `src/setup/summary.ts` (undo string only), the two `harness-init` `SKILL.md` copies (Step 6 undo lines only), `known-forms.json`, `test/setup-quiet-install.test.ts`, `test/skill-harness-init.test.ts`
- **Out of mutate scope (unchanged):** `src/setup/index.ts`, `src/setup/runtimes.ts`, `src/uninstall/**`, `site/**`, the other `quietSummary` lines, and earlier spec and plan files

## Design

### Review findings addressed

- **F4 (Blocking, `src/setup/summary.ts:227`):** with `harnessHome: ".client-harness"`, the undo line still says to delete `.wolven-harness/`, which removes an unrelated folder and leaves the real install.
- **F5 (Blocking, `src/setup/summary.ts:228` and Step 6):** the manual steps save only docs, so an edited skill or rule is deleted.

### 1. Setup undo line

`quietSummary` returns one undo string in every case, as the sole entry of `notes`:

`To remove: run wolven-harness uninstall, which lists what it will remove, global skills included, and asks first; copy any skill you edited before you confirm. To remove it by hand instead, follow https://wolventech.github.io/wolven-harness/install#remove-it-by-hand.`

It names no folder, so a custom home cannot point it at the wrong place (`F4`). The uninstall command keeps the home's `docs/`, and the guide's hand-removal steps keep edited skills, rules and docs (`F5`).

### 2. `harness-init` Step 6

- Quiet install: ``To remove: run `wolven-harness uninstall`, which lists what it will remove, global skills included, and asks first; copy any skill you edited before you confirm. To remove it by hand instead, follow https://wolventech.github.io/wolven-harness/install#remove-it-by-hand.``
- Full install: `To remove: copy any docs, skills or rules you edited, revert the tracked files listed above, and delete the untracked harness files.`

Both `SKILL.md` copies stay byte-identical, and `pnpm gen:known-forms` appends the new hashes.

## Requirements (obligation ↔ proof)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| I3-R1.1 | `quietSummary` returns the section 1 string as the sole entry of `notes` whether or not links were created, with zero backticks and no `linked`/`home` wording (fixes `F4`, `F5`) | `proof-install-undo-line-iter3-setup-line` | Unit tests and the plain stdout snapshot in `test/setup-quiet-install.test.ts` |
| I3-R1.2 | Quiet setup with `.wolven-harness.json` setting `layout: "linked"` and `harnessHome: ".client-harness"` installs into `.client-harness/` and prints an undo line that names no `.wolven-harness/` path, on the first run and on a rerun (fixes `F4`) | `proof-install-undo-line-iter3-custom-home-cli` | New CLI test in `test/setup-quiet-install.test.ts` |
| I3-R2.1 | Step 6 holds the section 2 quiet and full lines after the three hand-back parts, keeping tracked-files reporting and the existing copy guards (fixes `F5`) | `proof-install-undo-line-iter3-init-lines` | Updated test in `test/skill-harness-init.test.ts`, with `test/quiet-install-copy.test.ts` unchanged |
| I3-R2.2 | The two `SKILL.md` copies are byte-identical and `known-forms.json` is regenerated append-only (pre-0.6 quiet-install contract) | `proof-install-undo-line-iter3-template-sync-and-forms` | `test/skill-copies.test.ts` and `test/known-forms.test.ts` |
| I3-R3.1 | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0, with `F4` and `F5` marked fixed | `proof-install-undo-line-iter3-gates-pass` | Command output at the Wave 1 ship gate |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | `I3-R1.1` / `proof-install-undo-line-iter3-setup-line` and `I3-R2.1` / `proof-install-undo-line-iter3-init-lines` pin the exact strings |
| failure modes | n/a | Unchanged surface: `src/setup/index.ts` and `src/uninstall/**`. The change is a string; no I/O or error branch is added |
| idempotency and retry | obligation ↔ proof | `I3-R1.2` / `proof-install-undo-line-iter3-custom-home-cli` checks the first run and a rerun |
| authorization | n/a | Unchanged surface: `src/uninstall/**`. Copy only; no permission or credential change |
| concurrency and ordering | obligation ↔ proof | `I3-R1.1` / `proof-install-undo-line-iter3-setup-line` keeps the note the sole and final entry of `summary.notes`; `I3-R2.1` / `proof-install-undo-line-iter3-init-lines` keeps the undo lines after the three hand-back parts |
| data lifecycle | obligation ↔ proof | `I3-R1.2` / `proof-install-undo-line-iter3-custom-home-cli` and `I3-R2.1` / `proof-install-undo-line-iter3-init-lines` keep the copy from naming a wrong folder or skipping edited skills, rules and docs; `I3-R2.2` / `proof-install-undo-line-iter3-template-sync-and-forms` keeps `known-forms.json` append-only |
| external-dependency failure | n/a | Unchanged surface: `site/**`. The guide URL is printed text; setup makes no network call |
| state transitions | obligation ↔ proof | `I3-R1.2` / `proof-install-undo-line-iter3-custom-home-cli` covers the custom-home install and its rerun |
| observability | obligation ↔ proof | `I3-R1.1` / `proof-install-undo-line-iter3-setup-line` and `I3-R2.1` / `proof-install-undo-line-iter3-init-lines` keep one visible removal instruction at the end of each closing |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|

None.

## Out of scope

- Other `quietSummary` lines that name `.wolven-harness/` (`QUIET_INSTALL_DESCRIPTION`, the harness-files line), the `--verbose` file list, and the score hint. They predate this PR and do not tell anyone to delete anything.
- Changes to `wolven-harness uninstall` or `site/install.md`.

## Pragmatic-guard refuses

- Refuse threading the configured home into the undo string. With the inline recipe gone, the line names no path.
- Refuse restating the guide's hand-removal steps inline. Three review rounds found gaps in the inline copy; the guide already covers every case.

## Acceptance

### Wave 1

- [x] `quietSummary` returns the section 1 line in both branches, matching the snapshot and clean-copy checks (pairs with I3-R1.1, `proof-install-undo-line-iter3-setup-line`)
- [x] The custom-home CLI test passes on the first run and the rerun (pairs with I3-R1.2, `proof-install-undo-line-iter3-custom-home-cli`)
- [x] Step 6 holds both section 2 lines after the three parts (pairs with I3-R2.1, `proof-install-undo-line-iter3-init-lines`)
- [x] The `SKILL.md` copies match and `known-forms.json` is regenerated (pairs with I3-R2.2, `proof-install-undo-line-iter3-template-sync-and-forms`)
- [x] The six repo gates exit 0 with `F4` and `F5` fixed (pairs with I3-R3.1, `proof-install-undo-line-iter3-gates-pass`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Repo gates | `pnpm build && pnpm test && pnpm lint && pnpm validate && pnpm comments && pnpm score` | End of Wave 1 | exit 0 | Fix and rerun; do not ship |
| Spec obligations | `proof-install-undo-line-iter3-spec-obligations`: each delta obligation maps to one unique named proof, all nine dimensions land, every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Changes to `wolven-harness uninstall` or `site/install.md` | Out of mutate scope |
| Rewording other `.wolven-harness/` mentions in setup output | Out of scope; they predate this PR |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed. Under the pre-0.6 quiet-install contract, setup messages and skill text are outside the breaking CLI contract, and `known-forms.json` carries the upgrade drift.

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
