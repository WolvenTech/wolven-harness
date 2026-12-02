---
type: spec
title: Worktree-ready harness wiring
description: Guarded Claude Code hook commands that warn or fail closed when the harness home is missing, new validate rules for worktree wiring, and a doctor finding with a harness-doctor repair for old commands.
status: stable
---

# Worktree-ready harness wiring

**Source:** `docs/prds/worktree-ready-wiring/worktree-ready-wiring-prd.md`
(status `stable`), issue #109.
**Next:** After the Human approves → `code-plan` → `code-execute`, waves
**1 → 2 → 3**.
**Named proof (this spec's own structural gate):** `proof-worktree-ready-wiring-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|----------------------------|
| `templates/.agents/skills/harness-init/references/layout.md` (and its installed copy) | yes | Holds the quiet-install `.claude/settings.local.json` hook commands and the `.worktreeinclude` list that `harness-init` writes. The SessionStart command already has the existence check from this branch. |
| `templates/.agents/hooks/README.md` | yes | Documents the hook wiring for consumers. |
| `src/setup/runtimes.ts` (`claudeSettingsJson`) | yes | Writes the full-install `.claude/settings.json` guard command: `node "$CLAUDE_PROJECT_DIR/.agents/hooks/secret-path-guard.mjs" \|\| exit 2`. |
| `templates/.agents/hooks/secret-path-guard.mjs`, `worktree-parity.mjs` | yes | The two hook scripts; their behavior when present is unchanged. |
| `src/validate/` (`spine.ts`, `index.ts`, `report.ts`) | yes | Validate checks and finding codes; `harness-ignored` already asks git about ignore state. |
| `src/doctor/runtime-checks.ts`, `src/doctor/report.ts` | yes | Doctor finding codes and checks. |
| `templates/.agents/skills/harness-doctor/SKILL.md` | yes | Turns doctor findings into Human-approved repairs. |
| the quiet-install contract ADR | yes, `stable` | Lists validate finding codes and doctor finding codes as public contract; its change policy needs a superseding ADR for contract changes. |
| `test/harness-init-layout.test.ts`, `test/setup-hook-wiring.test.ts`, `test/worktree-parity.test.ts`, `test/secret-path-guard.test.ts` | yes | Existing proofs for hook commands and scripts. |
| Orca `.worktreeinclude` behavior | probed 2026-12-02 | Copies a listed path only when it is gitignored, like Claude Code (PRD evidence). |

Terms reused as they are: **harness home** (the quiet-install contract ADR), **quiet install**,
**full install**, **secret guard**, **parity hook**. New term:
**guarded hook command** — a hook command that checks its script exists
before running `node`, and handles the missing case itself.

## Surface walk

- **In scope:** the two Claude Code hook commands in `layout.md` (template
  and installed copy) and in `src/setup/runtimes.ts`; `.worktreeinclude`
  contents in `layout.md`; `templates/.agents/hooks/README.md`; a new
  `src/validate/worktree.ts` wired into `runValidate`; a new doctor finding
  in `src/doctor/`; `templates/.agents/skills/harness-doctor/SKILL.md` and its
  installed copy; `known-forms.json`; tests; the guide page that lists
  validate and doctor codes under `site/`.
- **Out of mutate scope (unchanged):** the hook scripts
  `secret-path-guard.mjs`, `secret-paths.mjs`, `worktree-parity.mjs`;
  Cursor's `.cursor/hooks.json` wiring; other runtimes; `setup`'s quiet vs
  full mode selection (#110); QMD (#111).

## Waves

```mermaid
flowchart TD
  A[Wave 1: guarded hook commands] --> G1{pnpm test + validate}
  G1 -->|abort| X[Stop — fix before continuing]
  G1 -->|pass| B[Wave 2: validate worktree rules]
  B --> G2{pnpm test + validate + ADR stable}
  G2 -->|abort| X
  G2 -->|pass| C[Wave 3: doctor finding + harness-doctor repair]
  C --> G3{pnpm test + validate + lint + comments}
  G3 -->|abort| X
```

A failed gate aborts before the next wave starts. Wave 2 also waits on the
ADR below reaching `stable`.

## Requirements (obligation ↔ proof)

### R1 — Guarded SessionStart command (US-1)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | With the parity script present, the documented SessionStart command runs it, and prints nothing for a complete folder. | `proof-wtr-parity-present` | test runs the command from `layout.md` with `sh -c` against a fixture home |
| R1.2 | With the harness home missing, the command prints one `systemMessage` naming `.wolven-harness/` and the next step, writes nothing to stderr, and exits 0. | `proof-wtr-parity-missing` | existing test in `test/harness-init-layout.test.ts`, extended to assert empty stderr |

### R2 — Guarded secret-guard command, fail closed (US-2)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | The quiet-install PreToolUse command and the full-install command in `claudeSettingsJson` both run the guard when it exists and keep `\|\| exit 2` for a guard that fails to start. | `proof-wtr-guard-present` | test runs each command with a fixture guard and a payload; asserts allow and deny match the script |
| R2.2 | When the guard script is missing, the command exits 2 with a stderr message that names the missing harness home (or `.agents/hooks/` in a full install) and the next step, and contains no node stack trace. | `proof-wtr-guard-missing` | test runs each command with no script; asserts exit 2 and the message |
| R2.3 | `layout.md` template and installed copy stay byte-identical, and the hooks README states both missing-home behaviors. | `proof-wtr-docs-in-step` | existing byte-equality test plus a text assertion on the README |

### R3 — Validate worktree rules (US-3)

All four rules live in `src/validate/worktree.ts` and run only when the
install has Claude Code wired.

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R3.1 | `worktree-hooks-untracked`: the hooks folder (`<harnessHome>/.agents/hooks/`, or `.agents/hooks/` in a full install) exists but git tracks none of its scripts. Message names the folder to commit. It is a warning while no commit has ever touched the hooks folder (a new install validates before its first commit), and an error once one has. | `proof-wtr-rule-untracked` | fixture repo with untracked hooks fails; tracked passes |
| R3.2 | `worktreeinclude-drift` (error): `.worktreeinclude` lists a path that is not gitignored (worktree tools never copy it), or a harness local-only entry point (`CLAUDE.local.md`, `.claude/rules/`, `.claude/settings.local.json`, linked `.claude/skills/<name>`) exists on disk and is not listed. Each finding names the path to add or remove. A listed path that is ignored but absent (a CI checkout) is not a finding. | `proof-wtr-rule-include` | fixtures: listed non-ignored path, missing entry point, CI checkout with ignored absent paths |
| R3.3 | `hook-command-unguarded` (error): a Claude Code hook command in `.claude/settings.json` or `.claude/settings.local.json` that runs a harness hook script is not the guarded form for that script. Message names the command and states the guarded form. | `proof-wtr-rule-unguarded` | fixture with the old commands fails; guarded commands pass |
| R3.4 | `hook-target-missing` (error): such a command points at a hook script that does not exist on disk. | `proof-wtr-rule-dangling` | fixture command naming a removed script fails |
| R3.5 | A settings file that is absent is skipped without a finding; invalid JSON in it is one `hook-command-unguarded` finding naming the file. | `proof-wtr-rule-absent-settings` | fixture with no `settings.local.json`, and one with broken JSON |
| R3.6 | `layout.md`'s `.worktreeinclude` row drops `.wolven-harness/.agents/hooks/`, which is not ignored and so never copied; the hooks reach worktrees through git. | `proof-wtr-include-row` | text assertion on the layout row |

### R4 — Doctor finding and harness-doctor repair (US-4)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R4.1 | `doctor-hook-unguarded` (error) fires for each harness hook command in Claude settings that is not the guarded form, naming file and command. | `proof-wtr-doctor-finding` | doctor test against a fixture with old commands |
| R4.2 | `harness-doctor` offers one approval per finding; on Yes it replaces that command string only and keeps every other key, entry and formatting-independent value; on No the file is unchanged and the closing summary keeps the finding failing. | `proof-wtr-doctor-repair` | skill contract test on `SKILL.md` text: the repair row, its question, and the declined summary line |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation | R3.1–R3.5: four rules, absent settings skipped, broken JSON reported. |
| failure modes | obligation | R1.2 (parity warns, exit 0) and R2.2 (guard blocks with exit 2 and a reason). |
| idempotency and retry | obligation | R4.2: a repaired command is already guarded, so a rerun of `doctor` raises no finding; `validate` is read-only. |
| authorization | obligation | R2.2: the secret guard never lets a call through when it cannot run. |
| concurrency and ordering | n/a | `validate` and `doctor` are single-process reads; hook commands are independent per call. No change to `src/setup/apply.ts` ordering. |
| data lifecycle | obligation | R4.2: the repair edits one string in `.claude/settings.local.json`, which stays local-only and ignored. |
| external-dependency failure | obligation | R2.2 covers a missing script; R2.1 keeps `\|\| exit 2` for missing `node`. Git missing is the existing `validate` failure ("claim gate requires git"), unchanged in `src/validate/index.ts`. |
| state transitions | obligation | R4.2: a command moves unguarded → guarded only on the Human's Yes. |
| observability | obligation | R1.2, R2.2, R3.x: every finding and message names the path and the next step. |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|
| None | — | — | — | — |

Resolved 2026-12-02: the five new codes ship as errors in the first release. The Human waives change-policy step 2 (the deprecation-warning release), as the quiet-install contract ADR did on 2026-11-03; one `BREAKING CHANGE` commit is the only notice.

## Out of scope

- Plain `git worktree add`, Codex, Cursor and other runtimes in worktrees.
- Copying or repairing the harness home into a worktree.
- Changing the hook scripts themselves.
- Full-install choice in `setup` (#110) and QMD install (#111).

## Pragmatic-guard refuses

- A config switch to turn the new rules off; the existing `ignore` config in
  `validate` is the only opt-out.
- A shared hook-runner wrapper script; the guarded command lives inline in
  the settings so it works when the home is missing.
- Rewriting `.worktreeinclude` from `validate`; it reports, `harness-init`
  and the Human write.

## Acceptance

### Wave 1

- [x] R1.1 — `proof-wtr-parity-present` passes in `pnpm test`
- [x] R1.2 — `proof-wtr-parity-missing` passes in `pnpm test`
- [x] R2.1 — `proof-wtr-guard-present` passes in `pnpm test`
- [x] R2.2 — `proof-wtr-guard-missing` passes in `pnpm test`
- [x] R2.3 — `proof-wtr-docs-in-step` passes in `pnpm test`

### Wave 2

- [x] R3.1 — `proof-wtr-rule-untracked` passes in `pnpm test`
- [x] R3.2 — `proof-wtr-rule-include` passes in `pnpm test`
- [x] R3.3 — `proof-wtr-rule-unguarded` passes in `pnpm test`
- [x] R3.4 — `proof-wtr-rule-dangling` passes in `pnpm test`
- [x] R3.5 — `proof-wtr-rule-absent-settings` passes in `pnpm test`
- [x] R3.6 — `proof-wtr-include-row` passes in `pnpm test`

### Wave 3

- [x] R4.1 — `proof-wtr-doctor-finding` passes in `pnpm test`
- [x] R4.2 — `proof-wtr-doctor-repair` passes in `pnpm test`

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Tests | `pnpm test` | End of each wave | exit 0 | Fix; do not proceed |
| Integrity | `pnpm build && pnpm validate` (`harness:validate`) | End of each wave | exit 0 | Fix; do not proceed |
| Lint and comments | `pnpm lint` and `pnpm comments` | End of wave 3 | exit 0, no new warning | Fix |
| Template forms | `pnpm gen:known-forms` leaves no diff after the last template edit | End of each wave | no diff | Regenerate and commit |
| ADR | The superseding ADR is `stable` | Before wave 2 | `validate` claims pass | Do not start wave 2 |
| Spec obligations | `proof-worktree-ready-wiring-spec-obligations` — every acceptance box names one obligation and one proof; all nine landings; the `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Choosing quiet or full at `setup` | #110 |
| Installing QMD | #111 |
| Repairing hook commands from `setup` | `setup` creates only missing paths (AGENTS.md rule); repair is `harness-doctor` |
| An executable plan from this skill | `code-plan` only |

## ADR

Owed. the quiet-install contract ADR lists `validate` and `doctor` finding codes as public
contract, so adding `worktree-hooks-untracked`, `worktreeinclude-drift`,
`hook-command-unguarded`, `hook-target-missing` and `doctor-hook-unguarded`
needs an ADR that supersedes the quiet-install contract ADR, written with the `adr` skill. It records
the step-2 waiver above.

Recorded as ADR-008 (`docs/adrs/adr-008-worktree-wiring-contract.md`), `stable` since 2026-12-02.
