---
type: spec
title: Docs written for their reader, spec
description: Freezes how the two writing skills ship as core, which flow names which skill, where In short blocks appear, and which templates lose their em dashes.
status: deprecated
---

# Docs written for their reader

**Source:** `docs/prds/archived/docs-audience-flows/docs-audience-flows-prd.md` (status `deprecated`, archived).
**Next:** `code-plan`, then `code-execute`, wave **1 → 2**.
**Run ID:** `daf-20261222-67cd668`
**Named proof (this spec's own structural gate):** `proof-docs-audience-flows-spec-obligations`

## Repository grounding

> **In short:** The harness has flows that write docs, but no writing skill. Two working skills exist in another Wolven repo and get generalized here.

| Surface | Present today | Role for this initiative |
|---------|---------------|--------------------------|
| `docs-for-agents`, `docs-for-humans` in this repo | no | Created from the copies in `marketing-site` |
| `CORE_SKILLS` in `src/setup/skill-sets.ts` | yes, 11 entries | Gains both skills |
| `applyTemplates` in `src/setup/apply.ts` | yes, creates missing paths only | Already keeps a repo's own copy |
| `templates/.agents/skills/` and `.agents/skills/` | yes, byte-identical by test | Every skill edit lands in both |
| `.claude/skills` | yes, one symlink to `.agents/skills` | Needs no change |
| `code-spec/references/approval-summary.md` | yes, mirrored in `create-prd` | Gains the reuse rule in both copies |
| `docs/WRITING-PROFILE.md` | yes | Unchanged: it governs layout, not prose |
| `wayfinder` credit line for an MIT source | yes | Pattern for the new credit lines |

## Surface walk

- **In scope:** the two skill folders in both trees; `src/setup/skill-sets.ts`; the writing steps of `create-prd`, `code-spec`, `code-plan`, `adr`, `research`, `pragmatic-guard`, `wayfinder`, `harness-init`, `code-pr`, `code-execute` and `journey-map`; the approval summary; the doc templates and worked examples those skills hold; `AGENTS.md`, `README.md`, `site/skills.md` and `site/layout.md`; `known-forms.json`, regenerated with `pnpm gen:known-forms` whenever a template changes, so uninstall recognizes the new files; the tests that cover them.
- **Out of mutate scope (unchanged):** `applyTemplates`, `validate`, `doctor` and `uninstall` code; `docs/WRITING-PROFILE.md`; `prototype`, `handoff`, `the-fool`, `the-jury`; `code-review`, `code-ci`, `code-commit`, `code-loop`, `orchestrate`, `grilling`, `qmd`, `harness-doctor`, `harness-remove`; every existing doc.

## Waves

```mermaid
flowchart TD
  A[Wave 1: both skills ship as core] --> G1{gate 1}
  G1 -->|fail| X[Stop and fix]
  G1 -->|pass| B[Wave 2: flows, approval summary, templates]
  B --> G2{gate 2}
  G2 -->|fail| X
  G2 -->|pass| P[Pull request]
```

## Requirements (obligation ↔ proof)

> **In short:** Four groups match the four user stories: install the skills, name the right one at each writing step, put plain summaries on long sections, and clean the templates.

### R1: Both skills ship as core (US-1)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|-------------|----------------|
| R1.1 | `CORE_SKILLS` lists both skills, so `setup` installs them with any set choice, `none` included | `proof-daf-core-install` | Test on `skillFolders` and a `setup --skills none` run |
| R1.2 | The shared list lives at `docs-for-humans/references/plain-speech.md`; both skills link it, and every relative link in the two folders resolves | `proof-daf-links-resolve` | Test that resolves each link in the template tree |
| R1.3 | A repo's own `SKILL.md` for either skill keeps its bytes after `setup` | `proof-daf-existing-copy-kept` | Test: write a custom copy, run `setup`, compare bytes |
| R1.4 | Each skill states the language order: what `AGENTS.md` states, then existing docs of the same kind, then English; commands, paths and identifiers stay as they are | `proof-daf-language-rule` | Test on both bodies |
| R1.5 | Neither skill nor the list names Linear, `linear-groom`, `DESIGN.md`, `docs/design.md` or `.agents/references/` | `proof-daf-no-repo-residue` | Test: no match in either folder |
| R1.6 | The skills and the list credit their MIT sources with repository and copyright holder | `proof-daf-credit` | Test on the credit lines |
| R1.7 | `AGENTS.md`, `README.md`, `site/skills.md` and `site/layout.md` list both skills and count thirteen core skills wherever they list or count them | `proof-daf-listed` | Test on the guide inventory, plus a grep |

### R2: Flows name the writing skill (US-2)

**What counts as writing (Human decision, 2026-12-22):** R2 reads AC-2.1 and AC-2.2 as covering prose a flow writes or rewords in a doc. It does not cover a step that only changes a status field, `superseded_by`, or an ADR reference, such as Promote and Supersede in `adr`. In AC-2.1, a map is a `docs/maps/` file that `wayfinder` writes. The JSON tree and generated HTML of `journey-map` are data and output, not docs.

| ID | Obligation | Named proof | Evidence shape |
|----|------------|-------------|----------------|
| R2.1 | `create-prd`, `code-spec`, `code-plan`, `adr`, `research`, `pragmatic-guard`, `wayfinder`, `harness-init` and `journey-map` each name `docs-for-agents` wherever they write or reword prose in a doc | `proof-daf-agent-routing` | Shared test helper run on each `SKILL.md` |
| R2.2 | `code-pr` names `docs-for-humans` at its Draft step, including the final pass against the list; `harness-init` names it for a README sentence it rewords | `proof-daf-human-routing` | Same helper |
| R2.3 | `code-execute` and its builder brief name `docs-for-humans` for a README and `docs-for-agents` for an agent or mixed doc a unit writes; `code-execute` also names `docs-for-agents` for the plan edits it makes itself | `proof-daf-execute-routing` | Same helper on both files |
| R2.4 | When the named skill is absent from the session skill list, the step still writes the doc by its own steps, template included, and the reply says that skill did not run | `proof-daf-absent-skill` | Same helper checks the fallback sentence |
| R2.5 | Both writing skills say that a heading, field or table a template or check requires stays, and the rules apply to the text inside it | `proof-daf-structure-wins` | Test on both bodies |

### R3: In short blocks (US-3)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|-------------|----------------|
| R3.1 | `docs-for-agents` requires an In short block on a `##` section with more than three paragraphs or a table of more than ten rows, and says it adds no fact the section lacks | `proof-daf-in-short-long` | Test on the body |
| R3.2 | `docs-for-agents` says a shorter section gets none | `proof-daf-in-short-short` | Test on the body |
| R3.3 | Both copies of the approval summary build from the file's In short blocks, keep everything required today, and fall back to the section text when a file has no block | `proof-daf-summary-reuse` | Test on the new rule, plus the existing approval-summary tests unchanged |

### R4: Clean templates (US-4)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|-------------|----------------|
| R4.1 | The PRD, spec, plan, ADR, note, session-note and PR body templates, the spec and plan examples, and the filled PR body in `code-pr` hold no em dash | `proof-daf-templates-clean` | Test over the file list |
| R4.2 | Those files keep the words of their headings, table columns and field names. Only the punctuation that replaces an em dash changes, such as the plan title, where `# <title> — plan` becomes `# <title>: plan` | `proof-daf-template-shape` | Diff read at gate 2, plus the existing shape tests |
| R4.3 | Only paths named in the surface walk change | `proof-daf-scope` | `git diff --name-only` against the merge-base at gate 2 |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|--------------|---------|
| validation | proof | R1.2, R1.5 and R4.1 are checked by tests |
| failure modes | proof | R2.4 covers a missing writing skill; R3.3 covers a file with no block |
| idempotency and retry | proof | R1.3; a second `setup` changes neither copy |
| authorization | n/a | Approval rules in `create-prd`, `code-spec` and `code-pr` are unchanged |
| concurrency and ordering | n/a | No runtime code runs in parallel; `applyTemplates` is unchanged |
| data lifecycle | n/a | Archiving in `pre-merge-closure.md` and removal in `uninstall` are unchanged |
| external-dependency failure | n/a | No dependency is added; `package.json` is unchanged |
| state transitions | n/a | Doc `status` rules in `docs/WRITING-PROFILE.md` are unchanged |
| observability | proof | R2.4: the reply names the skill that did not run |

## Unresolved

Every row carries the disposition recorded under the approved large run.

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-----------------|-------|-----------------|-------------|
| `U-long-table` | How many rows make a table long | Human | Non-blocking | More than ten rows; change the number in `docs-for-agents` if it proves wrong |
| `U-examples` | Whether worked examples count as templates | Human | Non-blocking | Yes, since agents copy from them |
| `U-stub-template` | Whether to clean `stub-template.md` | Human | Non-blocking | No; the PRD's list leaves it out |

## Out of scope

- Moving other Wolven repos onto the shipped copies.
- A validator for writing style.
- Lists of writing tells in other languages.

## Pragmatic-guard refuses

- A shared `.agents/references/` folder for one file: it would need new `setup`, `doctor` and `uninstall` handling. The list lives inside `docs-for-humans` instead.
- A third skill that chooses between the two.
- An option to install the harness without the writing skills.

## Acceptance

### Wave 1

- [x] R1.1 to R1.7 proofs pass
- [x] R2.5, R3.1 and R3.2 proofs pass, since they live in the new skills

### Wave 2

- [x] R2.1 to R2.4 proofs pass
- [x] R3.3 proof passes
- [x] R4.1 to R4.3 proofs pass

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-----------------|------|------|-------|
| Integrity | `pnpm build && pnpm validate` | End of each wave | exit 0 | Fix; do not proceed |
| Tests | `pnpm test` | End of each wave | exit 0 | Fix; do not proceed |
| Style | `pnpm lint`, `pnpm comments`, `pnpm score` | End of each wave | exit 0 | Fix; do not proceed |
| Guide | `pnpm docs:build` | End of wave 1 | exit 0 | Fix; do not proceed |
| Spec obligations | `proof-docs-audience-flows-spec-obligations`: each obligation has one proof, all nine dimensions land, every `n/a` names an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Rewriting existing docs in the new style | A separate ask |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed this initiative. ADR-007 leaves the set of skills, their text and set membership outside the public contract, and the choices above are reversible.
