# Project state

## Decisions

| ID | Decision | Rationale | Status | Date |
| --- | --- | --- | --- | --- |
| AD-001 | Runtime dependencies remain `yaml` and `@clack/prompts` only; zero new npm runtime dependencies | Repository rule in `AGENTS.md` and `package.json`; TLC fetch uses Node built-in `fetch` + `tar` | active | 2026-12-29 |
| AD-002 | Architecture claims follow `ADR-001` and `ADR-000` profile ADRs under `docs/adrs/` (`status: stable` required for tracked claims) | `pnpm validate` enforces strict claim resolution on `docs/adrs/`; draft ADRs cannot be cited as `ADR-NNN` in tracked files | active | 2026-12-29 |
| AD-003 | `@wolven-tech/harness` tokenless OIDC npm publishing (`ADR-002`) and GitHub Pages release deploy remain unchanged | Release and Pages workflows are outside 0.6 feature scope | active | 2026-12-29 |
| AD-004 | `ADR-007` quiet install contract (CLI commands, exit codes, 9 runtime IDs, `.wolven-harness.json` `version: 1`) carries forward into 0.6, with `ADR-007` superseded on Wave 1 promotion of the 0.6 public contract ADR | `setup` becomes 2-phase single-ok with marked `AGENTS.md` block, uniform `.wolven-harness/` layout, 3-layer primary runtime wiring, and in-place ADRs | active | 2026-12-29 |
| AD-005 | Third-party TLC spec skills (`tlc-spec-lean`, `tlc-spec-driven`) are fetched dynamically from `tech-leads-club/agent-skills` `main` via `codeload.github.com` with CC-BY-4.0 `LICENSE` and never bundled, forked, or pinned; `.specs/` stays at repo root | Gate F spike (2026-12-29) validated `tar -tzf` dynamic discovery in 1.67s and confirmed `lean_config.py` / `validate_plan.py` / `check_commit.py` require root `.specs/` | active | 2026-12-29 |
| AD-006 | Parent-folder multi-repo install and broad external ADR auto-normalization are split to additive `0.6.1` | Unanimous 5–0 Jury verdict and Antigravity `.git` boundary discovery (`docs/deferrals/multi-repo-install/multi-repo-install-deferral.md`) | active | 2026-12-29 |
