# STATE

## Decisions

### AD-001
- **Decision**: Execute `setup` in two phases after a single confirmation—atomic local `.wolven-harness/` writes (including `--offline`) in Phase 1, best-effort network/external steps in Phase 2—and manage root `AGENTS.md` via idempotent `<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->` markers.
- **Reason**: Quiet installs on 0.4.1 left `harness-init`, QMD indexing, and runtime wiring unfinished while create-only `AGENTS.md` handling could not inject the router block safely alongside user-authored instructions.
- **Trade-off**: Root `AGENTS.md` is touched within its marker bounds rather than left untouched, requiring strict preservation of all outside content.
- **Scope**: `src/setup/**`, `src/doctor/**`, root `AGENTS.md`
- **Date**: 2026-12-29
- **Status**: active

### AD-002
- **Decision**: Fetch `tlc-spec-lean`, `tlc-spec-driven`, and root `LICENSE` dynamically from `https://codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main` using Node built-in `fetch` and `tar` into `.wolven-harness/.agents/skills/`, keeping `.specs/` at the repository root and adding zero npm runtime dependencies.
- **Reason**: Avoids forking or pinning upstream TLC skills in `templates/`, honors CC-BY-4.0 attribution, and preserves the two-dependency runtime constraint (`yaml` and `@clack/prompts`).
- **Trade-off**: Offline or restricted environments fall back to non-blocking warnings for TLC skills rather than bundled offline copies.
- **Scope**: `src/setup/**`, `templates/**`, `package.json`
- **Date**: 2026-12-29
- **Status**: active

### AD-003
- **Decision**: Enforce harness behavior across the four primary runtimes (Claude Code, Cursor, Codex, Antigravity) using three layers: Layer 1 always-loaded Cynefin router rule (~10–12 lines), Layer 2 lightweight `SessionStart` (plus Claude `compact`) context-reminder hook, and Layer 3 security-only `PreToolUse` `secret-path-guard.mjs` with a runtime-specific output adapter.
- **Reason**: Unconditional per-turn hooks add latency and `PreToolUse` workflow policing causes false blocks; Antigravity requires exit `0` + camelCase protojson `{"decision":"deny"}` to fail closed rather than fail open.
- **Trade-off**: The five secondary runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`) remain on the `AGENTS.md` fallback block until a follow-up release.
- **Scope**: `src/setup/runtimes.ts`, `src/doctor/runtime-checks.ts`, `templates/.agents/hooks/**`, `templates/.agents/rules/**`
- **Date**: 2026-12-29
- **Status**: active

### AD-004
- **Decision**: Detect and index existing client ADR folders in place in `.qmd/index.yml`, enforce strict `validate` rules on harness ADRs only while detecting-and-warning on legacy/unfilterable client ADRs, and exclude `deprecated` / superseded ADRs from QMD search.
- **Reason**: Forcing client repositories to migrate existing ADR directories creates adoption friction, while indexing superseded ADRs pollutes `qmd query` results.
- **Trade-off**: Unfilterable third-party ADR formats emit a warning rather than automated QMD filtering.
- **Scope**: `src/setup/**`, `src/validate/**`, `templates/.qmd/**`
- **Date**: 2026-12-29
- **Status**: active

## Testing

> From `AGENTS.md`, `package.json`, `test/*.test.ts`.

| Code layer | Test type | Depth | Location | Command |
| --- | --- | --- | --- | --- |
| Setup, runtimes, uninstall, validate, doctor | unit & integration | all branches, error/offline fallbacks, fixture repos | `test/**/*.test.ts` | `pnpm exec tsx --test <file>` |
| Hook scripts (`secret-paths.mjs`, `secret-path-guard.mjs`) | unit | allow/block matrix + all 4 runtime output schemas | `test/**/*.test.ts` | `pnpm exec tsx --test <file>` |
| TypeScript build & lint | static | full compile + Biome check | `src/`, `test/`, `site/` | `pnpm build; pnpm lint` |
| Repo integrity & comments | CLI gate | ADR claims, writing profile, comment discipline | `docs/`, `.agents/`, `src/` | `pnpm validate; pnpm comments` |

## Handoff

- **Feature**: `harness-06` / `.specs/features/harness-06/`
- **Phase / Slice**: Design / Tasks (pre-implementation, awaiting cold review and Human approval)
- **Completed**: none
- **In-progress** (file:line): none
- **Next step**: Run cold review on `design.md`, resolve findings, and present `spec.md` and `tasks.md` for Human approval.
- **Blockers**: Open dispositions `U-pr134-adr-order` and `U-specs-qmd-indexing`; awaiting Human approval on `spec.md` and `tasks.md`.
- **Uncommitted files**: `.specs/STATE.md`, `.specs/features/harness-06/spec.md`, `.specs/features/harness-06/design.md`, `.specs/features/harness-06/tasks.md`
- **Branch**: current worktree branch
