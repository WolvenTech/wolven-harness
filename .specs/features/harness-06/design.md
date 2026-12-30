# Harness 0.6 Design

**Spec**: `.specs/features/harness-06/spec.md`
**Status**: Draft
**Reviewed**: review.md

---

## Architecture Overview

Harness 0.6 refactors installation, skill routing, runtime enforcement, and ADR validation into four sequential waves without adding any npm runtime dependency beyond `yaml` and `@clack/prompts`.

```mermaid
flowchart TD
    S[setup CLI] --> P1[Phase 1: Atomic Local Writes under .wolven-harness/ + Marked AGENTS.md]
    P1 --> P2[Phase 2: Best-Effort External Steps]
    P2 --> TLC[Direct GitHub Tarball Fetch: tlc-spec-lean, tlc-spec-driven, LICENSE]
    P2 --> QMD[qmd PATH Check: qmd update or docs/adrs/ fallback]
    P1 --> R1[Layer 1: Always-Loaded Cynefin Router Rule]
    P1 --> R2[Layer 2: Shared Node SessionStart + Claude compact Hook]
    P1 --> R3[Layer 3: PreToolUse secret-path-guard.mjs + Runtime Output Adapter]
    P1 --> ADR[In-Place ADR Detection + .qmd/index.yml #137 Exclusion]
```

---

## Code Reuse Analysis

### Existing Components to Leverage

| Component | Location | How to Use |
| --- | --- | --- |
| Skill set registry | `src/setup/skill-sets.ts` | Update `CORE_SKILLS` and `SET_SKILLS` to the 0.6 `wolven-*` roster and catalogue `wolven-loop` |
| Setup orchestrator & apply | `src/setup/{index,options,apply,summary,render-wolven}.ts` | Refactor into 2-phase single-ok flow (`--offline`), uniform `.wolven-harness/` layout, marked `AGENTS.md`, and 1-line hints |
| Runtime wiring & checks | `src/setup/runtimes.ts`, `src/doctor/runtime-checks.ts` | Fix `rulesMode` so `inline` runtimes do not suppress Claude/Cursor native rules; wire Layer 1–3 across 4 primary runtimes |
| Uninstall & legacy discovery | `src/uninstall/{discover,ownership,skill-handoff}.ts` | Preserve frozen 0.4/0.5 `KNOWN_HARNESS_SKILLS` manifest (adding `orchestrate`, `code-loop`) |
| Secret-path hooks | `templates/.agents/hooks/{secret-paths,secret-path-guard}.mjs` | Fix `Property.key` false positive in `secret-paths.mjs` and add runtime output adapter in `secret-path-guard.mjs` |
| ADR & repo validation | `src/validate/{adr-folders,claims,config,repo,spine}.ts` | Enforce strict validation on harness ADRs only; detect-and-warn on legacy/unfilterable client ADR folders |

### Integration Points

| System | Integration Method |
| --- | --- |
| GitHub codeload tarball | Node built-in `fetch` + `tar` stream listing/extraction (`src/setup/tlc.ts`) |
| QMD CLI | `child_process` `PATH` check + `qmd update`; `.qmd/index.yml` generation |
| Primary runtimes (Claude, Cursor, Codex, Antigravity) | Runtime-specific rule/skill/hook config files emitted by `src/setup/runtimes.ts` |

---

## Components

### 1. Consolidated Skill Roster & Cynefin Router

- **Purpose**: Consolidates Wolven skills under `wolven-*`, moves `wolven-loop` to the optional catalogue, retires the 10 replaced skills, and installs the ~10–12 line always-loaded Cynefin router rule.
- **Location**: `.agents/skills/`, `templates/.agents/skills/`, `.agents/rules/`, `templates/.agents/rules/`, `src/setup/skill-sets.ts`
- **Interfaces**:
  - `CORE_SKILLS`, `SET_SKILLS`, `skillFolders(sets)` in `src/setup/skill-sets.ts`
- **Dependencies**: `src/skills/parse.ts`
- **Reuses**: Existing `SKILL.md` frontmatter conventions and `SET_ORDER` partitioning test.

### 2. Frozen Legacy Skill Manifest

- **Purpose**: Preserves ownership detection and cleanup offers for 0.4/0.5 skills (`orchestrate`, `code-loop`, and the 10 retired skills) after their templates are removed.
- **Location**: `src/uninstall/discover.ts`, `src/setup/summary.ts`
- **Interfaces**:
  - `isKnownHarnessSkill(name: string): boolean`
  - `KNOWN_HARNESS_SKILLS: Set<string>`
- **Dependencies**: `src/uninstall/ownership.ts`
- **Reuses**: Existing `discover.ts` frontmatter identity and ownership classification.

### 3. Dynamic TLC GitHub Fetcher

- **Purpose**: Fetches `tlc-spec-lean/SKILL.md`, `tlc-spec-driven/SKILL.md`, and root `LICENSE` from `https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` into `.wolven-harness/.agents/skills/` with zero new npm dependencies.
- **Location**: `src/setup/tlc.ts` (new module)
- **Interfaces**:
  - `fetchTlcSkills(targetRoot: string, opts: { offline?: boolean; fetchImpl?: typeof fetch }): Promise<TlcFetchResult>`
  - `checkPython3(): Promise<boolean>`
- **Dependencies**: Node built-in `fetch`, `node:child_process` (`tar -tzf` / `tar -xzf`), `python3 --version` check
- **Reuses**: `src/setup/types.ts` `StepResult` reporting.

### 4. Two-Phase Single-Ok Setup & Marked `AGENTS.md`

- **Purpose**: Presents one summary, executes Phase 1 local atomic writes (uniform `.wolven-harness/` layout, idempotent `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` block in root `AGENTS.md`) before Phase 2 external steps (TLC fetch, `qmd` `PATH` check / `qmd update`).
- **Location**: `src/setup/{index,options,apply,summary,render-wolven}.ts`, `src/doctor/env-checks.ts`
- **Interfaces**:
  - `runSetup(argv: string[], io: Io, write?: TemplateWriter): Promise<number>` (existing CLI entry point in `src/setup/index.ts`)
  - `upsertAgentsMdBlock(existing: string | undefined, block: string): string` (replaces the inclusive marker span when both `<!-- wolven-harness:start -->` and `<!-- wolven-harness:end -->` appear in order, appends the marked block when neither appears, and throws `SetupError` if only one marker is present or `end` precedes `start`)
- **Dependencies**: `src/setup/runtimes.ts`, `src/setup/tlc.ts`
- **Reuses**: Existing `src/setup/ui.ts` `@clack/prompts` UI and `src/setup/config.ts`.

### 5. Three-Layer Runtime Wiring & Hook Adapter

- **Purpose**: Fixes `rulesMode` in `src/setup/runtimes.ts` so `inline` runtimes do not suppress native rules for Claude/Cursor; wires Layer 1 inline rules, Layer 2 shared Node `SessionStart` (+ Claude `compact`) reminder hook, and Layer 3 `PreToolUse` `secret-path-guard.mjs` with runtime-specific output adapter.
- **Location**: `src/setup/runtimes.ts`, `src/doctor/runtime-checks.ts`, `templates/.agents/hooks/session-reminder.mjs`, `templates/.agents/hooks/secret-path-guard.mjs`, `templates/.agents/hooks/secret-paths.mjs`
- **Interfaces**:
  - `formatGuardDeny(runtime: Runtime | 'default', reason: string): { exitCode: number; stdout?: string; stderr?: string }` — selected via `--runtime <id>` CLI argument in each runtime's generated hook config (`antigravity` emits exit `0` + `{"decision":"deny","reason":...}`; `claude`/`cursor`/`codex`/default emit exit `2` + existing deny JSON)
  - `isSecretPath(p: string): boolean` and `commandTouchesSecret(command: string): boolean` in `templates/.agents/hooks/secret-paths.mjs` (updated to allow code/property expressions such as `Property.key` and `item.key` while blocking real `.key`/secret file paths)
- **Dependencies**: `docs/notes/runtime-enforcement/runtime-enforcement-note.md` schema
- **Reuses**: Existing `RUNTIME_REGISTRY` in `src/setup/runtimes.ts`.

### 6. In-Place ADR Detector & #137 Deprecated Exclusion

- **Purpose**: Detects existing ADR directories (`docs/decisions`, `adr`, `adrs`, `docs/adr`, 3-digit/4-digit), indexes them in `.qmd/index.yml` excluding `deprecated`/superseded ADRs (#137), and restricts strict `validate` checks to harness ADRs while warning on legacy/unfilterable client ADRs.
- **Location**: `src/validate/{adr-folders,repo,config,spine}.ts`, `src/setup/summary.ts`, `templates/.qmd/index.yml`
- **Interfaces**:
  - `DetectedAdrFolder`: `{ dir: string; kind: 'harness' | 'legacy' | 'unrecognized'; naming: '3-digit' | '4-digit' | 'other'; files: string[] }`
  - `detectAdrFolders(root: string): Promise<DetectedAdrFolder[]>` (used by `checkAdrFolders` and `setup` `.qmd/index.yml` generation)
  - `#137` exclusion: `renderQmdIndex` scans detected harness/archived ADRs for `status: deprecated` or `status: superseded` frontmatter and emits negated glob exclusions in `.qmd/index.yml` `pattern`, while `detectAdrFolders` emits a warning for unfilterable client formats
- **Dependencies**: `src/frontmatter.ts`, `yaml`
- **Reuses**: Existing `src/validate/claims.ts` (`ADR-001` claim resolution remains unchanged).

---

## Error Handling

- **Phase 1 vs. Phase 2 atomicity**: Phase 1 writes to `.wolven-harness/` and marked `AGENTS.md` complete before Phase 2 starts. Any Phase 2 failure (offline, GitHub fetch error, missing `python3`, absent `qmd`) records a non-blocking warning in `StepResult` and never rolls back or corrupts Phase 1 files.
- **Hook fail-closed behavior**: `secret-path-guard.mjs` catches malformed/unparseable payloads and fails closed per runtime (Antigravity: exit `0` + `{"decision":"deny"}`; Claude/Cursor/Codex: exit `2` / deny JSON).

---

## Must never

| # | Mechanism |
| --- | --- |
| N1 | `package.json` dependency list is locked to `yaml` and `@clack/prompts`; `src/setup/` contains zero global binary install invocations (`npm i -g`, `brew install`) for `qmd`. |
| N2 | `upsertAgentsMdBlock` locates `<!-- wolven-harness:start -->` and `<!-- wolven-harness:end -->`, splices only the bounded span, and throws `SetupError` on malformed/partial markers; `runSetup` runs Phase 1 writes completely before invoking any Phase 2 network/external step. |
| N3 | `secret-path-guard.mjs` uses `formatGuardDeny` to emit exit `0` + `{"decision":"deny"}` for Antigravity and exit `2` + deny JSON for Claude/Cursor/Codex; `PreToolUse` configs register only `secret-path-guard.mjs` and never workflow rules. |
| N4 | `wolven-swarm/SKILL.md` enforces the 10-agent immediate cap and `tlc-spec-lean`-only constraint; the Cynefin router rule explicitly limits plan approval to local per-slice commits and requires separate Human confirmation for `git push`. |
| N5 | `src/validate/adr-folders.ts` and `src/validate/repo.ts` only warn on non-harness client ADR folders without modifying them; `KNOWN_HARNESS_SKILLS` in `src/uninstall/discover.ts` retains the frozen 0.4/0.5 list including `orchestrate` and `code-loop`. |

---

## Risks & Concerns

| Concern | Location | Impact | Mitigation |
| --- | --- | --- | --- |
| `rulesMode` in `src/setup/runtimes.ts` suppresses native rules when `inline` runtime is selected | `src/setup/runtimes.ts` | Claude Code and Cursor lose native Layer 1 rules when Codex/Antigravity are also configured | Fix `rulesMode` resolution so each runtime independently emits its own Layer 1 rule artifact (`H06-12`) |
| Antigravity treats non-zero hook exit codes as hook failure (fail-open) | `templates/.agents/hooks/secret-path-guard.mjs` | Real `.key`/secret reads could bypass guard on Antigravity | Pass `--runtime antigravity` in Antigravity's generated hook config so `formatGuardDeny` emits exit `0` + strict camelCase protojson `{"decision":"deny","reason":...}` (`H06-15`) |
| Upstream `tech-leads-club/agent-skills` tarball root folder name varies | `src/setup/tlc.ts` | Hardcoded `--strip-components` breaks extraction | Dynamically list archive entries via `tar -tzf` and match `*/tlc-spec-lean/SKILL.md`, `*/tlc-spec-driven/SKILL.md`, and `*/LICENSE` (`H06-13`) |
| Unfilterable third-party ADR formats cannot be excluded by frontmatter in QMD | `src/validate/adr-folders.ts` | Superseded external ADRs could appear in `qmd query` | Detect-and-warn cleanly on unfilterable client formats while automating exclusion for harness/archived ADRs (`H06-17`, `H06-19`) |

---

## Tech Decisions

| Decision | Choice | Rationale |
| --- | --- | --- |
| Tarball inspection over hardcoded strip depth | `tar -tzf` entry discovery before `tar -xzf` | Survives upstream branch/tag root directory naming changes without extra npm dependencies |
| Shared `SessionStart` + `secret-path-guard.mjs` scripts | Two lightweight Node `.mjs` scripts in `.agents/hooks/` | Keeps runtime hook logic single-source while adapting output JSON/exit codes per runtime |
