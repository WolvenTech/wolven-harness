# Harness 0.6 — Lean Setup, Cynefin Routing, TLC Specs & In-Place ADRs

**Approved**: 2026-12-29 - user: "Sim — aprovo explicitamente spec.md + tasks.md (#139) e plan.md (#140, com essas 2 decisões aplicadas) para as 3 sessões já iniciarem a implementação agora"
**Settled mid-build:** none
**Review:** sent at b22dda2
**Fix pass:** done - excluded deprecated ADRs from the qmd index and narrowed the claim scan to skip .qmd/ and .specs/
**Break the plan:** round 1 - critical: 5 - (1) extract full `tlc-spec-lean/` & `tlc-spec-driven/` skill dirs + atomic swap (`src/setup/tlc.ts`), (2) `isShippedHarnessSkill()` frozen fallback when retired templates are deleted (`src/uninstall/discover.ts`), (3) `--runtime antigravity` dispatch in `secret-path-guard.mjs` + existing hook-config merge & `.codex/config.toml` `[features] hooks = true` (`src/setup/runtimes.ts`), (4) refuse unpaired/duplicate `AGENTS.md` markers without truncating user text, (5) added `render-wolven.ts`/`apply.ts`/`options.ts`/`index.ts`/`spine.ts`/`drift.ts` to `Changes underneath`

## Problem

Quiet installs on 0.4.1 leave `harness-init`, QMD indexing, runtime wiring, and pre-existing client ADRs unfinished or failing `doctor`, as recorded in `docs/notes/install-journeys/install-journeys-note.md`. At the same time, `src/setup/runtimes.ts` currently wires no Antigravity hook, `rulesMode` suppresses native rules when `inline` runtimes are present, `templates/.agents/hooks/secret-paths.mjs` false-positives on code expressions like `Property.key`, and text-only rules (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules/*.mdc`, `.agents/rules/*.md`) remain advisory rather than deterministically enforced (`docs/notes/runtime-enforcement/runtime-enforcement-note.md`).

When this ships, a single `setup` confirmation leaves a repo-local `.wolven-harness/` install wired across all four primary runtimes (Layer 1 inline Cynefin router, Layer 2 `SessionStart` reminder, Layer 3 security-only `PreToolUse` guard), fetches `tlc-spec-lean` and `tlc-spec-driven` directly from upstream, indexes pre-existing client ADRs in place, and consolidates Wolven skills under `wolven-*`.

## Must never

| Must never | Mechanism | Criterion |
| --- | --- | --- |
| Corrupt Phase 1 `.wolven-harness/` state or fail `setup` when offline or when Phase 2 TLC fetch / `qmd` fails | 2-phase `setup` executes atomic local writes in Phase 1 before best-effort network/external Phase 2 steps (`--offline` skips Phase 2) | 12, 16, 17 |
| Overwrite or lose user-authored text in root `AGENTS.md` | `setup` inserts/updates only between `<!-- wolven-harness:start -->` and `<!-- wolven-harness:end -->` markers after showing the exact block in the summary, and refuses to modify `AGENTS.md` if markers are unpaired, reversed, or duplicated (door 3) | 13 |
| Install global binaries (`qmd`, `npx @tech-leads-club/agent-skills`) or add npm runtime dependencies | `setup` checks `qmd` on `PATH` only; TLC fetcher uses Node built-in `fetch` + `tar` (`package.json` keeps `yaml` and `@clack/prompts` only, door 7) | 16, 17 |
| Break legacy 0.4/0.5 skill ownership detection when retired templates are deleted | Frozen 0.4/0.5 skill manifest in `src/uninstall/discover.ts` (including `orchestrate`, `code-loop`, and `isShippedHarnessSkill()` fallback when retired template files are absent from `templates/`, door 5) | 8 |
| Fail open on real `.key` / secret files in Antigravity `PreToolUse`, or false-positive on `Property.key` / `item.key` expressions | `secret-path-guard.mjs` (`--runtime antigravity` in `.agents/hooks.json`) emits exit `0` + strict camelCase protojson `{"decision":"deny","reason":"..."}` for Antigravity while preserving exit `2` for Claude/Cursor/Codex (door 6); `secret-paths.mjs` distinguishes property expressions from file paths | 10, 11 |
| Auto-push to remote or run workflow policing in `PreToolUse` hooks | Cynefin router rule separates plan approval (local per-slice commits) from `git push` (separate confirmation); `PreToolUse` is security-only | 6, 11 |
| Pollute active `qmd query` results with `deprecated` / superseded ADRs or force-migrate client ADR folders | `.qmd/index.yml` excludes `deprecated`/superseded harness and archived ADRs; `validate` detects-and-warns on legacy/unfilterable client ADRs without migration | 18, 20 |
| Bundle, fork, or pin `tlc-spec-lean` / `tlc-spec-driven` inside `templates/`, or leave half-extracted TLC skills on failure | Dynamic `codeload.github.com` tarball fetch stages and atomically swaps full `tlc-spec-lean/` and `tlc-spec-driven/` skill directories plus root `LICENSE` into `.wolven-harness/.agents/skills/` (door 4) | 12 |

## External behavior

| Behavior relied on | Verified by | Evidence |
| --- | --- | --- |
| `https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` serves a gzipped tarball containing `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and root `LICENSE` under a top-level prefix | sandbox | 2026-12-29 Gate F spike: `tar -tzf` dynamic discovery completed in 1.67s (vs 3.99s for `npx @tech-leads-club/agent-skills`, which also wrote `~/.cache/agent-skills/`) |
| TLC scripts (`lean_config.py`, `validate_plan.py`, `check_commit.py`) require `.specs/` at repository root and Python 3.8+ stdlib | sandbox | 2026-12-29 Gate F empirical test on Python 3.15.2: `lean_config.py` does not relocate `.specs/`; `check_commit.py` exempts `.specs/` from untracked warnings |
| Claude Code loads `CLAUDE.local.md` and `.claude/rules/*.md` (without `paths:`), injects `SessionStart` (`source: "compact"`), and blocks `PreToolUse` via exit `2` or `permissionDecision: "deny"` | doc | `docs/notes/runtime-enforcement/runtime-enforcement-note.md` (Claude Code `memory`, `settings`, `hooks`, `best-practices` docs) |
| Cursor loads `.cursor/rules/*.mdc` (`alwaysApply: true`, `@file` NOT inlined), `.cursor/hooks.json` v1 (`sessionStart`, `preToolUse` exit `2` or `{"permission":"deny"}`) | doc | `docs/notes/runtime-enforcement/runtime-enforcement-note.md` (Cursor `rules`, `hooks`, `skills` docs) |
| OpenAI Codex loads `AGENTS.md` up to 32 KiB `project_doc_max_bytes`, `.codex/hooks.json` (`[features] hooks = true`, `SessionStart`, `PreToolUse` exit `2`), and requires one-time `/hooks` workspace trust | doc + sandbox | `docs/notes/runtime-enforcement/runtime-enforcement-note.md` (Codex `agents-md`, `hooks`) + Gate F finding requiring `/hooks` trust confirmation |
| Antigravity loads `.agents/rules/*.md` (`trigger: always_on`), `.agents/skills.json` `entries`, and `.agents/hooks.json` which fails open on non-zero exit and requires exit `0` + strict camelCase protojson `{"decision":"deny","reason":"..."}` | doc | `docs/notes/runtime-enforcement/runtime-enforcement-note.md` (`agy-customizations/docs/hooks.md`, `rules.md`, `json_configs.md`) |
| `qmd` CLI on `PATH` updates index via `qmd update` reading `.qmd/index.yml` | test | Existing `src/setup/` and `src/doctor/` `qmd` integration tests in `test/` |

## Shape

Reuses `src/skills/parse.ts` for skill metadata parsing, `src/setup/summary.ts` / `src/doctor/report.ts` / `src/validate/report.ts` for CLI reporting, `templates/.agents/hooks/secret-path-guard.mjs` as the shared security guard base, and `ADR-001` claim semantics. All outcome-changing rules (skill-set resolution, legacy manifest discovery, 2-phase setup orchestration, runtime/hook wiring, TLC tarball extraction, `secret-paths.mjs` matching, and ADR folder/deprecated detection) live in `src/` and `templates/.agents/hooks/` where `pnpm test` (`tsx --test "test/**/*.test.ts"`) covers them directly.

1. Operator runs `wolven-harness setup [--offline]` -> `src/cli.ts` (exists) -> `src/setup/index.ts` (exists) detects repo context, ADR folders, agent files, and runtimes, then renders one summary + marked `AGENTS.md` preview via `src/setup/summary.ts` (exists) for a single ok
2. Phase 1 atomic local writes: `src/setup/apply.ts` (exists) writes uniform `.wolven-harness/` layout (`ADR-008`, door 1), updates `.wolven-harness.json` (door 2), inserts/updates marked `AGENTS.md` block (door 3), writes `.qmd/index.yml` scoped to ADRs and harness docs, excluding root `.specs/` and `deprecated` ADRs, and surfaces any 0.4/0.5 legacy cleanup offer via `src/uninstall/discover.ts` (exists, door 5)
3. `src/setup/runtimes.ts` (exists, `rulesMode` fixed) wires Layer 1 inline Cynefin router rules (`.claude/rules/wolven-router.md` + `CLAUDE.local.md`, `.cursor/rules/wolven-router.mdc`, marked `AGENTS.md`, `.agents/rules/wolven-router.md` + `.agents/skills.json`), Layer 2 `SessionStart` reminder hook, and Layer 3 `secret-path-guard.mjs` (exists, door 6) using `secret-paths.mjs` (exists)
4. Phase 2 best-effort external steps (skipped on `--offline`): `src/setup/tlc.ts` (new, door 4) fetches `codeload.github.com` tarball via Node `fetch` + `tar`, dynamically discovers `tlc-spec-lean/SKILL.md` and `tlc-spec-driven/SKILL.md` to locate the prefix, stages and atomically extracts the full `tlc-spec-lean/` and `tlc-spec-driven/` directories plus root `LICENSE` into `.wolven-harness/.agents/skills/`, and warns if `tar` or `python3` (3.8+) is absent; `src/setup/index.ts` checks `qmd` on `PATH` and runs `qmd update` or prints the 1-line install command
5. Verification & ongoing usage: `src/validate/` (exists) enforces strict profile rules on harness ADRs and detects-and-warns on legacy/unfilterable client ADRs; `src/doctor/` (exists) verifies 4-runtime wiring, hooks, `qmd`, and TLC skills; `wolven-adr` inspects neighbor ADRs and respects `.specs/STATE.md` boundary

```mermaid
flowchart TD
    A["1. src/cli.ts (exists) -> src/setup/index.ts (exists) -> src/setup/summary.ts (exists)"] --> B["2. src/setup/apply.ts (exists) -> .wolven-harness.json (door 2) + src/uninstall/discover.ts (exists, door 5)"]
    B --> C["3. src/setup/runtimes.ts (exists) + secret-path-guard.mjs (exists, door 6) + secret-paths.mjs (exists)"]
    C -->|"not --offline"| D["4. src/setup/tlc.ts (new, door 4) + qmd PATH check"]
    C -->|"--offline"| E["5. src/validate/ (exists) + src/doctor/ (exists)"]
    D --> E
```

**Changes underneath**

| Front | What changes |
| --- | --- |
| domain | Base Wolven skills consolidate under `wolven-*` (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`), `wolven-loop` moves to catalogue, and `code-spec`/`code-plan`/`code-execute`/`code-commit`/`code-ci`/`harness-init`/`harness-doctor`/`harness-remove`/`wayfinder`/`orchestrate` retire from base |
| domain | `setup` quiet-install contract changes from create-only `AGENTS.md` + `harness-init` follow-up to 2-phase single-ok `setup` with marked `AGENTS.md` block and automatic 4-runtime 3-layer wiring |
| stored data | `.wolven-harness.json` stays `version: 1` (backward-compatible, unknown keys preserved); root `AGENTS.md` gains `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` markers; `.qmd/index.yml` adds detected client ADR folders and excludes root `.specs/` and `deprecated` ADRs |
| readers | `src/doctor/{runtime-checks,drift,env-checks}.ts`, `src/validate/{config,repo,spine,adr-folders}.ts`, `src/uninstall/discover.ts`, `src/setup/summary.ts`, and `qmd` read the updated layouts |
| shared code | `src/setup/skill-sets.ts`, `src/setup/runtimes.ts`, `src/setup/render-wolven.ts` (`renderQmdIndex`, `renderRouter`), `src/setup/apply.ts` (`applyTemplates`), `src/setup/options.ts` (`resolveOptions`), `src/setup/index.ts` (`runSetup`), `src/uninstall/discover.ts` (`KNOWN_HARNESS_SKILLS`, `isShippedHarnessSkill`), `src/validate/spine.ts` (`HARNESS_PATHS`), `src/doctor/drift.ts`, `templates/.agents/hooks/secret-paths.mjs`, and `templates/.agents/hooks/secret-path-guard.mjs` — callers (`grep -rn` across `src/` and `test/`) updated in Wave 1/2 |

```mermaid
erDiagram
    WolvenHarnessConfig ||--o{ SkillSetEntry : "selects"
    WolvenHarnessConfig ||--o{ RuntimeBinding : "wires"
    RuntimeBinding ||--o{ HookConfig : "configures"
    QmdIndex ||--o{ AdrFolder : "indexes"
    SkillSetEntry ||--o{ LegacySkillManifest : "owned by 0.4/0.5"
```

New: `tlc-spec-lean` and `tlc-spec-driven` extracted into `.wolven-harness/.agents/skills/` with root `LICENSE`; `.agents/rules/wolven-router.md`, `.claude/rules/wolven-router.md`, `.cursor/rules/wolven-router.mdc`, `.agents/hooks.json`, and shared `SessionStart` reminder hook. One-way constraints: `AGENTS.md` marker pair (door 3), `.wolven-harness.json` `version: 1` compat (door 2), frozen legacy skill manifest (door 5), Antigravity exit `0` protojson deny (door 6).

```mermaid
stateDiagram-v2
    [*] --> Phase1LocalWrite
    Phase1LocalWrite --> Phase2NetworkFetch : single ok & not --offline
    Phase1LocalWrite --> ReadyOffline : single ok & --offline
    Phase2NetworkFetch --> ReadyFull : TLC fetch + qmd ok
    Phase2NetworkFetch --> ReadyDegraded : fetch/qmd failed (non-corrupting warn)

    [*] --> AdrDraft : agent-initiated wolven-adr
    [*] --> AdrStable : Human tradeoff decision
    AdrDraft --> AdrStable : Human promotes via adr skill
    AdrStable --> AdrDeprecated : superseded (excluded from QMD)
```

## Surface

None - CLI commands (`wolven-harness setup [--offline]`, `validate`, `doctor`, `uninstall`) and native `PreToolUse` hook stdin/stdout adapters only; no HTTP routes added or changed.

## Landing

| One-way door | Literal shape | Alternative rejected |
| --- | --- | --- |
| 0.6 public contract superseding the quiet-install contract | 2-phase single-ok `setup`, uniform `.wolven-harness/` layout, 4-runtime 3-layer wiring, in-place ADRs, 0.6.0/0.6.1 split | Keeping `harness-init` as a mandatory post-`setup` step — left quiet installs incomplete and failing `doctor` |
| `.wolven-harness.json` schema compatibility | `version: 1` preserved, existing keys/ordering/unknown-key preservation unchanged | Bumping schema to `version: 2` — breaks existing 0.4/0.5 installs on upgrade |
| Marked root `AGENTS.md` block | `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` with exact preview before single ok; outside text untouched | Create-only `AGENTS.md` — cannot update router block idempotently when root `AGENTS.md` already exists |
| Dynamic TLC GitHub tarball fetch | `fetch("https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main")` + `tar -tzf` locating `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and `LICENSE`, staging and atomically swapping full `tlc-spec-lean/` and `tlc-spec-driven/` directories + `LICENSE` into `.wolven-harness/.agents/skills/`; root `.specs/` unchanged | Bundling/forking TLC in `templates/` (causes drift), pinning a SHA (violates upstream decision), extracting only `SKILL.md` (breaks `references/` and `scripts/*.py`), or `npx @tech-leads-club/agent-skills` (2.6x slower, writes `~/.cache/agent-skills/`) |
| Frozen 0.4/0.5 legacy skill manifest | `src/uninstall/discover.ts` retains full 0.4/0.5 skill list including `orchestrate` and `code-loop`, and `isShippedHarnessSkill()` falls back to the frozen legacy manifest when retired template directories are absent | Deleting retired names from discovery, leaving `isShippedHarnessSkill()` coupled to `templates/`, or adding a disposable `/wolven-migrate` skill — breaks ownership detection for upgrading users |
| Antigravity `PreToolUse` protojson adapter | `--runtime antigravity` in `.agents/hooks.json` emits exit `0` + strict camelCase `{"decision":"deny","reason":"..."}`; Claude/Cursor/Codex omit the flag and emit exit `2`/deny JSON | Non-zero exit code for Antigravity — Antigravity `hooks.json` fails open on non-zero exit |
| Zero new npm runtime dependencies | `package.json` `dependencies` stays `yaml` and `@clack/prompts` only | Adding `tar-stream` / `octokit` — violates repository runtime-dependency rule |

## Criteria

### S1: ADR Promotion, Skill Consolidation & Cynefin Router (P1)

Wave 1 establishes the 0.6 `wolven-*` skill roster, legacy 0.4/0.5 manifest, and always-loaded Cynefin router rule.

**Acceptance Criteria**

1. WHEN Wave 1 ADR promotion runs THEN the system SHALL promote the two draft 0.6 ADRs in `docs/adrs/` to `status: stable` via the `adr` skill. The 0.6.0 contract ADR SHALL supersede the prior quiet-install contract directly and incorporate the required scope from PR #134 without waiting for that PR to merge. `pnpm validate` SHALL exit `0`.
2. WHEN `src/setup/skill-sets.ts`, `.agents/skills/`, and `templates/.agents/skills/` are inspected THEN base skills SHALL consist of `wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `qmd`, `pragmatic-guard`, plus untouched vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`), with `wolven-loop` in the optional catalogue and retired skills (`code-spec`, `code-plan`, `code-execute`, `code-commit`, `code-ci`, `harness-init`, `harness-doctor`, `harness-remove`, `wayfinder`, `orchestrate`) absent from base
3. WHEN `wolven-guide`, `wolven-pr`, `wolven-adr`, and `wolven-wizard` `SKILL.md` files are read THEN `wolven-guide` SHALL absorb `harness-init`, `harness-doctor`, `harness-remove`, skill-choice help, and optional ADR audit; `wolven-pr` SHALL include commit; `wolven-adr` SHALL record `stable` on Human tradeoff decisions and `draft` when agent-initiated; and `wolven-wizard` SHALL support a `build` ticket using Lean/Driven without a 1-ticket-per-session limit
4. WHEN `wolven-swarm/SKILL.md` is read THEN it SHALL specify lean execution mode with disjoint files, immediate parallel start up to `10` agents (ask Human above `10`), `1` fresh evaluator, `1` fix pass, and SHALL forbid combining `wolven-swarm` with `tlc-spec-driven`
5. WHEN `wolven-loop/SKILL.md` and `src/setup/skill-sets.ts` are inspected THEN `wolven-loop` SHALL be an optional catalogue skill routing through the 0.6 flow → `wolven-pr` → `wolven-review`, stopping on `TRIED / NEED`, never merging, with `0` references to `code-ci`
6. WHEN the Cynefin router rule in `.agents/rules/` and `templates/.agents/rules/` is read THEN it SHALL be ~10–12 lines containing `1` micro-example per Cynefin domain (*Clear*, *Complicated*, *Complex*, *Chaotic*, *Confused*), QMD-first with direct `docs/adrs/` fallback → `pragmatic-guard`, `wolven-adr` durable-ADR boundary (not only `.specs/STATE.md`), `"Só faz"` bypass, and plan approval authorizing local per-slice commits while `git push` requires separate Human confirmation
7. WHEN `src/` is searched for retired base skill names THEN `src/setup/skill-sets.ts` and all `src/` callers SHALL reference only the 0.6 skill roster and `pnpm test && pnpm lint` SHALL exit `0`
8. WHEN `src/uninstall/discover.ts` inspects a 0.4/0.5 repo fixture containing `orchestrate`, `code-loop`, and other retired skills (with retired templates absent from `templates/.agents/skills/`) THEN `KNOWN_HARNESS_SKILLS` and `isShippedHarnessSkill()` SHALL detect all retired 0.4/0.5 skills via the frozen legacy manifest and `setup` / `wolven-guide` SHALL surface a cleanup offer

### S2: Hooks, Secret Guard, TLC Direct Fetch & 4-Runtime Wiring (P1)

Wave 2 wires deterministic 3-layer enforcement across the 4 primary runtimes and delivers TLC skills dynamically.

**Acceptance Criteria**

9. WHEN `setup` wires Layer 1 across `claude`, `cursor`, `codex`, and `antigravity` THEN `src/setup/runtimes.ts` (`rulesMode` fixed so `inline` does not suppress native rules) SHALL write `.claude/rules/wolven-router.md` + `CLAUDE.local.md`, `.cursor/rules/wolven-router.mdc` (`alwaysApply: true`, inline body, no `@file`), marked `AGENTS.md` block (`< 32 KiB`), and `.agents/rules/wolven-router.md` (`trigger: always_on`, inline body) + `.agents/skills.json`, while keeping `opencode`, `amp`, `copilot`, `gemini`, `kiro` on the `AGENTS.md` fallback
10. WHEN `secret-paths.mjs` evaluates command/path inputs THEN code/property expressions (`Property.key`, `item.key` in `node -e`, `jq`, `rg`) SHALL be allowed while real secret files (`cat server.key`, `cat ./a.key`, `*.key`, `git show HEAD:.key`, `rg foo server.key`) SHALL be blocked
11. WHEN `setup` wires Layer 2 and Layer 3 hooks across all 4 primary runtimes THEN it SHALL install a shared lightweight Node `SessionStart` (plus Claude `source: "compact"`) reminder hook (no unconditional per-turn hooks), wire security-only `PreToolUse` `.wolven-harness/.agents/hooks/secret-path-guard.mjs` (emitting exit `2`/deny JSON for Claude/Cursor/Codex, and exit `0` + strict camelCase `{"decision":"deny","reason":"..."}` via `--runtime antigravity` in `.agents/hooks.json`), merge or warn on pre-existing hook configs instead of silently skipping, ensure Codex `.codex/config.toml` enables `[features] hooks = true`, and print a 1-line Codex `/hooks` trust hint
12. WHEN `setup` or update runs the TLC fetcher THEN `src/setup/tlc.ts` SHALL fetch `codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` via Node `fetch` + `tar`, dynamically discover `tlc-spec-lean/SKILL.md` and `tlc-spec-driven/SKILL.md` to stage and atomically extract the full `tlc-spec-lean/` and `tlc-spec-driven/` directories plus root `LICENSE` into `.wolven-harness/.agents/skills/`, preserve root `.specs/`, add `0` npm runtime dependencies, warn non-blockingly if `tar` or `python3` (3.8+) is absent, and fall back without corrupting Phase 1 state or leaving partial skill directories when offline or fetch fails

### S3: 2-Phase Single-Ok Setup, Marked AGENTS.md & QMD PATH Check (P1)

Wave 2 completes the single-summary, single-ok setup experience across empty and populated repos.

**Acceptance Criteria**

13. WHEN `setup` updates root `AGENTS.md` THEN it SHALL insert/update only inside `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->`, preserve all text outside markers, produce identical output on a second run, and refuse to modify `AGENTS.md` if markers are unpaired, reversed, or duplicated
    - existing `AGENTS.md` without markers → block appended, outside text intact; re-run → single block updated in place, no duplicate markers; unclosed `start` marker → refused without truncating user text
14. WHEN `setup` runs on an empty repo or an existing repo THEN it SHALL apply the identical `.wolven-harness/` quiet layout in both cases
15. WHEN `setup [--offline]` runs THEN it SHALL display one summary (including the exact marked `AGENTS.md` block), ask for a single ok, execute Phase 1 atomic local writes first, and execute Phase 2 external steps last (or skip Phase 2 cleanly under `--offline`)
16. WHEN `setup` checks `qmd` on `PATH` THEN it SHALL never run a global binary install; if `qmd` is present it SHALL run `qmd update` automatically, and if absent it SHALL fall back to direct `docs/adrs/` reads and print the 1-line `qmd` install command

### S4: In-Place ADRs, Deprecated Exclusion & Neighbor Format (P1)

Wave 3 enables in-place client ADR indexing, strict-on-harness / warn-on-client validation, and #137 deprecated exclusion.

**Acceptance Criteria**

17. WHEN `setup` runs on a repo with existing ADR folders (`docs/decisions`, `adr`, `adrs`, `docs/adr`, 3-digit or 4-digit) THEN it SHALL detect and add them to `.qmd/index.yml`, and `validate` SHALL enforce strict profile rules on `.wolven-harness/docs/adrs/` while detecting-and-warning on legacy/unfilterable client ADRs without forcing migration
18. WHEN `wolven-adr` creates a new ADR THEN it SHALL inspect a neighbor ADR in the active repo to match its folder, numbering, and template format and respect the durable-ADR boundary vs. `.specs/STATE.md`
19. WHEN `.qmd/index.yml` is generated or checked THEN QMD SHALL be scoped to ADRs and harness docs and exclude root `.specs/`. Harness and archived deprecated or superseded ADRs SHALL be excluded from QMD search (Issue #137), and unfilterable client formats SHALL emit a warning.
20. WHEN `setup` runs on a repo with `0` existing ADRs THEN it SHALL default to incremental recording and print a 1-line summary hint offering an optional simple (~5 ADRs) or full ADR audit via `wolven-guide` without an interactive audit prompt

### S5: Full Automated Gates, 4-Runtime Clean-Session Acceptance & Docs Sync (P2)

Wave 4 validates all automated gates, live 4-runtime behavior, and documentation parity.

**Acceptance Criteria**

21. WHEN all Wave 1–3 edits land THEN `pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate` SHALL all exit `0`
22. WHEN clean-session acceptance runs across Claude Code, Cursor, Codex, and Antigravity THEN all 4 runtimes SHALL pass the 4 calibrated Cynefin prompts (Clear, Complicated-low, Complicated-high/ADR, Complex), pass the fail-closed `PreToolUse` deny smoke test (Antigravity exit `0` + protojson deny; Cursor `.cursor/hooks.json`), and Claude Code SHALL pass the `/compact` retention check
23. WHEN `site/`, `AGENTS.md`, and `CONTRIBUTING.md` are synced for 0.6 THEN `pnpm docs:build` SHALL exit `0`

## Out of scope

| Excluded | Why |
| --- | --- |
| Parent-folder multi-repo install and broad external ADR auto-normalization | Split to additive `0.6.1` per unanimous 5–0 Jury verdict and Antigravity `.git` boundary discovery (`docs/deferrals/multi-repo-install/multi-repo-install-deferral.md`) |
| Adding any new npm runtime dependency | `package.json` runtime dependencies must remain `yaml` and `@clack/prompts` only |
| Bundling, forking, or pinning `tlc-spec-lean` / `tlc-spec-driven` in `templates/` | Upstream channel decision; fetched dynamically from `main` |
| Modifying vendor skills (`prototype`, `the-fool`, `the-jury`, `handoff`) | Preserved untouched in base and templates |
| Custom 0.6 wiring or clean-session acceptance for the 5 secondary runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`) | Rely on `AGENTS.md` fallback (`docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`) |
| Multi-round fix/re-eval loop in `wolven-swarm` or combining `wolven-swarm` with `tlc-spec-driven` | Deferred in `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md` |
| Machine-local shortcut for opening an agent directly inside a child repo | Deferred in `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md` |
| Disposable `/wolven-migrate` skill, global `qmd` install in `setup`, unconditional per-turn hooks, `PreToolUse` workflow policing, interactive ADR audit prompt in `setup`, separate `complexity-router` skill | Refused by Jury 5–0 verdict / `pragmatic-guard` |

## Assumptions

| Assumption | Chosen default | Rationale | Confirmed? |
| --- | --- | --- | --- |
| `U-pr134-adr-order`: 0.6.0 ADR supersession and PR #134 | The 0.6.0 contract ADR directly supersedes the prior quiet-install contract and incorporates the required scope from PR #134 | All three implementation sessions can start without waiting for PR #134 to merge | y |
| `U-specs-qmd-indexing`: QMD collection scope | Restrict QMD to ADRs and harness docs. Exclude root `.specs/` from `.qmd/index.yml`. | Gate F confirmed TLC keeps its working files in root `.specs/` | y |

The plan schedules the non-blocking `tlc-spec-lean` vs. `wolven-swarm` benchmark after Wave 1 lands. Its results inform the post-0.6 `swarm-multi-round-eval` deferral.

**Open questions:** none - all resolved or logged above

## Answers

- `U-pr134-adr-order`: "Substituir diretamente o ADR&#45;007 na 0.6.0 (incorporando o que precisar do #134) para as 3 sessões já começarem agora" - criterion 1
- `U-specs-qmd-indexing`: "Manter o QMD restrito a ADRs e docs do harness (não indexar .specs/)" - criterion 19
- Jury 5–0 verdict & 0.6.0/0.6.1 split: "Split parent-folder multi-repo install (`R3.5`) and broad external ADR auto-normalization to additive `0.6.1`; ship single-repo 0.6.0 core with 2-phase single-ok `setup`, 3-layer primary runtime enforcement, in-place ADRs, frozen legacy manifest, and direct TLC fetch." - Out of scope, criteria 1–23
- Upstream TLC channel: "Fetch only `tlc-spec-lean` and `tlc-spec-driven` latest from `tech-leads-club/agent-skills` `main` via Node `fetch` + `tar` with CC-BY-4.0 `LICENSE`; never fork or pin; keep `.specs/` at repo root." - AD-005, criterion 12

## Differences from the source

None - no visual capture was attached; scope translates `docs/specs/harness-06/harness-06-spec.md` and `docs/specs/harness-06/harness-06-plan.md`.

## Sources

- `docs/specs/harness-06/harness-06-spec.md` - binding - frozen 0.6.0 obligations, nine-dimension landings, and gates
- `docs/specs/harness-06/harness-06-plan.md` - binding - ordered 16 work units across 4 waves
- `docs/notes/runtime-enforcement/runtime-enforcement-note.md` - primary-source 4-runtime loading, hooks, and 3-layer enforcement
- `docs/notes/install-journeys/install-journeys-note.md` - 0.4.1 quiet-install failure evidence
- `docs/adrs/adr-000-record-architecture-decisions.md`, `docs/adrs/adr-001-claim-path.md`, `docs/adrs/adr-002-public-npm-oidc.md`, `docs/adrs/adr-008-harness-06-public-contract.md`, `docs/adrs/adr-009-third-party-tlc-skills.md` - `stable` repo ADRs
- `docs/deferrals/multi-repo-install/multi-repo-install-deferral.md`, `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md`, `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md`, `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md` - `stable` deferrals
