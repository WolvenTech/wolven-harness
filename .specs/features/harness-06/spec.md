# Harness 0.6 Specification

**Approved**: 2026-12-29 - user: "Sim — aprovo explicitamente spec.md + tasks.md (#139) e plan.md (#140, com essas 2 decisões aplicadas) para as 3 sessões já iniciarem a implementação agora"

## Problem Statement

Install-journey testing on 0.4.1 showed that quiet installs under `.wolven-harness/` leave `harness-init`, QMD indexing, primary runtime wiring, and existing client ADRs unfinished or failing `doctor`. Harness 0.6 closes these gaps with a 2-phase single-ok `setup`, consolidated `wolven-*` skills alongside an always-loaded ~10–12 line Cynefin router rule, dynamic GitHub delivery of `tlc-spec-lean` and `tlc-spec-driven`, 3-layer runtime enforcement across the four primary runtimes, and in-place ADR detection.

## Goals

- [ ] Deliver a 2-phase single-ok `setup` (with `--offline`, uniform `.wolven-harness/` layout, marked root `AGENTS.md`, dynamic TLC tarball fetch, and `qmd` `PATH` check) that passes `doctor` immediately.
- [ ] Consolidate Wolven skills under `wolven-*`, add `wolven-loop` to the optional catalogue, retire the 10 replaced skills from base/templates while preserving the frozen 0.4/0.5 legacy manifest, and enforce a ~10–12 line always-loaded Cynefin router rule.
- [ ] Wire 3-layer enforcement (Layer 1 inline rules, Layer 2 `SessionStart`/`compact` reminder, Layer 3 security-only `PreToolUse` `secret-path-guard.mjs` with `Property.key` fix) across Claude Code, Cursor, Codex, and Antigravity.
- [ ] Support in-place client ADR detection and QMD indexing with strict validation on harness ADRs only and automated `deprecated`/superseded exclusion.

## Out of Scope

| Feature | Reason |
| --- | --- |
| Parent-folder multi-repo install and cross-repo QMD indexing | Cut from 0.6.0 to additive `0.6.1` follow-up per unanimous 5–0 Jury verdict and `.git` boundary discovery |
| Broad multi-format external ADR auto-normalization | Deferred to `0.6.1` follow-up |
| Any new npm runtime dependency in `package.json` | Runtime dependencies must remain `yaml` and `@clack/prompts` only |
| Bundling or pinning `tlc-spec-lean` / `tlc-spec-driven` inside `templates/` | TLC skills are fetched dynamically from upstream `main` with `LICENSE` |
| Modifying vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`) | Vendor skills remain untouched in base and templates |
| Custom 0.6 wiring or clean-session acceptance for the 5 secondary runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`) | Deferred in `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`; rely on `AGENTS.md` fallback |
| Multi-round fix/re-eval loop in `wolven-swarm` or combining `wolven-swarm` with `tlc-spec-driven` | Deferred in `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md`; v1 is single fix pass and Lean-only |
| Machine-local child-repo opening shortcut | Deferred in `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md` |
| Disposable `/wolven-migrate` skill, global `qmd` binary install in `setup`, unconditional per-turn Layer 2 hooks, `PreToolUse` workflow policing, interactive ADR audit prompt in `setup`, separate `complexity-router` skill | Explicitly refused by Jury 5–0 verdict and pragmatic-guard to keep `setup` single-ok and hooks fast and deterministic |

---

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | `setup` must never run a global `qmd` binary install or add any npm runtime dependency beyond `yaml` and `@clack/prompts` | H06-13, H06-14 |
| N2 | `setup` must never overwrite user-authored text outside `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` in root `AGENTS.md`, nor corrupt Phase 1 `.wolven-harness/` state when Phase 2 network/external steps fail | H06-09, H06-10 |
| N3 | `PreToolUse` (`secret-path-guard.mjs`) must never fail open on real `.key` or secret files (including Antigravity exit `0` + protojson deny) and must never police workflow rules | H06-15, H06-16 |
| N4 | `wolven-swarm` must never spawn more than 10 parallel agents without asking, never combine with `tlc-spec-driven`, and the router must never treat plan approval as authorization to `git push` | H06-04, H06-06 |
| N5 | `validate` and `setup` must never force-migrate client ADR folders or lose legacy 0.4/0.5 skill ownership detection (`orchestrate`, `code-loop`) | H06-08, H06-17 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| GitHub codeload tarball (`https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main`) returns gzipped archive with varying root prefix containing `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and `LICENSE` | sandbox | 2026-12-29 Gate F spike (1.67s); dynamic archive listing finds entries regardless of root prefix |
| `qmd` CLI on `PATH` supports `qmd update` and reads `.qmd/index.yml` | test | Existing `src/setup/` and `src/doctor/env-checks.ts` tests; absent `qmd` triggers direct `docs/adrs/` fallback |
| `python3` (3.8+) on `PATH` executes TLC `scripts/*.py` gates | doc | TLC skill `SKILL.md` requires Python 3.8+; `setup` warns non-blockingly when absent |
| Primary runtime hook contracts (Claude `PreToolUse` exit `2` + `SessionStart`/`compact`, Cursor `.cursor/hooks.json` `failClosed: true`, Codex `PreToolUse` + `/hooks` trust, Antigravity exit `0` + camelCase protojson `{"decision":"deny"}`) | doc | `docs/notes/runtime-enforcement/runtime-enforcement-note.md` |

## Assumptions & Open Questions

Only what no quoted reply settles: a default the code settles, one the user delegated or declined, and each open item tracked before implementation.

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| `U-pr134-adr-order` | The 0.6.0 contract supersedes the quiet-install contract directly and incorporates the applicable score policy from PR #134. | All three sessions can start at once. | y - Q9 |
| `U-specs-qmd-indexing` | QMD indexes ADRs and harness docs. | Root `.specs/` remains outside the QMD collection scope. | y - Q10 |
| `U-lean-vs-swarm-benchmark`: Timing of real-task `tlc-spec-lean` vs. `wolven-swarm` comparison | Run benchmark after Wave 1 lands (non-blocking for Wave 1–3) | Informs post-0.6 `swarm-multi-round-eval` deferral without blocking v1 wording | y - Q11 delegated |

**Open questions:** None.

## Answers

- Q1 Plan approval and commit/push boundary: "Approving a plan authorizes local per-slice commits; git push always requires separate confirmation." - criteria H06-06
- Q2 Root `AGENTS.md` marker management: "Write and update root AGENTS.md using <!-- wolven-harness:start --> ... <!-- wolven-harness:end --> markers, preserving all outside text." - criteria H06-10
- Q3 `wolven-swarm` v1 concurrency cap and scope: "Parallel builders on disjoint files start immediately up to 10 agents, ask above 10, 1 fresh evaluator, 1 fix pass; usable on Lean, never combined with Driven." - criteria H06-04
- Q4 `wolven-wizard` placement and session limit: "Keep wolven-wizard in base and add a build ticket using Lean or Driven without a 1-ticket-per-session limit." - criteria H06-03
- Q5 Existing client ADRs and ADR-free repos: "Detect and index existing ADR folders in place without forcing migration; validate strictly on harness ADRs only; for ADR-free repos, default to incremental recording with a 1-line wolven-guide audit hint." - criteria H06-17, H06-20
- Q6 `wolven-loop` placement and flow: "Move wolven-loop to the optional catalogue, routing through 0.6 -> wolven-pr -> wolven-review until PR ready with zero code-ci dependency." - criteria H06-05
- Q7 `secret-paths.mjs` `Property.key` false positive: "Allow code/property expressions like Property.key and item.key while keeping real .key and secret files deterministically blocked." - criteria H06-16
- Q8 Jury 5-0 scope and 0.6.1 split: "Adopt the 5-0 Jury verdict: ship single-repo 0.6.0 now and move parent-folder multi-repo install and broad external ADR normalization to 0.6.1." - Out of Scope, criteria H06-09, H06-11

- Q9 `U-pr134-adr-order`: "Substituir diretamente o ADR&#45;007 na 0.6.0 (incorporando o que precisar do #134) para as 3 sessões já começarem agora" - criterion H06-01
- Q10 `U-specs-qmd-indexing`: "Manter o QMD restrito a ADRs e docs do harness (não indexar .specs/)" - criteria H06-14, H06-17, H06-19

## User Stories

### P1: Wave 1 — ADR Promotion, Consolidated Wolven Skills, Legacy Manifest & Cynefin Router

**User Story**: As a harness maintainer and user, I want consolidated `wolven-*` skills, a concise always-loaded Cynefin router rule, and a frozen legacy skill manifest so that the harness routes work cleanly without retired skill bloat or broken uninstall detection.

**Why P1**: All downstream runtime wiring, `setup`, and acceptance tests depend on the finalized 0.6 skill roster, router rule, and promoted ADRs.

**Acceptance Criteria**:

1. **H06-01** WHEN Wave 1 promotes the two draft 0.6 ADRs (the 0.6 install contract ADR superseding the 0.5 quiet-install contract and the third-party TLC skills ADR) to `status: stable` via the `adr` skill THEN the system SHALL pass `pnpm validate` with exit code 0.
2. **H06-02** The system SHALL provide the consolidated base skills (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`), `qmd`, `pragmatic-guard`, and untouched vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`), place `wolven-loop` in the optional catalogue, and remove the 10 retired skills (`code-spec`, `code-plan`, `code-execute`, `code-commit`, `code-ci`, `harness-init`, `harness-doctor`, `harness-remove`, `wayfinder`, `orchestrate`) from base and `templates/.agents/skills/`.
3. **H06-03** The system SHALL encode the consolidated behaviors in `SKILL.md` such that `wolven-guide` absorbs init/doctor/remove/update/skill-choice/audit, `wolven-pr` includes commit, `wolven-adr` operates proactively (`in-force` on Human tradeoff decision, `draft` when agent-initiated), and `wolven-wizard` adds a `build` ticket using Lean or Driven without a 1-ticket-per-session limit.
4. **H06-04** The `wolven-swarm` v1 skill SHALL specify lean execution on disjoint files with immediate start up to 10 agents, asking above 10, 1 fresh evaluator, 1 fix pass, usability on a Lean plan, and explicit exclusion from `tlc-spec-driven`.
5. **H06-05** The catalogue `wolven-loop` skill SHALL route through the 0.6 harness flow to `wolven-pr` and `wolven-review` until PR ready, stop on `TRIED / NEED`, never auto-merge, and contain zero references to `code-ci`.
6. **H06-06** The system SHALL include an always-loaded Cynefin complexity router rule of 10 to 12 lines in `.agents/rules/` and `templates/.agents/rules/` containing 1 micro-example per domain (*Clear*, *Complicated*, *Complex*, *Chaotic*, *Confused*), QMD-first with direct `docs/adrs/` fallback when `qmd` is absent followed by `pragmatic-guard`, explicit `wolven-adr` routing for durable decisions, "Só faz" bypass, and plan approval authorizing local per-slice commits while `git push` requires separate Human confirmation.
7. **H06-07** The `src/setup/skill-sets.ts` module and all `src/` skill-name references SHALL match the 0.6 skill roster with zero stale references to retired base skills.
8. **H06-08** WHEN `src/uninstall/discover.ts` inspects a 0.4 or 0.5 repository containing retired skills (including `orchestrate` and `code-loop`) THEN the system SHALL detect ownership via the frozen legacy skill manifest and surface a cleanup offer in `setup` and `wolven-guide`.

**Independent Test**: Run `pnpm test && pnpm lint && pnpm validate` after Wave 1 and inspect `.agents/skills/`, `templates/.agents/skills/`, `.agents/rules/`, and `src/uninstall/discover.ts`.

---

### P1: Wave 2 — 2-Phase Single-Ok Setup, 3-Layer Runtime Wiring, Secret Guard, TLC Fetch & QMD Check

**User Story**: As a developer installing `@wolven-tech/harness`, I want `setup` to wire my runtime rules, hooks, TLC skills, and QMD index in one confirmation pass with safe offline fallback so that `doctor` passes immediately and real secrets stay blocked without false positives on `Property.key`.

**Why P1**: Single-ok `setup`, 3-layer runtime enforcement, and dynamic TLC delivery are the core user-facing value of 0.6.0.

**Acceptance Criteria**:

1. **H06-09** WHEN `setup` runs in an existing or empty repository (including with `--offline`) THEN the system SHALL present one summary including the exact short marked `AGENTS.md` block, require a single confirmation, execute Phase 1 atomic local writes before Phase 2 best-effort network/external steps, and preserve Phase 1 state if Phase 2 fails.
2. **H06-10** WHEN `setup` writes or updates root `AGENTS.md` THEN the system SHALL update only the content between `<!-- wolven-harness:start -->` and `<!-- wolven-harness:end -->`, preserving all outside text and remaining idempotent across repeated runs.
3. **H06-11** The `setup` command SHALL apply the uniform `.wolven-harness/` quiet layout identically for both empty repositories and existing populated repositories.
4. **H06-12** WHEN `setup` wires the four primary runtimes THEN the system SHALL configure Layer 1 native inline rules and skill discovery across Claude Code (`.claude/rules/wolven-router.md` + `CLAUDE.local.md`), Cursor (`.cursor/rules/wolven-router.mdc` with `alwaysApply: true` inline and no `@file`), Codex (marked `AGENTS.md` block under 32 KiB), and Antigravity (`.agents/rules/wolven-router.md` with `trigger: always_on` inline + `.agents/skills.json`), fixing `rulesMode` in `src/setup/runtimes.ts` so `inline` runtimes do not suppress native rules for Claude/Cursor, while keeping the five secondary runtimes on the `AGENTS.md` fallback block.
5. **H06-13** WHEN `setup` or update fetches TLC skills THEN the system SHALL download `https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` using Node built-in `fetch` and `tar`, dynamically discover and extract only `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and root `LICENSE` into `.wolven-harness/.agents/skills/` with zero new npm runtime dependencies, preserve `.specs/` at the repository root, emit a non-blocking warning if `python3` (3.8+) is absent, and fall back cleanly when offline or fetch fails.
6. **H06-14** WHEN `setup` checks for `qmd` on `PATH` THEN the system SHALL run `qmd update` automatically when `qmd` is present (never running a global binary install in `setup`), or fall back to direct `docs/adrs/` reads and print the 1-line `qmd` install command when absent.
7. **H06-15** WHEN `setup` wires Layer 2 and Layer 3 hooks across the four primary runtimes THEN the system SHALL install a shared lightweight Node `SessionStart` (plus Claude `source: "compact"`) context-reminder hook with no unconditional per-turn hooks, wire security-only `PreToolUse` `secret-path-guard.mjs` using a runtime adapter (exit `2`/deny JSON for Claude, Cursor, and Codex; exit `0` + strict camelCase protojson `{"decision":"deny"}` for Antigravity), and print a 1-line Codex `/hooks` trust-approval hint.
8. **H06-16** WHEN `templates/.agents/hooks/secret-paths.mjs` and `secret-path-guard.mjs` evaluate commands or reads THEN the system SHALL allow code/property expressions (`Property.key`, `item.key`) while deterministically blocking real secret files (`cat server.key`, `cat ./a.key`, `*.key`, `git show HEAD:.key`, `rg foo server.key`).

**Independent Test**: Run `setup` integration tests (online mock and `--offline`), `runtimes.ts` tests, TLC fetcher tests, `qmd` `PATH` tests, and `secret-paths.mjs` / `secret-path-guard.mjs` tests.

---

### P2: Wave 3 — In-Place ADRs, Deprecated Exclusion & Neighbor Format

**User Story**: As a developer in a repo with existing ADRs (or none yet), I want `setup`, `validate`, and `wolven-adr` to respect my existing ADR folder and format and exclude `deprecated` ADRs from QMD search so that I get clean decision lookup without forced migration.

**Why P2**: In-place ADR support builds on the 2-phase `setup` and `.qmd/index.yml` infrastructure delivered in Wave 2.

**Acceptance Criteria**:

1. **H06-17** WHEN `setup` and `validate` run on a repository with existing ADR folders (`docs/decisions`, `adr`, `adrs`, `docs/adr`, 3-digit or 4-digit) THEN `setup` SHALL detect and index them in `.qmd/index.yml` in place without migration, and `validate` SHALL enforce strict rules on harness ADRs only while detecting-and-warning on legacy or unfilterable client ADRs.
2. **H06-18** The `wolven-adr` skill SHALL instruct inspecting a neighbor ADR in the active repository to match local folder and numbering/template format when creating new ADRs, and enforce the durable-ADR boundary versus `.specs/STATE.md`.
3. **H06-19** WHEN QMD indexes or searches ADRs THEN the system SHALL exclude `deprecated` and superseded harness/archived ADRs automatically (#137) and detect-and-warn on unfilterable client formats.
4. **H06-20** WHEN `setup` runs on a repository with no existing ADRs THEN the system SHALL default to incremental recording and print a 1-line summary hint offering an optional simple (~5 ADRs) or full ADR audit via `wolven-guide` without an interactive prompt.

**Independent Test**: Run `setup` and `validate` tests against fixture repos with `docs/decisions/`, 4-digit `adr/`, `status: deprecated` ADRs, and ADR-free layouts.

---

### P2: Wave 4 — Full Automated Gates, 4-Runtime Clean-Session Acceptance & Docs Sync

**User Story**: As a maintainer preparing 0.6.0 for release, I want all automated gates, 4-runtime clean-session acceptance checks, and documentation builds to pass so that 0.6.0 ships verified end-to-end.

**Why P2**: Final verification and docs sync run after all Wave 1–3 implementation changes are complete.

**Acceptance Criteria**:

1. **H06-21** WHEN all Wave 1–3 changes are complete THEN `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm comments`, and `pnpm validate` SHALL all exit with code 0.
2. **H06-22** WHEN clean-session acceptance runs across Claude Code, Cursor, Codex, and Antigravity THEN all four primary runtimes SHALL pass the 4 calibrated Cynefin prompts, fail-closed `PreToolUse` deny smoke test (Antigravity exit `0` + protojson deny; Cursor `.cursor/hooks.json`), and Claude `/compact` retention check.
3. **H06-23** WHEN `site/`, `AGENTS.md`, and `CONTRIBUTING.md` are synced to 0.6.0 behavior THEN `pnpm docs:build` SHALL exit with code 0.

**Independent Test**: Execute the full automated gate suite, `pnpm docs:build`, and the 4-runtime clean-session acceptance matrix.

---

## Sources

- `docs/specs/harness-06/harness-06-spec.md` - confirmed 0.6.0 specification (`status: stable`)
- `docs/specs/harness-06/harness-06-plan.md` - ordered wave plan and unresolved items
- `docs/notes/runtime-enforcement/runtime-enforcement-note.md` - 4-runtime Layer 1–3 hook schemas and fail-closed behavior
- `docs/adrs/adr-008-harness-06-public-contract.md` - 0.6 public contract
