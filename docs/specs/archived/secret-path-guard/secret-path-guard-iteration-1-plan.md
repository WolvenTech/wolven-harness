---
type: spec
title: Secret-path guard, iteration 1 (issue 103 bypass gaps)
description: Ordered work units for the iteration-1 spec, covering brace and colon-tail matching, guard error exit, and fail-closed hook wiring in both install modes.
status: deprecated
---

# Secret-path guard, iteration 1 (issue 103 bypass gaps) — plan

**Spec:** `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` (status `stable`).

## Structural gate

Every obligation R1.1–R4.1 names one proof with an evidence shape; R3.1 adds a manual Cursor check recorded in the PR. No obligation lacks a check. Gate holds.

## Finding → unit map

| Finding (PR #104 review) | Unit |
|---|---|
| Claude Code coverage per install mode | 05, 06 |
| Fail-closed acceptance must show runtime blocking | 03, 05 |
| Cap open question contradicts AC-1.3 | 01 |

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Brace expansion denies secret alternatives | — | `templates/.agents/hooks/secret-paths.mjs`, `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts` | spawn | [x] A spawned guard denies `cat {.env,README.md}`, `cat {x.pem,y}`, Glob `*.{pem,key}`, Grep `path`/`glob` `*.{pem,key}` and a word past 256 alternatives; it allows `ls docs/{adrs,runbooks}`, Glob `*.{md,mjs}` and `awk '{print $1}' file` — `proof-sp-it1-brace-shell-deny`, `proof-sp-it1-brace-glob-grep-deny`, `proof-sp-it1-brace-cap-deny`, `proof-sp-it1-brace-safe-allow` pass in `pnpm test` |
| 02 | Colon tails deny secret paths | 01 | `templates/.agents/hooks/secret-paths.mjs`, `test/secret-path-guard.test.ts` | spawn | [x] A spawned guard denies `git show HEAD:.env` and `scp prod:.env /dev/stdout`, and allows `git show HEAD:README.md` and `FOO=bar.txt cmd` — `proof-sp-it1-colon-deny`, `proof-sp-it1-colon-allow` pass in `pnpm test` |
| 03 | Guard exits 2 on an unhandled error | 02 | `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts` | inline | [x] A spawned guard with a forced internal error exits `2`, not `1` — `proof-sp-it1-guard-error-blocks` passes in `pnpm test` |
| 04 | **Wave 1 gate** | 01, 02, 03 | — | inline | [x] `pnpm build && pnpm test && pnpm lint && node dist/cli.js validate` exit 0 — abort before wave 2 on failure |
| 05 | Full install wires fail-closed hooks | 04 | `src/setup/runtimes.ts` (`cursorHooks`, `claudeSettingsJson`), `test/setup-hook-wiring.test.ts` | spawn | [x] A `layout: 'home'` setup writes Cursor entries with `"failClosed": true`, and the generated Claude command run via `sh -c` exits `2` with no `node` on `PATH` and with the script removed — `proof-sp-it1-cursor-failclosed` (config part), `proof-sp-it1-claude-unavailable-blocks` pass in `pnpm test` |
| 06 | Quiet-install hook blocks fail closed | 05 | `templates/.agents/skills/harness-init/references/layout.md` and `.agents/skills/harness-init/references/layout.md` (`### Claude Code hooks`, `### Cursor hooks`), `test/harness-init-layout.test.ts` | inline | [x] layout.md's Cursor block equals `quietGeneratedFiles` output with `"failClosed": true`, and its Claude guard command run via `sh -c` with no `node` on `PATH` exits `2` — `proof-iter1-cursor-guard` and `proof-sp-it1-quiet-install-hooks` pass in `pnpm test` |
| 07 | README snippets match generated config | 05 | `templates/.agents/hooks/README.md`, `test/setup-hook-wiring.test.ts` | spawn | [x] The README's Cursor and Claude Code snippets are byte-equal to the full-install config from `runtimes.ts` — `proof-sp-it1-readme-parity` passes in `pnpm test` |
| 08 | **Ship gate** and finding re-report | 06, 07 | — | inline | [x] `pnpm build && pnpm test && pnpm lint && pnpm comments && node dist/cli.js validate` exit 0 and `package.json` gains no dependency (`proof-sp-it1-regression-floor`); the Cursor manual check from R3.1 is listed for the PR's Manual test section; each finding in the map above is re-reported as `fixed`, `skipped` or `no_change_needed` |
| 09 | Guard runs through a symlinked path | 08 | `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts`, `known-forms.json` | inline | [x] A guard spawned through a symlinked hooks folder denies a `.env` read with exit `2`; the test fails on the old entry check — `proof-sp-it1-symlink-entry` passes; the ship-gate commands exit 0 |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **Wave 1** | 03 | Unit 04: build, test, lint, validate exit 0 — **abort before wave 2** on failure |
| **Ship** | 06, 07 | Unit 08: wave-1 gate plus `pnpm comments` and the regression floor — before handoff to `code-pr` |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|---|---|---|---|---|---|
| — | None open. `U-quiet-install-hooks`, `U-cursor-runtime-proof` and `U-prd-stable` were settled in the spec on 2026-11-30 | — | Non-blocking | — | — |

## Frontier order

Frontier: 01. Wave 1 runs 01 → 02 → 03 in sequence, because all three edit `secret-paths.mjs` or `secret-path-guard.mjs`, then gate 04. Wave 2 starts with 05; after it, 06 and 07 can run in parallel (their Owns don't overlap), then ship gate 08.

## Execution / resume section

### Unit 01 — Brace expansion denies secret alternatives

| Field | Value |
|-------|-------|
| Unit identifier | 01 — Brace expansion denies secret alternatives (frontier 1 of 8, wave 1) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R1.1–R1.4 — done (4 proof tests pass; subagent ac6f9f1d) |
| `HEAD` commit | `e9f9896` |
| `git status` summary | dirty — unrelated untracked `.qmd/*.lock.sqlite` only (isolated, not staged) |
| Intended diff scope | `templates/.agents/hooks/secret-paths.mjs`, `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts` |
| Decision on every discrepancy | resolved — `known-forms.json` hashes drift on every template edit (`proof-install-experience-known-forms`); regenerated once with `pnpm gen:known-forms` at the wave-1 gate (unit 04), not per unit |

### Unit 02 — Colon tails deny secret paths

| Field | Value |
|-------|-------|
| Unit identifier | 02 — Colon tails deny secret paths (frontier 2 of 8, wave 1) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R2.1–R2.2 — done (colon proofs pass; subagent a361f0eb) |
| `HEAD` commit | `e9f9896` |
| `git status` summary | dirty — unit 01's Owns (uncommitted, wave cadence) and this plan; unrelated `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `templates/.agents/hooks/secret-paths.mjs`, `test/secret-path-guard.test.ts` |
| Decision on every discrepancy | none — `known-forms.json` deferred to unit 04 per unit 01's decision |

### Unit 03 — Guard exits 2 on an unhandled error

| Field | Value |
|-------|-------|
| Unit identifier | 03 — Guard exits 2 on an unhandled error (frontier 3 of 8, wave 1) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R3.3 — done (`proof-sp-it1-guard-error-blocks` passes; the HEAD guard exits 1 under the same forced error) |
| `HEAD` commit | `e9f9896` |
| `git status` summary | dirty — units 01–02 Owns and this plan (wave cadence); `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts` |
| Decision on every discrepancy | none |

### Unit 04 — Wave 1 gate

| Field | Value |
|-------|-------|
| Unit identifier | 04 — Wave 1 gate (frontier 4 of 8) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | gate — done: `pnpm gen:known-forms` then build, test (1183 pass, 0 fail), lint, comments, validate all exit 0 |
| `HEAD` commit | `e9f9896` |
| `git status` summary | dirty — units 01–03 Owns, `known-forms.json`, this plan; `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `known-forms.json` only (regenerated) |
| Decision on every discrepancy | resolved — `known-forms.json` regenerated here, per unit 01 |

### Unit 05 — Full install wires fail-closed hooks

| Field | Value |
|-------|-------|
| Unit identifier | 05 — Full install wires fail-closed hooks (frontier 5 of 8, wave 2) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R3.1 (config part), R3.2 — proofs pass (subagent af58a581); `pnpm test` 1181/2: `proof-iter1-cursor-guard` (layout.md Cursor block) and `proof-secret-path-guard-manual-wiring-docs` (README, unit 07) |
| `HEAD` commit | `e7034bf` |
| `git status` summary | dirty — this plan only; `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `src/setup/runtimes.ts` (`cursorHooks`, `claudeSettingsJson`), `test/setup-hook-wiring.test.ts` |
| Decision on every discrepancy | escalated — the quiet install already wires both guards through harness-init (`layout.md`: ignored `.claude/settings.local.json` and `.cursor/hooks.json`, `quietGeneratedFiles`), which spec R3.4 missed; unit 06 blocked on the Human's call |

### Unit 06 — Quiet-install hook blocks fail closed

| Field | Value |
|-------|-------|
| Unit identifier | 06 — Quiet-install hook blocks fail closed (frontier 6 of 8, wave 2) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R3.4 (revised) — done: `test/harness-init-layout.test.ts` 19 pass, 0 fail |
| `HEAD` commit | `e7034bf` |
| `git status` summary | dirty — unit 05 Owns, this unit's Owns, `known-forms.json` (regenerated), spec/PRD/plan revision; `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | both `harness-init/references/layout.md` copies, `test/harness-init-layout.test.ts` |
| Decision on every discrepancy | resolved — Human chose to fix the existing harness-init wiring (2026-11-30); R3.4, AC-3.4 and this row revised; `proof-quiet-install-hook-paths` expectation updated to the `\|\| exit 2` form |

### Unit 07 — README snippets match generated config

| Field | Value |
|-------|-------|
| Unit identifier | 07 — README snippets match generated config (frontier 7 of 8, wave 2) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R3.5 — done (`proof-sp-it1-readme-parity` and `proof-secret-path-guard-manual-wiring-docs` pass; subagent a3951f0c) |
| `HEAD` commit | `e7034bf` |
| `git status` summary | dirty — units 05–06 work and docs, uncommitted (wave cadence); `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `templates/.agents/hooks/README.md`, `test/setup-hook-wiring.test.ts` |
| Decision on every discrepancy | none |

### Unit 08 — Ship gate and finding re-report

| Field | Value |
|-------|-------|
| Unit identifier | 08 — Ship gate and finding re-report (frontier 8 of 8) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R4.1 — done: `pnpm gen:known-forms`, build, test (1186 pass, 0 fail), lint, comments, validate all exit 0; `package.json` unchanged |
| `HEAD` commit | `e7034bf` |
| `git status` summary | dirty — wave 2 work, `known-forms.json`, spec/PRD/plan; `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `known-forms.json` (regenerated), import order in `test/harness-init-layout.test.ts` (`biome check --write`) |
| Decision on every discrepancy | resolved — lint import order fixed at the gate; known-forms regenerated here |

**PR manual test (R3.1):** in Cursor, rename `.agents/hooks/secret-path-guard.mjs`, ask the agent to read a file, and confirm Cursor blocks it.

**Finding re-report (PR #104 review):**

| Finding | Outcome |
|---|---|
| Claude Code coverage per install mode | fixed — full install via `setup`, quiet install via `harness-init`'s local files; both fail closed (units 05, 06) |
| Fail-closed acceptance must show runtime blocking | fixed — exit 2 proven with no `node`, no script and a thrown error (units 03, 05, 06); Cursor by manual check |
| Cap open question contradicts AC-1.3 | fixed — past 256 the whole call is denied (unit 01) |

### Unit 09 — Guard runs through a symlinked path

| Field | Value |
|-------|-------|
| Unit identifier | 09 — Guard runs through a symlinked path (added after the ship gate on the Human's ask, 2026-11-30) |
| Spec/plan paths | `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-spec.md` / `docs/specs/archived/secret-path-guard/secret-path-guard-iteration-1-plan.md` |
| Obligation / proof status | R3.6 — done: the proof passes, fails on the old check; build, test (1187 pass, 0 fail), lint, comments, validate exit 0 |
| `HEAD` commit | `8f53d9f` |
| `git status` summary | dirty — spec and plan only; `.qmd/*.lock.sqlite` isolated |
| Intended diff scope | `templates/.agents/hooks/secret-path-guard.mjs`, `test/secret-path-guard.test.ts`, `known-forms.json` |
| Decision on every discrepancy | resolved — code landed in `8f53d9f` before R3.6 was written; this row and R3.6 record it |
