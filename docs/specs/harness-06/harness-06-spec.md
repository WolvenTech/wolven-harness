---
type: spec
title: Harness 0.6 — Lean Setup, Cynefin Routing, TLC Specs & In-Place ADRs
description: Freezes requirements, obligations, nine-dimension landings, waves, and acceptance gates for the 0.6.0 release.
status: stable
---

# Harness 0.6 — Lean Setup, Cynefin Routing, TLC Specs & In-Place ADRs

**Source:** Confirmed 0.6.0 scope anchored on `docs/notes/install-journeys/install-journeys-note.md`, `docs/notes/runtime-enforcement/runtime-enforcement-note.md` (`draft`), `docs/adrs/adr-008-harness-06-public-contract.md` (`stable`), the unanimous 5–0 Jury verdict, Gate F empirical findings, and `docs/deferrals/`.
**Next:** After Human approval → `code-plan` → `code-execute`, Wave **1 → 2 → 3 → 4**.
**Named proof (this spec's own structural gate):** `proof-harness-06-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|----------------------------|
| `src/cli.ts` | yes | CLI entry point dispatching `setup`, `doctor`, `validate`, `comments`, `uninstall` |
| `src/setup/{index,options,apply,config,runtimes,skill-sets,summary,render-wolven,types,ui}.ts` | yes | Mutate target for 2-phase single-ok setup (`--offline`), `.wolven-harness/` uniform layout, 4-runtime Layer 1–3 wiring, dynamic TLC fetch, `qmd` `PATH` check, and ADR detection |
| `src/doctor/{runtime-checks,drift,env-checks}.ts` | yes | Updated to check primary runtime wiring, hooks, `qmd` readiness, and TLC skills without false drift |
| `src/validate/{config,repo,spine,claims,adr-folders}.ts` | yes | Updated for strict validation on harness ADRs and detect-and-warn on legacy/unfilterable client ADR paths without forcing migration |
| `src/uninstall/{discover,skill-handoff,ownership}.ts` | yes | Updated skill discovery and ownership with frozen 0.4/0.5 legacy skill manifest plus 0.6 skill set |
| `src/skills/parse.ts` | yes | Reused/extended for skill metadata parsing during discovery and catalogue selection |
| `templates/` | yes | Mutate target for consolidated Wolven skills, Cynefin router rule, Layer 2/3 hooks, and updated templates (no bundled TLC skills) |
| `templates/.agents/hooks/secret-paths.mjs` | yes | Secret-path matcher; updated to allow code/property expressions like `Property.key` while blocking real `.key`/secret files |
| `templates/.agents/hooks/secret-path-guard.mjs` | yes | Shared `PreToolUse` security-only guard; extended with thin runtime output adapter (Claude/Cursor/Codex exit `2`/deny JSON; Antigravity exit `0` + protojson deny) |
| `.agents/skills/` and `.agents/rules/` | yes | Repo-local skills and always-loaded Cynefin router rule |
| `docs/notes/runtime-enforcement/runtime-enforcement-note.md` | yes (`draft`) | Primary-source 4-runtime loading, hook schema, fail-open/fail-closed, and 3-layer enforcement specification |
| `site/`, `AGENTS.md`, `CONTRIBUTING.md` | yes | Wave 4 documentation sync targets (`pnpm docs:build`) |
| `package.json` | yes | Runtime dependencies (`yaml`, `@clack/prompts`) remain unchanged |
| `docs/adrs/adr-008-harness-06-public-contract.md` | yes (`stable`) | Current install contract promoted in Wave 1 |
| `docs/deferrals/multi-repo-install/multi-repo-install-deferral.md` | yes (`stable`) | Governs parent-folder multi-repo discovery (moved to additive `0.6.1` follow-up) |
| `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md` | yes (`stable`) | Defers machine-local child-repo opening shortcut |
| `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md` | yes (`stable`) | Defers multi-round fix/re-eval loop (up to 3 rounds + plateau detection) in `wolven-swarm` |
| `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md` | yes (`stable`) | Defers custom 0.6 wiring & clean-session acceptance for the 5 secondary runtimes |
| Vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`) | yes | Kept untouched in base/templates |

## Surface walk

- **In scope:**
  - `docs/adrs/adr-NNN-<slug>.md` (Wave 1 ADR promotion/supersession via `adr` skill)
  - `.agents/skills/**`, `.agents/rules/**`, `templates/**` (consolidated `wolven-*` skills, catalogue `wolven-loop`, Cynefin router rule, Layer 2 `SessionStart` reminder hook, Layer 3 `secret-path-guard.mjs` / `secret-paths.mjs` updates, removal of retired skills from base)
  - `src/setup/**`, `src/doctor/**`, `src/validate/**`, `src/uninstall/**`, `src/skills/**`, `src/cli.ts`
  - `test/**/*.test.ts` (updated/added unit and integration tests matching new skill names, 2-phase setup flow, 3-layer runtime/hook wiring, `Property.key` guard cases, dynamic TLC fetch, `qmd` `PATH` check, and ADR detection)
  - `site/**`, `AGENTS.md`, `CONTRIBUTING.md` (Wave 4 docs sync)
- **Out of mutate scope (unchanged):**
  - `package.json` runtime dependencies (`yaml` and `@clack/prompts` only; zero new npm runtime dependencies)
  - Vendor skills: `prototype`, `the-fool`, `the-jury`, `handoff`
  - `renderer/` canvas renderer source and `renderer/sync.mjs` except the approved skill key rename
  - `.github/workflows/release.yml` and `.github/workflows/pages.yml` (`ADR-002` OIDC publishing and Pages release deploy)
  - `src/comments/` and `src/validate/claims.ts` ADR claim resolution semantics (`ADR-001`)
  - `src/setup/summary.ts` (outside 1-line hints), `src/doctor/report.ts`, and `src/validate/report.ts` reporting subsystems
  - Secondary runtime native wiring for `opencode`, `amp`, `copilot`, `gemini`, `kiro` (rely on `AGENTS.md` fallback block per `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`)

## Waves

Each wave ends with a mandatory gate. A failed gate aborts before the next wave starts.

```mermaid
flowchart TD
  W1[Wave 1: ADR Promotion, Base/Catalogue Skills, Legacy Manifest & Cynefin Router] --> G1{pnpm test && pnpm lint && pnpm validate PASS}
  G1 -->|abort| X1[Stop — fix Wave 1 before continuing]
  G1 -->|pass| W2[Wave 2: 2-Phase Setup, 3-Layer Hooks, Secret Guard, TLC Fetch & QMD Check]
  W2 --> G2{pnpm build && pnpm test && pnpm lint && pnpm validate PASS}
  G2 -->|abort| X2[Stop — fix Wave 2 before continuing]
  G2 -->|pass| W3[Wave 3: In-Place ADRs, Deprecated Exclusion & Neighbor Format]
  W3 --> G3{pnpm build && pnpm test && pnpm lint && pnpm validate PASS}
  G3 -->|abort| X3[Stop — fix Wave 3 before continuing]
  G3 -->|pass| W4[Wave 4: 4-Runtime Calibrated Acceptance, Full Gates & Docs Sync]
  W4 --> G4{All automated gates + pnpm docs:build + 4-runtime acceptance PASS}
  G4 -->|abort| X4[Stop — fix Wave 4 before release]
```

## Requirements (obligation ↔ proof)

### R1 — Wave 1: Contract Promotion, Base/Catalogue Skills, Legacy Manifest & Cynefin Router

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | Promote the two 0.6 architecture decisions (0.6 install contract superseding the previous quiet install contract, and third-party TLC skills via direct GitHub fetch) to `stable` via the `adr` skill, honoring `U-pr134-adr-order` | `proof-harness-06-adr-promotion` | Inspect `docs/adrs/` frontmatter + `pnpm validate` exits 0 |
| R1.2 | Consolidate base Wolven skills under `wolven-` (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`) alongside `qmd`, `pragmatic-guard`, and untouched vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`); move `wolven-loop` to optional catalogue; remove retired skills (`code-spec`, `code-plan`, `code-execute`, `code-commit`, `code-ci`, `harness-init`, `harness-doctor`, `harness-remove`, `wayfinder`, `orchestrate`) from base and templates | `proof-harness-06-skill-consolidation` | Inspect `.agents/skills/` + `templates/.agents/skills/` + `src/setup/skill-sets.ts`; test suite asserts retired skills absent from base |
| R1.3 | `wolven-guide` absorbs `harness-init`, `harness-doctor`, `harness-remove`, update & skill-choice help, and optional ADR audit; `wolven-pr` includes commit; `wolven-adr` operates proactively (in-force on Human tradeoff decision, `draft` when agent-initiated, imitating neighbor ADR format); `wolven-wizard` adds `build` ticket using Lean/Driven without a 1-ticket-per-session limit | `proof-harness-06-wolven-skill-behaviors` | Inspect `SKILL.md` contracts for `wolven-guide`, `wolven-pr`, `wolven-adr`, `wolven-wizard` |
| R1.4 | `wolven-swarm` v1 implements lean execution mode (plan with evals → parallel builders on disjoint files, immediate start up to 10 agents, ask above 10 → 1 fresh evaluator → 1 fix pass), usable on a Lean plan and never combined with Driven | `proof-harness-06-swarm-v1-contract` | Inspect `wolven-swarm/SKILL.md` for agent cap, single fix pass, and Driven exclusion |
| R1.5 | `wolven-loop` (catalogue) adapts `code-loop` to route through the 0.6 harness flow → `wolven-pr` → `wolven-review` until PR ready, stopping on `TRIED / NEED`, never merging, with zero `code-ci` dependency | `proof-harness-06-catalogue-loop` | Inspect `wolven-loop/SKILL.md` + `src/setup/skill-sets.ts`; grep confirms zero `code-ci` references |
| R1.6 | Add an always-loaded Cynefin complexity router rule (~10–12 lines in `.agents/rules/` and `templates/.agents/rules/`) with 1 short micro-example per domain (*Clear* → just do it; *Complicated* → `tlc-spec-lean` / `tlc-spec-driven`; *Complex* → `wolven-wizard`; *Chaotic* → contain/stabilize then reclassify; *Confused* → `wolven-grilling`), QMD-first with direct `docs/adrs/` fallback when `qmd` is absent → `pragmatic-guard`, explicit note that durable architecture decisions go to `wolven-adr` (not only `.specs/STATE.md`), "Só faz" bypass, and plan approval authorizing local per-slice commits while `git push` requires separate confirmation | `proof-harness-06-cynefin-router-rule` | Inspect rule file line count & content in `.agents/rules/` and `templates/.agents/rules/` |
| R1.7 | Update `src/setup/skill-sets.ts` and all remaining `src/` hardcoded skill-name references to match the 0.6 skill roster | `proof-harness-06-src-skill-refs` | Grep `src/` for retired skill names returns zero stale base references; `pnpm test` passes |
| R1.8 | Maintain a frozen legacy 0.4/0.5 skill manifest in `src/uninstall/discover.ts` (including previously missing `orchestrate` and `code-loop`) and surface a cleanup offer in `setup`/`wolven-guide` so deleting retired templates never breaks legacy-skill ownership detection | `proof-harness-06-legacy-skill-manifest` | Unit test `src/uninstall/discover.ts` against a 0.4/0.5 fixture containing `orchestrate` and `code-loop`; inspect `setup`/`wolven-guide` cleanup offer |

### R2 — Wave 2: 2-Phase Setup, 3-Layer Hooks, Secret Guard, TLC Fetch & QMD Check

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | `setup` detects repo context (in-repo, empty repo), existing ADRs, existing agent files, and runtimes, presents one summary including the exact short marked `AGENTS.md` block, and executes in 2 phases after a single ok: Phase 1 performs local/offline atomic writes first (supporting `--offline` for CI/tests); Phase 2 runs best-effort network/external steps last with non-corrupting fallback | `proof-harness-06-single-ok-setup` | Run `setup` integration test (including `--offline`) against fixture repos; assert single confirmation prompt and atomic Phase 1 before Phase 2 |
| R2.2 | `setup` writes/updates root `AGENTS.md` using `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` markers, preserving all outside text and remaining idempotent across re-runs | `proof-harness-06-agents-md-markers` | Run `setup` twice on fixture with existing `AGENTS.md`; diff outside text unchanged and marker block not duplicated |
| R2.3 | `setup` applies the uniform `.wolven-harness/` quiet layout identically for both new (empty) and existing repos | `proof-harness-06-uniform-quiet-layout` | Inspect `src/setup/apply.ts` and `setup` layout tests on empty vs. populated repo fixtures |
| R2.4 | `setup` automatically wires Layer 1 native inline rules and skill discovery across all 4 primary runtimes without a manual `harness-init` step (Claude: `.claude/rules/wolven-router.md` + `CLAUDE.local.md`; Cursor: `.cursor/rules/wolven-router.mdc` with `alwaysApply: true` inline and no `@file`; Codex: marked `AGENTS.md` block `< 32 KiB`; Antigravity: `.agents/rules/wolven-router.md` with `trigger: always_on` inline + `.agents/skills.json`), fixes `src/setup/runtimes.ts` `rulesMode` so `inline` runtimes do not disable native rule files for Claude/Cursor, and keeps the 5 secondary runtimes on the `AGENTS.md` fallback block | `proof-harness-06-primary-runtime-wiring` | Unit test `src/setup/runtimes.ts` with mixed `inline` + native runtimes; assert all 4 Layer 1 files/configs written |
| R2.5 | `setup` and update fetch TLC skills directly from `https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` using Node built-in `fetch` + `tar`, dynamically discovering `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and root `LICENSE` inside the tarball (no hardcoded `(development)` or `--strip-components=5`) and extracting ONLY those into `.wolven-harness/.agents/skills/` with zero new npm dependencies, noting root `.specs/` stays at repo root per Gate F, warning non-blockingly if `python3` (3.8+) is absent, and falling back cleanly without corrupting state when offline or fetch fails | `proof-harness-06-tlc-direct-fetch` | Test TLC fetcher with mocked archive stream (varying root prefix), offline failure fixture, and missing `python3` check; verify `package.json` dependencies unchanged |
| R2.6 | `setup` checks for `qmd` on `PATH` (never running a global binary install in `setup`): when present, runs `qmd update` automatically so `doctor` passes immediately; when absent, falls back cleanly to direct `docs/adrs/` reads and prints the 1-line `qmd` install command | `proof-harness-06-qmd-path-check` | Test `setup` `qmd` check with present vs. absent `PATH` mocks; assert zero global install commands executed and `doctor` passes when present |
| R2.7 | `setup` wires Layer 2 and Layer 3 hooks across all 4 primary runtimes: Layer 2 installs a shared lightweight Node `SessionStart` (and Claude `source: "compact"`) context-reminder hook (no unconditional per-turn hooks); Layer 3 wires deterministic `PreToolUse` security-only `secret-path-guard.mjs` (never workflow policing) using a thin output adapter (exit `2`/deny JSON for Claude/Cursor/Codex; exit `0` + strict camelCase protojson `{"decision":"deny"}` for Antigravity), plus a 1-line setup/guide hint for Codex's one-time `/hooks` trust approval | `proof-harness-06-runtime-hooks-3layer` | Unit test hook wiring and adapter output across Claude, Cursor, Codex, and Antigravity schemas; assert 1-line Codex `/hooks` hint present |
| R2.8 | Fix `templates/.agents/hooks/secret-paths.mjs` so code/property expressions like `Property.key` / `item.key` in expression/pattern positions (`node -e`, `jq`, `rg`, etc.) are allowed while real secret files (`cat server.key`, `cat ./a.key`, `*.key`, `git show HEAD:.key`, `rg foo server.key`) stay deterministically blocked | `proof-harness-06-secret-guard-property-key` | Unit test `secret-paths.mjs` and `secret-path-guard.mjs` against `Property.key`/`item.key` allow cases and real `.key` file block cases |

### R3 — Wave 3: In-Place ADRs, Deprecated Exclusion & Neighbor Format

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R3.1 | `setup` detects common existing ADR folders (3-digit, 4-digit, and custom folders such as `docs/decisions`, `adr`, `adrs`, `docs/adr`) and indexes them in `.qmd/index.yml`; `validate` enforces strict rules on harness ADRs only and detects-and-warns on legacy or unfilterable client ADRs without forcing migration | `proof-harness-06-inplace-adr-detection` | Run `setup` + `validate` tests against fixture repos with `docs/decisions/` and 4-digit `adr/` layouts |
| R3.2 | `wolven-adr` inspects a neighbor ADR in the active repo to match local folder and numbering/template format when creating new ADRs, and respects the durable-ADR boundary vs. TLC `.specs/STATE.md` | `proof-harness-06-adr-neighbor-format` | Inspect `wolven-adr/SKILL.md` for neighbor-format inspection and `.specs/STATE.md` boundary |
| R3.3 | QMD indexing/search excludes `deprecated` / superseded ADRs (Issue #137) — automated for harness and archived ADRs, and detect-and-warn for unfilterable client formats — so superseded decisions do not pollute active `qmd query` results | `proof-harness-06-qmd-deprecated-exclusion` | Test `.qmd/index.yml` / QMD exclusion config against a fixture containing `status: deprecated` harness ADRs and unfilterable client ADRs |
| R3.4 | For repos with no existing ADRs, `setup` defaults to incremental recording and prints a 1-line summary hint offering an optional simple (~5 ADRs) or full ADR audit via `wolven-guide` | `proof-harness-06-no-adr-hint` | Test `setup` summary output on an ADR-free repo fixture; assert 1-line hint present and no interactive audit prompt |

### R4 — Wave 4: 4-Runtime Calibrated Acceptance, Full Test Suite & Docs Sync

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R4.1 | Full automated verification suite passes after all Wave 1–3 edits (`pnpm build`, `pnpm test`, `pnpm lint`, `pnpm comments`, `pnpm validate`) | `proof-harness-06-full-automated-gates` | Run all five commands; all exit 0 |
| R4.2 | Clean-session acceptance passes across all 4 primary runtimes (Claude Code, Cursor, Codex, Antigravity) using the 4 calibrated Cynefin prompts (Clear, Complicated-low, Complicated-high/ADR, Complex), a fail-closed `PreToolUse` deny smoke test (proving Antigravity returns exit `0` + protojson deny instead of failing open, and Cursor uses native `.cursor/hooks.json`), and a Claude `/compact` retention check | `proof-harness-06-clean-session-4-runtimes` | Recorded verification log per runtime showing all 4 Cynefin routes, fail-closed `PreToolUse` deny, and Claude `/compact` retention |
| R4.3 | Sync `site/`, `AGENTS.md`, and `CONTRIBUTING.md` to reflect 0.6 skills, 2-phase setup flow, 3-layer runtime hooks, and in-place ADR behavior, with `pnpm docs:build` passing | `proof-harness-06-docs-sync` | Inspect updated docs + `pnpm docs:build` exits 0 |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | R3.1 / `proof-harness-06-inplace-adr-detection` — `validate` enforces strict rules on harness ADRs and detects-and-warns on legacy/unfilterable client ADR folders without forcing migration; R1.1 / `proof-harness-06-adr-promotion` — `pnpm validate` enforces profile ADR rules |
| failure modes | obligation ↔ proof | R2.1 / `proof-harness-06-single-ok-setup`, R2.5 / `proof-harness-06-tlc-direct-fetch`, and R2.6 / `proof-harness-06-qmd-path-check` — Phase 2 offline/network/permission failures warn non-blockingly and leave Phase 1 `.wolven-harness/` state uncorrupted |
| idempotency and retry | obligation ↔ proof | R2.2 / `proof-harness-06-agents-md-markers` and R2.3 / `proof-harness-06-uniform-quiet-layout` — re-running `setup` updates the marked `AGENTS.md` block in place and preserves existing outside content and `.wolven-harness/` state |
| authorization | obligation ↔ proof | R1.6 / `proof-harness-06-cynefin-router-rule` — approving a plan authorizes local per-slice commits only while `git push` requires separate Human confirmation; R2.7 / `proof-harness-06-runtime-hooks-3layer` and R2.8 / `proof-harness-06-secret-guard-property-key` — deterministic `PreToolUse` security-only secret-path guard fails closed on real secrets |
| concurrency and ordering | obligation ↔ proof | R1.4 / `proof-harness-06-swarm-v1-contract` — `wolven-swarm` parallel builders operate on disjoint files, start immediately up to 10 agents, and ask above 10 before spawning; R2.1 / `proof-harness-06-single-ok-setup` — Phase 1 local atomic writes precede Phase 2 network/external steps; wave gates enforce sequential wave ordering |
| data lifecycle | obligation ↔ proof | R3.3 / `proof-harness-06-qmd-deprecated-exclusion` — `deprecated` / superseded harness and archived ADRs are excluded from QMD search (detect-and-warn on unfilterable client formats); R1.8 / `proof-harness-06-legacy-skill-manifest` — frozen 0.4/0.5 manifest preserves legacy ownership detection after template removal |
| external-dependency failure | obligation ↔ proof | R2.5 / `proof-harness-06-tlc-direct-fetch` and R2.6 / `proof-harness-06-qmd-path-check` — GitHub codeload fetch failure, missing `python3` (3.8+), or absent `qmd` degrade cleanly with direct `docs/adrs/` fallback, actionable warnings, and 1-line install command |
| state transitions | obligation ↔ proof | R1.3 / `proof-harness-06-wolven-skill-behaviors` (`wolven-adr` `draft` vs. in-force transition on Human tradeoff decision) and R1.5 / `proof-harness-06-catalogue-loop` (`wolven-loop` transitions to `TRIED / NEED` stop state, never auto-merging) |
| observability | `n/a` | Unchanged surface: `src/setup/summary.ts`, `src/doctor/report.ts`, and `src/validate/report.ts` already emit structured CLI summaries and diagnostics; 0.6 adds no new telemetry or logging subsystem (R2.6, R2.7, and R3.4 add only 1-line text hints in existing `summary.ts` output) |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|
| `U-pr134-adr-order` | Whether PR #134 (drops `harness-score`, also superseding the previous quiet install contract) merges before 0.6 (requiring the 0.6 contract ADR to supersede PR #134's ADR and renumber if needed) or is folded into 0.6 | Human | Blocks Wave 1 ADR promotion/supersession | |
| `U-specs-qmd-indexing` | Whether `.qmd/index.yml` should also index TLC's `.specs/` directory (fixed at project root per Gate F) or keep QMD scoped to ADRs and harness docs | Human | Blocks Wave 2/3 `.qmd/index.yml` rendering rule | |
| `U-lean-vs-swarm-benchmark` | Whether to run the real-task `tlc-spec-lean` vs `wolven-swarm` comparison before finalizing `wolven-swarm` v1 wording or after Wave 1 lands | Human | Non-blocking for Wave 1–3; informs post-0.6 deferral `swarm-multi-round-eval` | |

## Out of scope

- **Planned additive `0.6.1` follow-up (cut from `0.6.0` per unanimous 5–0 Jury verdict and Antigravity `.git` boundary discovery):**
  - Parent-folder multi-repo install (`setup` above 1+ child git repos, `.gitignore`d child repos, single cross-repo QMD index, and cross-repo precedence/ADR placement rules)
  - Broad multi-format external ADR auto-normalization across arbitrary client ADR templates
- Adding any new npm runtime dependency to `package.json` (must remain `yaml` and `@clack/prompts` only)
- Bundling `tlc-spec-lean` or `tlc-spec-driven` inside `templates/` or maintaining a fork/pinned mirror
- Modifying vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`)
- Custom 0.6 wiring or clean-session acceptance for the 5 secondary runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`)
- Multi-round fix/re-eval loop in `wolven-swarm` or `wolven-swarm` combined with `tlc-spec-driven`
- Machine-local shortcut for opening an agent directly inside a child repo

## Pragmatic-guard refuses

- Disposable `/wolven-migrate` skill — refused by Jury 5–0 verdict in favor of keeping the frozen 0.4/0.5 skill manifest in `src/uninstall/discover.ts` plus a cleanup offer in `setup`/`wolven-guide`
- Global `qmd` binary install inside `setup` — refused to match the precedent carried forward by `ADR-008`; `setup` checks `PATH`, runs `qmd update` when present, and prints the 1-line install command when absent
- Unconditional per-turn Layer 2 hooks (`UserPromptSubmit` / `PreInvocation` on every turn) — refused in favor of lightweight `SessionStart` (plus Claude `source: "compact"`) context-reminder hooks
- `PreToolUse` workflow policing — refused; Layer 3 `PreToolUse` hooks are strictly security-only (`secret-path-guard.mjs`)
- Interactive initial ADR audit prompt inside `setup` CLI — refused to preserve single-ok `setup`; kept as a 1-line summary pointer to `wolven-guide`
- Separate `complexity-router` skill — refused to avoid extra tool/skill indirection; kept as a ~10–12 line always-loaded rule in `.agents/rules/`
- Machine-local shortcut for opening an agent directly inside a child repo → deferred in `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md`
- Multi-round fix/re-eval loop (up to 3 rounds + plateau detection) in `wolven-swarm` → deferred in `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md`
- Custom 0.6 wiring & clean-session acceptance for the 5 secondary runtimes → deferred in `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`

## Acceptance

### Wave 1

- [ ] `R1.1` / `proof-harness-06-adr-promotion` — `docs/adrs/` contains the two promoted `stable` 0.6 ADRs and `pnpm validate` exits 0
- [ ] `R1.2` / `proof-harness-06-skill-consolidation` — `.agents/skills/`, `templates/.agents/skills/`, and `src/setup/skill-sets.ts` match the 0.6 base + catalogue + vendor roster with zero retired skills in base
- [ ] `R1.3` / `proof-harness-06-wolven-skill-behaviors` — `wolven-guide`, `wolven-pr`, `wolven-adr`, and `wolven-wizard` `SKILL.md` files encode the consolidated 0.6 behaviors
- [ ] `R1.4` / `proof-harness-06-swarm-v1-contract` — `wolven-swarm/SKILL.md` specifies the 10-agent immediate cap, disjoint files, 1 evaluator, 1 fix pass, and Driven exclusion
- [ ] `R1.5` / `proof-harness-06-catalogue-loop` — `wolven-loop/SKILL.md` and `src/setup/skill-sets.ts` provide the catalogue loop with zero `code-ci` dependency
- [ ] `R1.6` / `proof-harness-06-cynefin-router-rule` — `.agents/rules/` and `templates/.agents/rules/` include the ~10–12 line Cynefin router rule with micro-examples, direct `docs/adrs/` fallback, `wolven-adr` boundary, "Só faz" bypass, and `git push` confirmation guard
- [ ] `R1.7` / `proof-harness-06-src-skill-refs` — `pnpm test && pnpm lint` pass with all `src/` skill references updated
- [ ] `R1.8` / `proof-harness-06-legacy-skill-manifest` — `src/uninstall/discover.ts` preserves the frozen 0.4/0.5 skill manifest (including `orchestrate` and `code-loop`) and `setup`/`wolven-guide` offer cleanup

### Wave 2

- [ ] `R2.1` / `proof-harness-06-single-ok-setup` — `setup` integration tests confirm single-summary, single-ok 2-phase execution (`--offline` supported) across in-repo and empty-repo contexts
- [ ] `R2.2` / `proof-harness-06-agents-md-markers` — `setup` tests confirm `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` idempotency and outside-text preservation
- [ ] `R2.3` / `proof-harness-06-uniform-quiet-layout` — `setup` tests confirm identical `.wolven-harness/` layout for empty and existing repos
- [ ] `R2.4` / `proof-harness-06-primary-runtime-wiring` — `src/setup/runtimes.ts` tests confirm automatic Layer 1 inline rule and skill discovery wiring across Claude Code, Cursor, Codex, and Antigravity with `rulesMode` preserving native rules alongside `inline` runtimes
- [ ] `R2.5` / `proof-harness-06-tlc-direct-fetch` — TLC fetch tests confirm dynamic tarball discovery of `tlc-spec-lean`, `tlc-spec-driven`, and `LICENSE`, root `.specs/` preservation, `python3` (3.8+) warning, offline fallback, and unchanged `package.json` dependencies
- [ ] `R2.6` / `proof-harness-06-qmd-path-check` — QMD `PATH` check tests confirm `qmd update` when present, direct `docs/adrs/` fallback + 1-line install hint when absent, and zero global binary installs in `setup`
- [ ] `R2.7` / `proof-harness-06-runtime-hooks-3layer` — Hook wiring tests confirm shared Layer 2 `SessionStart` (+ Claude `source: "compact"`) reminder, Layer 3 `secret-path-guard.mjs` adapter across all 4 runtimes (exit `0` + protojson deny for Antigravity; exit `2`/deny JSON for Claude/Cursor/Codex), and Codex `/hooks` trust hint
- [ ] `R2.8` / `proof-harness-06-secret-guard-property-key` — `secret-paths.mjs` and `secret-path-guard.mjs` tests confirm `Property.key` / `item.key` expressions are allowed while real `.key` and secret files stay deterministically blocked

### Wave 3

- [ ] `R3.1` / `proof-harness-06-inplace-adr-detection` — `setup` and `validate` tests confirm detection of in-place ADR folders, strict validation on harness ADRs only, and detect-and-warn on legacy/unfilterable client ADRs without migration
- [ ] `R3.2` / `proof-harness-06-adr-neighbor-format` — `wolven-adr/SKILL.md` specifies neighbor ADR folder/format inspection and durable-ADR boundary vs. `.specs/STATE.md`
- [ ] `R3.3` / `proof-harness-06-qmd-deprecated-exclusion` — QMD config/index tests confirm automated `deprecated` / superseded exclusion for harness/archived ADRs and detect-and-warn for unfilterable client formats
- [ ] `R3.4` / `proof-harness-06-no-adr-hint` — `setup` summary test on an ADR-free repo confirms 1-line `wolven-guide` audit hint

### Wave 4

- [ ] `R4.1` / `proof-harness-06-full-automated-gates` — `pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate` all exit 0
- [ ] `R4.2` / `proof-harness-06-clean-session-4-runtimes` — Calibrated 4-Cynefin-prompt acceptance, fail-closed `PreToolUse` deny smoke test (Antigravity exit `0` + protojson deny; Cursor `.cursor/hooks.json`), and Claude `/compact` retention check pass across all 4 primary runtimes
- [ ] `R4.3` / `proof-harness-06-docs-sync` — `site/`, `AGENTS.md`, and `CONTRIBUTING.md` updated and `pnpm docs:build` exits 0

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Build | `pnpm build` | End of Wave 2, 3, 4 | exit 0 | Fix; do not proceed |
| Unit & integration tests | `pnpm test` | End of each wave | exit 0 | Fix; do not proceed |
| Lint & format | `pnpm lint` | End of each wave | exit 0 | Fix; do not proceed |
| Comment discipline | `pnpm comments` | End of Wave 4 (before handoff) | exit 0 | Fix; do not proceed |
| Integrity | `pnpm validate` (`harness:validate`) | End of each wave | exit 0 | Fix; do not proceed |
| Docs site build | `pnpm docs:build` | End of Wave 4 | exit 0 | Fix; do not proceed |
| Clean-session runtime acceptance | Calibrated 4-Cynefin prompts + fail-closed `PreToolUse` deny smoke test + Claude `/compact` retention across Claude Code, Cursor, Codex, Antigravity | End of Wave 4 | All 4 route QMD → guard → Cynefin and fail closed on secret paths | Fix wiring/rules/hooks; do not release |
| Spec obligations | `proof-harness-06-spec-obligations` — unique proof per obligation; all nine dimensions landed; `n/a` cites unchanged surface; all acceptance boxes paired | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| An executable plan (unit order, unit tables, `Subagent` column) from this skill | `code-plan` only |
| Numbering or promoting ADRs inline inside this spec | `adr` skill only |
| Implementing code or editing `src/` / `templates/` from this spec | `code-execute` only |
| Parent multi-repo install and broad external ADR normalization (`0.6.1`), multi-round `wolven-swarm` evaluation, secondary runtime wiring, or child-repo shortcut | `0.6.1` follow-up / `docs/deferrals/` only |

## ADR

- **Offer?** Yes — Wave 1 requires promoting two durable architecture decisions via the `adr` skill (one superseding the previous quiet install contract with the 0.6 install/skill/Cynefin/3-layer-enforcement contract, and one recording third-party TLC skill delivery via direct GitHub fetch).
- **Skip:** Concrete numbering and supersession order until `U-pr134-adr-order` is resolved.
- **Read first:** `docs/adrs/adr-000-record-architecture-decisions.md` and `docs/adrs/adr-008-harness-06-public-contract.md` before invoking `adr` to create/promote `adr-NNN-<slug>.md`.
