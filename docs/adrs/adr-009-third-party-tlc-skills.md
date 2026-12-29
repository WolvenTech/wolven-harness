---
type: adr
title: Adopt TLC spec skills via direct GitHub fetch with CC-BY-4.0 attribution
description: Install tlc-spec-lean and tlc-spec-driven from tech-leads-club/agent-skills main via Node built-in fetch and tar with CC-BY-4.0 attribution and zero new runtime dependencies.
status: stable
---

# Adopt TLC spec skills via direct GitHub fetch with CC-BY-4.0 attribution

## Context

In 0.6 (see the companion 0.6 public contract ADR), `@wolven-tech/harness`
replaces `code-spec`, `code-plan`, and `code-execute` with Tech Leads Club's
`tlc-spec-lean` and `tlc-spec-driven` skills. Adopting TLC's maintained spec
skills reduces maintenance burden in this repository while delivering
single-approval lean slicing and requirement-tested driven flows.

The Human trusts TLC's upstream channel and explicitly forbade pinning a version
or forking TLC skill content into `@wolven-tech/harness`. On 2026-12-29, a
throwaway spike compared TLC's CLI installer
(`npx @tech-leads-club/agent-skills`) against a direct GitHub tarball fetch
(`codeload.github.com/tech-leads-club/agent-skills/tar.gz/refs/heads/main`).

## Decision

- **Dynamic GitHub tarball discovery with zero new dependencies:** During
  `setup` and updates, fetch ONLY `tlc-spec-lean` and `tlc-spec-driven`
  (latest from `tech-leads-club/agent-skills` `main`) plus the upstream `LICENSE`
  file using Node's built-in `fetch` and `tar` extraction into
  `.wolven-harness/.agents/skills/`. Validated in Gate F (1.67s): list the
  archive via `tar -tzf` and locate `tlc-spec-lean/SKILL.md`,
  `tlc-spec-driven/SKILL.md`, and root `LICENSE` dynamically instead of
  hardcoding `(development)` and `--strip-components=5`. This adds zero npm
  runtime dependencies, preserving the repository's `yaml` + `@clack/prompts`
  runtime-dependency rule.
- **No forking or pinning:** Never fork or pin TLC skill content inside
  `@wolven-tech/harness` templates. Updates pull the latest directly from TLC's
  upstream GitHub repository.
- **CC-BY-4.0 attribution:** Preserve upstream CC-BY-4.0 attribution by
  writing `LICENSE` / `NOTICE` alongside the installed TLC skills.
- **Artifact directory, `.specs/` root invariant, and `python3` check:** Keep
  `.specs/` at the repository root as TLC's upstream artifact directory.
  Gate F empirical testing confirmed `lean_config.py` does NOT relocate
  `.specs/`: `validate_plan.py` and `check_commit.py` require root `.specs/`
  (and `check_commit.py` explicitly exempts `.specs/` from untracked warnings and
  enforces Conventional Commits cleanly on Python 3.15.2). Emit a non-blocking
  warning during `setup` and `wolven-guide` when `python3` (3.8+, stdlib only,
  required by TLC validation scripts) is absent from `PATH`.
- **ADR boundary (`wolven-adr` vs `.specs/STATE.md`):** Durable architecture
  decisions go to `wolven-adr` (`docs/adrs/adr-NNN-<slug>.md`) rather than
  living only as `AD-NNN` entries inside `.specs/STATE.md`; the Cynefin router
  rule and `wolven-adr` document this boundary.
- **Offline and network-failure handling:** Network failures during the TLC
  fetch report a clear, actionable retry hint without corrupting the rest of
  the harness installation.

## Consequences

- **Rejected options:**
  - *Bundling or forking TLC skills inside `templates/`:* rejected because it
    violates the upstream-channel decision and creates ongoing maintenance
    drift.
  - *Pinning a specific release tag or commit SHA:* rejected because the Human
    explicitly chose to track the latest from TLC's `main` branch.
  - *Wrapping `npx @tech-leads-club/agent-skills` in a scratch directory:*
    rejected after the 2026-12-29 spike showed it is 2.6x slower (3.99s vs
    1.53s), writes to `~/.cache/agent-skills/`, leaves `.skill-lock.json` and
    `.skill-meta.json` cleanup overhead, and lagged `main`.
- **Tradeoffs:**
  - `setup` requires network access to fetch TLC skills; when offline or when a
    fetch fails, the core harness remains usable and `setup` guides the user on
    how to retry.
  - Upstream breaking layout changes in `tech-leads-club/agent-skills` can
    affect fresh installs until the fetch extraction path in `setup` is updated.
