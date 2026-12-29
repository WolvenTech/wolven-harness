---
type: spec
title: Harness 0.6 — Lean Setup, Cynefin Routing, TLC Specs & In-Place ADRs — plan
description: Ordered vertical work units, wave stops, and Human gates to execute docs/specs/harness-06/harness-06-spec.md.
status: stable
---

# Harness 0.6 — Lean Setup, Cynefin Routing, TLC Specs & In-Place ADRs — plan

**Source:** `docs/specs/harness-06/harness-06-spec.md` (`status: stable`)
**Runtime dependencies:** `yaml` and `@clack/prompts` only (zero new npm runtime dependencies).

## Structural gate

- Spec `docs/specs/harness-06/harness-06-spec.md` is locked (`status: stable`) and passes `proof-harness-06-spec-obligations`.
- All 23 obligations (`R1.1`–`R1.8`, `R2.1`–`R2.8`, `R3.1`–`R3.4`, `R4.1`–`R4.3`) map 1:1 to a unique named proof (`proof-harness-06-*`) and are covered by vertical work units below.
- All nine dimensions are landed in the spec; `observability` is explicitly `n/a` (unchanged reporting surface).
- Wave boundaries (`Wave 1 → Wave 2 → Wave 3 → Wave 4`) end in mandatory `inline` STOP gate units (`05`, `10`, `13`, `16`).
- Blocking open questions (`U-pr134-adr-order`, `U-specs-qmd-indexing`) and the non-blocking benchmark question (`U-lean-vs-swarm-benchmark`) are carried verbatim into `## Unresolved` with Human decisions recorded as received.

## Work units

| # | Unit | Depends | Owns | Subagent | Done when |
|---|------|---------|------|----------|-----------|
| 01 | Record disposition `U-pr134-adr-order` & promote 0.6 ADRs | — | `docs/adrs/**`, `docs/specs/harness-06/harness-06-plan.md` | `inline` | [ ] `U-pr134-adr-order` disposition recorded; the two draft 0.6 ADRs (`adr-NNN-<slug>`) are promoted to `stable` via the `adr` skill (with the 0.6 contract ADR superseding the previous quiet install contract or PR #134's ADR per disposition) and `pnpm validate` exits 0 (`R1.1` / `proof-harness-06-adr-promotion`) |
| 02 | Consolidate `wolven-*` base skills, catalogue `wolven-loop`, `wolven-swarm` v1 & remove retired skills | 01 | `.agents/skills/**`, `templates/.agents/skills/**`, `renderer/sync.mjs` (manifest key only) | `spawn` | [ ] Base skills consolidated under `wolven-*` (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`), `wolven-loop` moved to catalogue with zero `code-ci` refs, retired skills removed from base/templates, and `qmd`/`pragmatic-guard`/vendor skills preserved (`R1.2` / `proof-harness-06-skill-consolidation`, `R1.3` / `proof-harness-06-wolven-skill-behaviors`, `R1.4` / `proof-harness-06-swarm-v1-contract`, `R1.5` / `proof-harness-06-catalogue-loop`) |
| 03 | Author always-loaded Cynefin router rule | 01 | `.agents/rules/**`, `templates/.agents/rules/**` | `spawn` | [ ] Always-loaded ~10–12 line Cynefin router rule written in `.agents/rules/` and `templates/.agents/rules/` with 1 micro-example per domain, QMD-first + direct `docs/adrs/` fallback → `pragmatic-guard`, `wolven-adr` durable-ADR boundary, "Só faz" bypass, and local-commit vs. `git push` confirmation guard (`R1.6` / `proof-harness-06-cynefin-router-rule`) |
| 04 | Update `src/` skill references, `skill-sets.ts`, and frozen legacy 0.4/0.5 skill manifest | 02 | `src/setup/skill-sets.ts`, `src/uninstall/discover.ts`, `src/skills/**`, `src/setup/{options,summary,types,config}.ts`, `src/doctor/**`, `test/**` (skill-set & uninstall tests), necessary R1.2/R1.7 references and integration in `src/**`, `templates/**`, `test/**`, `docs/**` | `spawn` | [ ] `src/setup/skill-sets.ts` and all `src/` skill references match the 0.6 roster with zero stale retired base refs, `src/uninstall/discover.ts` preserves the frozen 0.4/0.5 manifest (including `orchestrate` and `code-loop`), `setup`/`wolven-guide` surface the cleanup offer, and unit tests pass (`R1.7` / `proof-harness-06-src-skill-refs`, `R1.8` / `proof-harness-06-legacy-skill-manifest`) |
| 05 | **Wave 1 gate** | 02, 03, 04 | — | `inline` | [ ] Units 01–04 proofs (`R1.1`–`R1.8`) verified and `pnpm test && pnpm lint && pnpm validate` PASS; failure → **abort** before Wave 2 |
| 06 | Fix `Property.key` false positive in `secret-paths.mjs`, add shared `SessionStart` reminder & Antigravity protojson `PreToolUse` adapter | 05 | `templates/.agents/hooks/**`, `.agents/hooks/**`, `test/secret-paths*.test.ts`, `test/hooks*.test.ts` | `spawn` | [ ] `secret-paths.mjs` allows `Property.key` / `item.key` expressions while deterministically blocking real `.key`/secret files, shared lightweight Node `SessionStart` reminder hook added, and `secret-path-guard.mjs` emits exit `2`/deny JSON (Claude/Cursor/Codex) or exit `0` + strict camelCase protojson `{"decision":"deny"}` (Antigravity) with passing unit tests (`R2.8` / `proof-harness-06-secret-guard-property-key`, hook scripts of `R2.7` / `proof-harness-06-runtime-hooks-3layer`) |
| 07 | Implement dynamic TLC GitHub tarball fetcher (`fetch` + `tar -tzf`, `LICENSE`, `python3` warning, offline fallback) | 05 | `src/setup/tlc*.ts`, `test/tlc*.test.ts` | `spawn` | [ ] Dynamic TLC fetcher downloads `codeload.github.com` tarball via Node built-in `fetch` + `tar`, discovers `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and `LICENSE` regardless of root prefix, extracts only those into `.wolven-harness/.agents/skills/`, preserves root `.specs/`, warns non-blockingly if `python3` (3.8+) is absent, falls back cleanly when offline, adds zero npm deps, and passes fetcher unit tests (`R2.5` / `proof-harness-06-tlc-direct-fetch`) |
| 08 | Wire Layer 1 native 4-runtime rules (`rulesMode` fix) and Layer 2/3 hooks across Claude Code, Cursor, Codex (incl. `/hooks` trust hint), and Antigravity | 06 | `src/setup/runtimes.ts`, `src/doctor/runtime-checks.ts`, `test/runtimes*.test.ts` | `spawn` | [ ] `src/setup/runtimes.ts` (`rulesMode` fixed so `inline` runtimes do not suppress Claude/Cursor native rules) wires Layer 1 inline rules/discovery and Layer 2/3 hooks across Claude, Cursor, Codex, and Antigravity, keeps 5 secondary runtimes on `AGENTS.md` fallback, includes the 1-line Codex `/hooks` trust hint, and passes runtime/hook wiring tests (`R2.4` / `proof-harness-06-primary-runtime-wiring`, `R2.7` / `proof-harness-06-runtime-hooks-3layer`) |
| 09 | Implement 2-phase single-ok `setup` (`--offline`, marked `AGENTS.md`, uniform `.wolven-harness/`, TLC Phase 2 call, `qmd` `PATH` check/`qmd update` + direct `docs/adrs/` fallback) | 07, 08 | `src/setup/{index,options,apply,summary,render-wolven}.ts`, `src/doctor/env-checks.ts`, `test/setup*.test.ts` | `spawn` | [ ] `setup` presents one summary + single ok, runs Phase 1 atomic `.wolven-harness/` writes uniformly for empty/existing repos (`--offline` supported) with idempotent `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` `AGENTS.md` markers, runs Phase 2 TLC fetch + `qmd` `PATH` check (`qmd update` if present, direct `docs/adrs/` fallback + 1-line install command if absent, zero global installs), and passes integration tests (`R2.1` / `proof-harness-06-single-ok-setup`, `R2.2` / `proof-harness-06-agents-md-markers`, `R2.3` / `proof-harness-06-uniform-quiet-layout`, `R2.6` / `proof-harness-06-qmd-path-check`) |
| 10 | **Wave 2 gate** | 06, 07, 08, 09 | — | `inline` | [ ] Units 06–09 proofs (`R2.1`–`R2.8`) verified and `pnpm build && pnpm test && pnpm lint && pnpm validate` PASS; failure → **abort** before Wave 3 |
| 11 | Record disposition `U-specs-qmd-indexing` | 10 | `docs/specs/harness-06/harness-06-plan.md` (Unresolved table) | `inline` | [ ] `U-specs-qmd-indexing` disposition recorded by Human, unblocking `.qmd/index.yml` `.specs/` indexing scope for Unit 12 |
| 12 | Implement in-place ADR detection, strict-on-harness / warn-on-client `validate`, #137 deprecated-ADR QMD exclusion, `wolven-adr` neighbor-format check, and 1-line ADR-free audit hint | 11 | `src/validate/**`, `src/setup/adr*.ts`, `src/setup/summary.ts`, `templates/.qmd/**`, `test/validate*.test.ts`, `test/adr*.test.ts` | `spawn` | [ ] `setup` detects in-place ADR folders and indexes per `U-specs-qmd-indexing`, `validate` enforces strict rules on harness ADRs and detects-and-warns on legacy/unfilterable client ADRs without migration, QMD excludes `deprecated`/superseded ADRs (#137), `wolven-adr` inspects neighbor ADR format + `.specs/STATE.md` boundary, ADR-free repos emit the 1-line `wolven-guide` audit hint, and tests pass (`R3.1` / `proof-harness-06-inplace-adr-detection`, `R3.2` / `proof-harness-06-adr-neighbor-format`, `R3.3` / `proof-harness-06-qmd-deprecated-exclusion`, `R3.4` / `proof-harness-06-no-adr-hint`) |
| 13 | **Wave 3 gate** | 12 | — | `inline` | [ ] Units 11–12 proofs (`R3.1`–`R3.4`) verified and `pnpm build && pnpm test && pnpm lint && pnpm validate` PASS; failure → **abort** before Wave 4 |
| 14 | Sync `site/`, `AGENTS.md`, and `CONTRIBUTING.md` | 13 | `site/**`, `AGENTS.md`, `CONTRIBUTING.md` | `spawn` | [ ] `site/`, `AGENTS.md`, and `CONTRIBUTING.md` updated for 0.6 skills, 2-phase setup, 3-layer hooks, and in-place ADRs, and `pnpm docs:build` exits 0 (`R4.3` / `proof-harness-06-docs-sync`) |
| 15 | Run 4-runtime clean-session acceptance matrix (4 calibrated Cynefin prompts + fail-closed `PreToolUse` deny smoke test + Claude `/compact` retention check) | 13 | — | `inline` | [ ] Clean-session acceptance log recorded for Claude Code, Cursor, Codex, and Antigravity confirming all 4 calibrated Cynefin routes, fail-closed `PreToolUse` deny (Antigravity exit `0` + protojson deny; Cursor `.cursor/hooks.json`), and Claude `/compact` retention (`R4.2` / `proof-harness-06-clean-session-4-runtimes`) |
| 16 | **Wave 4 / Ship gate** | 14, 15 | — | `inline` | [ ] All automated gates (`pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate` — `R4.1` / `proof-harness-06-full-automated-gates`), 4-runtime clean-session acceptance (`R4.2` / `proof-harness-06-clean-session-4-runtimes`), and docs build (`pnpm docs:build` — `R4.3` / `proof-harness-06-docs-sync`) PASS before handoff |

## Wave stops

| Stop | After | Gate |
|------|-------|------|
| **1** | 05 | `R1.1`–`R1.8` proofs + `pnpm test && pnpm lint && pnpm validate` PASS — **abort before Wave 2** |
| **2** | 10 | `R2.1`–`R2.8` proofs + `pnpm build && pnpm test && pnpm lint && pnpm validate` PASS — **abort before Wave 3** |
| **3** | 13 | `R3.1`–`R3.4` proofs + `pnpm build && pnpm test && pnpm lint && pnpm validate` PASS — **abort before Wave 4** |
| **Ship** | 16 | `R4.1` (`pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate`) + `R4.2` (4-runtime acceptance) + `R4.3` (`pnpm docs:build`) PASS — before handoff |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition | Unit |
|------------|-------------------|-------|-------------------|--------------|------|
| `U-pr134-adr-order` | Whether PR #134 (drops `harness-score`, also superseding the previous quiet install contract) merges before 0.6 (requiring the 0.6 contract ADR to supersede PR #134's ADR and renumber if needed) or is folded into 0.6 | Human | Blocks Wave 1 ADR promotion/supersession | Human confirmed direct supersession of the quiet install contract by ADR-008, folding in #134 as needed. | 01 |
| `U-specs-qmd-indexing` | Whether `.qmd/index.yml` should also index TLC's `.specs/` directory (fixed at project root per Gate F) or keep QMD scoped to ADRs and harness docs | Human | Blocks Wave 2/3 `.qmd/index.yml` rendering rule | Human confirmed ADRs and harness docs only. Exclude root `.specs/`. | 11 |
| `U-lean-vs-swarm-benchmark` | Whether to run the real-task `tlc-spec-lean` vs `wolven-swarm` comparison before finalizing `wolven-swarm` v1 wording or after Wave 1 lands | Human | Non-blocking for Wave 1–3; informs post-0.6 deferral `swarm-multi-round-eval` | | 02 (non-blocking) |

## Frontier order

- **Wave 1:** `01` → (`02` ∥ `03`) → `04` (depends on `02`) → **`05` STOP**
- **Wave 2:** (`06` ∥ `07`) → `08` (depends on `06`) → `09` (depends on `07, 08`) → **`10` STOP**
- **Wave 3:** `11` → `12` → **`13` STOP**
- **Wave 4:** (`14` ∥ `15`) → **`16` STOP (Ship gate)**

## Execution / resume section

### Unit 04 — Update `src/` skill references, `skill-sets.ts`, and frozen legacy 0.4/0.5 skill manifest

| Field | Value |
|-------|-------|
| Unit identifier | 04 — Update `src/` skill references, `skill-sets.ts`, and frozen legacy 0.4/0.5 skill manifest |
| Spec/plan paths | `docs/specs/harness-06/harness-06-spec.md` / `docs/specs/harness-06/harness-06-plan.md` |
| Obligation / proof status | Unit 04 proofs above — pending |
| `HEAD` commit | `25e3e56` |
| `git status` summary | dirty — isolated work from this wave only |
| Intended diff scope | `src/setup/skill-sets.ts`, `src/uninstall/discover.ts`, `src/skills/**`, `src/setup/{options,summary,types,config}.ts`, `src/doctor/**`, `test/**` (skill-set & uninstall tests), necessary R1.2/R1.7 references and integration in `src/**`, `templates/**`, `test/**`, `docs/**` |
| Decision on every discrepancy | Human authorized claim updates and both dispositions in 01. No unrelated edits. |
