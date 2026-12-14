---
type: spec
title: QMD 2.9.0 lock-file ignores
description: Ignore the QMD 2.9.0 SQLite lock files in this repo and in what setup ships, and document 2.9.0 as the tested QMD CLI.
status: deprecated
---

# QMD 2.9.0 lock-file ignores

**Source:** confirmed ask, issue [#115](https://github.com/WolvenTech/wolven-harness/issues/115): adopt QMD 2.9.0 as the tested CLI baseline and ignore its SQLite lock files.
**Next:** After the Human approves → `code-plan` → `code-execute`, one wave.
**Named proof (this spec's own structural gate):** `proof-qmd-290-lock-ignores-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|----------------------------|
| `.qmd/.gitignore` | yes, `index.sqlite*` | This repo's QMD ignore rules |
| `templates/.qmd/gitignore` | yes, `index.sqlite*` | Shipped rules; setup installs it as `.qmd/.gitignore` (`src/setup/apply.ts`) only when missing |
| `test/setup-qmd-ignore.test.ts` | yes | Proves a fresh setup ignores the index and keeps `.qmd/index.yml` trackable, and keeps an existing `.qmd/.gitignore` |
| `site/search.md` | yes | The search guide; Index lifecycle section |
| `.agents/rules/qmd-first.md` | yes | Holds the lexical bootstrap (`qmd update`, no `qmd embed`) and the live-file read after `qmd get` |

## Surface walk

- **In scope:** `.qmd/.gitignore`, `templates/.qmd/gitignore`, `test/setup-qmd-ignore.test.ts`, `site/search.md`.
- **Out of mutate scope (unchanged):** `src/setup/apply.ts` (create-only install), `.agents/rules/qmd-first.md` and its template copy, `src/doctor/**`, and any automatic QMD install (issue #111).

## Requirements (obligation ↔ proof)

### R1 — Lock files are ignored

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | `.qmd/.gitignore` and `templates/.qmd/gitignore` both ignore `index.sqlite*`, `index.yml.lock.sqlite*` and `.qmd-embed.lock.sqlite*`, and neither ignores `index.yml` | `proof-qmd-290-lock-ignores-rules` | `git check-ignore` in this repo for each lock file and its `-wal`, `-shm` and `-journal` companions; `.qmd/index.yml` is not ignored |
| R1.2 | A fresh setup writes those rules, and Git ignores every lock file and companion while `.qmd/index.yml` stays trackable; an existing `.qmd/.gitignore` is still kept | `proof-qmd-290-lock-ignores-setup` | `test/setup-qmd-ignore.test.ts` |

### R2 — Tested CLI version

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | `site/search.md` names QMD 2.9.0 as the tested CLI version, names the lock files it creates, and keeps the lexical bootstrap and ADR-first live-file read | `proof-qmd-290-lock-ignores-guide` | Inspect `site/search.md`; `pnpm docs:build` exits 0 |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation | R1.2 |
| failure modes | n/a | `src/setup/apply.ts` unchanged; a template copy cannot fail differently |
| idempotency and retry | obligation | R1.2: setup stays create-only and keeps a consumer's `.qmd/.gitignore` |
| authorization | n/a | No auth surface; `src/setup/apply.ts` unchanged |
| concurrency and ordering | n/a | The lock files come from QMD itself; this initiative only ignores them |
| data lifecycle | obligation | R1.1: local SQLite files stay out of Git; `.qmd/index.yml` stays tracked |
| external-dependency failure | n/a | No install or version check is added; `src/doctor/**` unchanged |
| state transitions | n/a | `src/setup/apply.ts` unchanged |
| observability | n/a | `src/setup/summary.ts` unchanged |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|
| — | none | — | — | — |

## Out of scope

- Installing QMD automatically, or checking its version (issue #111).
- Rewriting an existing consumer `.qmd/.gitignore`.

## Pragmatic-guard refuses

- A version check in `doctor` for QMD 2.9.0.

## Acceptance

### Wave 1

- [x] R1.1: both ignore files hold the three patterns; `git check-ignore` passes in this repo
- [x] R1.2: `pnpm test` passes, including `test/setup-qmd-ignore.test.ts`
- [x] R2.1: `site/search.md` names 2.9.0; `pnpm docs:build` exits 0

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Integrity | `pnpm build && pnpm validate` | End of wave 1 | exit 0 | Fix; do not proceed |
| Tests and lint | `pnpm test`, `pnpm lint`, `pnpm comments` | End of wave 1 | exit 0 | Fix; do not proceed |
| Spec obligations | `proof-qmd-290-lock-ignores-spec-obligations`: each acceptance box pairs with an R row; all nine landings; every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Automatic QMD install | Issue #111 |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed this initiative.
