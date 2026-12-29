---
type: adr
title: "Wolven Harness 0.6 public contract: one-ok setup, automatic wiring, and in-place ADRs"
description: Supersede ADR-007 with 0.6 two-phase one-ok setup, 3-layer enforcement across the 4 primary runtimes, marked root AGENTS.md block, uniform quiet layout, in-place ADRs, frozen legacy skill manifest upgrade, and 0.6.0/0.6.1 release split.
status: stable
---

# Wolven Harness 0.6 public contract: one-ok setup, automatic wiring, and in-place ADRs

## Context

`ADR-007` established the quiet install under `.wolven-harness/` as the default at
a repository root while keeping `setup` strictly create-only on root `AGENTS.md`
and delegating initialization, runtime wiring, and QMD setup to `harness-init`.

Install-journey tests on 0.4.1 (`docs/notes/install-journeys/install-journeys-note.md`)
showed that leaving those steps out of `setup` causes quiet installs to leave
`harness-init`, QMD indexing, runtime wiring, existing client ADRs, and
multi-repo parent folders unfinished or failing `doctor`.

This record defines the 0.6 public contract to close those gaps in a single
`setup` pass, incorporating primary-source runtime enforcement research
(`docs/notes/runtime-enforcement/runtime-enforcement-note.md`) and live Gate F
empirical validation. PR #134 (dropping `harness-score`) also targets `ADR-007`;
numbering and formal supersession of `ADR-007` will be finalized on promotion
once PR #134's merge order is settled. The companion third-party TLC skills ADR
records the upstream fetch mechanism for the spec skills adopted in 0.6.

## Decision

The items in this section are the public contract. Nothing else is.

### Carried forward from `ADR-007`

The following contract surface from `ADR-007` remains unchanged in 0.6:

- **Commands and exit codes:** `wolven-harness <command> [options]` for
  `setup`, `doctor`, `validate`, `comments`, and `skills`. `--help`/`-h` and
  `--version`/`-v` behavior, unknown-command stderr/stdout handling, and exit
  codes (`0` on success, `1` on any handled failure) are preserved.
- **Registered runtime ids:** `claude`, `codex`, `cursor`, `opencode`, `amp`,
  `copilot`, `gemini`, `kiro`, `antigravity`. Once listed, an id is never
  removed without a superseding ADR.
- **`validate`, `comments`, `doctor`, and `skills` guarantees:** Finding
  formats, exit codes, finding codes/kinds, `--base` resolution order, and
  `skills` load paths and replacement guarantees remain as recorded in
  `ADR-007`.
- **`.wolven-harness.json` schema `version: 1`:** Existing keys, validation
  rules, unknown-key preservation, and key ordering remain compatible.

### Two-phase, one-command, one-ok `setup`

- `setup` detects the repository location (in-repo, empty repository, or parent
  folder above one or more child git repositories), existing ADR folders,
  existing agent files, and installed runtimes.
- `setup` presents one summary before writing — including the exact short marked
  block to insert into root `AGENTS.md` — and asks for a single ok.
- After that single ok, `setup` executes in two phases (`--offline` skips Phase
  2 network steps cleanly):
  - **Phase 1 (atomic offline local write):**
    1. **Harness installation** into `.wolven-harness/`.
    2. **Marked root `AGENTS.md` block** insertion/update (shown in full before
       the single ok).
    3. **Primary runtime 3-layer wiring** for `claude`, `cursor`, `codex`, and
       `antigravity`, fixing `rulesMode` so `inline` runtimes do not strip
       native rules for other runtimes. The five secondary runtimes (`opencode`,
       `amp`, `copilot`, `gemini`, `kiro`) keep the marked `AGENTS.md` fallback
       per
       `docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`.
    4. **Upgrade 0.4/0.5 → 0.6 cleanup offer:** handled inside `setup` (and
       `wolven-guide`) backed by a **frozen legacy skill manifest** in
       `src/uninstall/discover.ts` (including previously missing `orchestrate`
       and `code-loop`), so removing retired skill templates never breaks
       legacy-skill ownership detection.
  - **Phase 2 (best-effort network/external steps):**
    1. **Third-party TLC skill fetch** (`tlc-spec-lean` and `tlc-spec-driven`)
       via dynamic GitHub tarball discovery per the companion third-party TLC
       skills ADR.
    2. **QMD detection and indexing (no global binary install):** check for
       `qmd` on `PATH`; when present, run `qmd update` automatically; when
       absent, fall back cleanly to direct `docs/adrs/` reads and print the
       one-line `qmd` install command — honoring `ADR-007`'s precedent of never
       installing global binaries or dependencies in `setup`.

### `AGENTS.md` marked block exception

- Reverses `ADR-007`'s rule that `setup` never creates or edits the client's
  root `AGENTS.md`.
- `setup` may add or update one short marked block
  (`<!-- wolven-harness:start -->` ... `<!-- wolven-harness:end -->`) in root
  `AGENTS.md` after displaying the exact block in the single-ok summary.
- All text outside the `<!-- wolven-harness:start -->` and
  `<!-- wolven-harness:end -->` markers is preserved untouched.

### Uniform quiet layout

- Both new (empty) repositories and existing repositories use the
  `.wolven-harness/` quiet layout by default.
- There is no separate root-tracked (`home`) default for empty repositories.

### In-place ADRs and search hygiene

- Existing client ADRs stay where they are. `setup` detects common ADR folders
  and adds them to `.qmd/index.yml`.
- `validate` enforces strict profile rules only on harness ADRs
  (`.wolven-harness/docs/adrs/`); pre-existing client ADRs stay untouched, are
  indexed in QMD, and the harness detects and warns on legacy formats or
  superseded client ADRs that QMD cannot auto-filter.
- New ADRs follow the repository's existing ADR folder and format.
- ADR recording is proactive: `stable` (in-force) on Human tradeoff decisions,
  and `draft` when agent-initiated.
- Deprecated and superseded ADRs are excluded from QMD search (Issue #137).
- In repositories without ADRs, recording is incremental by default. `setup`
  prints a one-line summary hint pointing to `wolven-guide` for an optional
  simple (~5 ADRs) or full audit, with no extra CLI prompt during `setup`.

### Release split (`0.6.0` core → additive `0.6.1`)

- **`0.6.0` (single-repo daily companion core):** Ships the two-phase `setup`,
  3-layer enforcement across the 4 primary runtimes, uniform quiet layout,
  in-place client ADR indexing, frozen legacy skill manifest upgrade, and TLC
  spec skills.
- **`0.6.1` (additive minor/patch under `ADR-007`'s pre-1.0 semver policy):**
  Parent-folder multi-repo (`R3.5`, where Antigravity's `.git` boundary
  discovery requires dedicated handling) and broad multi-format external ADR
  auto-normalization are split cleanly into additive `0.6.1`:
  - Child repositories are discovered dynamically at runtime;
    `.wolven-harness.json` carries no child-repo registry, preserving
    `docs/deferrals/multi-repo-install/multi-repo-install-deferral.md`.
  - The harness git ignores child repositories, while a single QMD index
    covers both the parent harness home and discovered children.
  - **Precedence split:** each child repository decides its own code
    conventions; the parent harness decides security and workflow.
  - **ADR placement:** child-specific ADRs land in the child repository's code
    PR only when the child already has a docs folder; otherwise they land in
    the harness home. Cross-repo ADRs always land in the harness home.
  - Opening an agent directly inside a child repository via a machine-local
    shortcut remains deferred in
    `docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md`.

### 3-layer enforcement across primary runtimes and Cynefin router

- **Layer 1 — Always-on inline Cynefin router rule (~10–12 lines with
  micro-examples):** Routes every task before work begins (`QMD` →
  `pragmatic-guard` → Cynefin domain classification: **Clear** just do it;
  **Complicated** `tlc-spec-lean` for low error cost / `tlc-spec-driven` for
  high error cost; **Complex** `wolven-wizard`; **Chaotic** stabilize first,
  then reclassify; **Confused** `wolven-grilling`; **"Só faz"** always
  bypasses routing). Wired natively per primary runtime with no `@file`
  indirection for critical text:
  - **Cursor:** `.cursor/rules/*.mdc` (`alwaysApply: true`, inline body).
  - **Antigravity:** `.agents/rules/*.md` (`trigger: always_on`, inline body)
    plus `.agents/skills.json` pointing into `.wolven-harness/.agents/skills`.
  - **Claude Code:** `.claude/rules/wolven-router.md` + `CLAUDE.local.md` so
    existing `CLAUDE.md` cannot shadow `AGENTS.md`.
  - **Codex:** compact marked `AGENTS.md` block well under the 32 KiB
    `project_doc_max_bytes` cap.
- **Layer 2 — Lightweight `SessionStart` context-reminder hook:** One shared
  Node hook script wired on `SessionStart` (and Claude Code `source: "compact"`)
  across all 4 primary runtimes. Per-turn (`UserPromptSubmit` /
  `PreInvocation[0]`) hooks are NOT added unconditionally — only if a runtime
  shows multi-turn drift after `SessionStart`.
- **Layer 3 — Deterministic `PreToolUse` security-only guard:**
  `secret-path-guard.mjs` (security-only, never workflow policing) extended to
  all 4 primary runtimes via a thin output adapter: exit `2` / deny JSON for
  Claude Code, Cursor, and Codex; exit `0` + strict camelCase protojson
  `{"decision":"deny"}` for Antigravity, fixing the `.key` false positive on
  code/property expressions such as `Property.key` in `secret-paths.mjs`.
  Per Gate F empirical findings, Codex requires a one-time `/hooks` trust
  confirmation for `.codex/hooks.json`, so `setup` and `wolven-guide` print a
  one-line hint.
- Approving a plan authorizes per-slice local commits; `git push` still requires
  separate confirmation.
- **Base skills:** `wolven-guide`, `wolven-grilling`, `wolven-pr` (includes
  commit), `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm` (v1
  lean; multi-round evaluation is deferred in
  `docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md`),
  `qmd`, `pragmatic-guard`, plus TLC's `tlc-spec-lean` and `tlc-spec-driven`.
- **Catalogue skills:** `wolven-loop` (low-friction / bot shortcut through PR
  and review, without `code-ci`). `code-ci` stays out of base. Vendor skills
  (`prototype`, `the-fool`, `the-jury`, `handoff`) remain unrevised.

### Not contract

These may change in any release:

- Human-readable messages and hints, including finding messages, fix lines, and
  reasons.
- Prompt wording and the terminal UI, including colour and progress output.
- The content of `--verbose` and `--debug` output, and the `claims:` and
  `ignored:` lines of `validate`.
- The contents of template files.
- The set of skills and their text, and the skill sets' membership.
- The exact order of findings within a level.
- Which files `setup` creates to wire a runtime's skills and rules, and the
  markers each runtime is detected by.

## Change policy

A breaking change to any contract item needs all three:

1. A new ADR that supersedes this one.
2. A prior release that keeps the old behaviour and emits a deprecation
   warning.
3. A `feat!` or `BREAKING CHANGE` commit.

Retiring `code-spec`, `code-plan`, and `code-execute` and changing `setup`'s
root `AGENTS.md` rule are breaking changes and require a `BREAKING CHANGE:`
footer in the 0.6 release commit.

These are additive and allowed in a minor release:

- A new command that preserves the existing commands and their guarantees.
- A new command flag.
- A new runtime id.
- A new warning-level finding code or comment kind that does not fail the run.
- A new optional config key.
- A new `doctor` finding code at any level; this command is not a CI gate.

A new error-level finding code in `validate` counts as breaking, because it
can turn a passing CI run red. A new `comments` kind counts as breaking for the
same reason.

release-please runs with `bump-minor-pre-major` and
`bump-patch-for-minor-pre-major`. Below 1.0 a `feat` bumps the patch, and a
minor bump is only for a breaking change marked `feat!` or `BREAKING CHANGE`.
A breaking change still bumps the minor rather than the major. The version
number is not the guarantee. This policy is.

## Consequences

- Upon promotion (once PR #134's merge order against `ADR-007` is settled),
  this record supersedes `ADR-007`.
- **Rejected options:**
  - *Global `qmd` binary auto-install inside `setup`:* rejected to honor
    `ADR-007`'s precedent of never installing global binaries or dependencies
    during `setup`; `setup` checks `qmd` on `PATH`, runs `qmd update` when
    present, and prints the one-line install command when absent.
  - *Disposable `/wolven-migrate` skill:* rejected in favor of handling
    0.4/0.5 → 0.6 cleanup inside `setup` and `wolven-guide` backed by a frozen
    legacy skill manifest in `src/uninstall/discover.ts`.
  - *Unconditional per-turn Layer 2 hooks across all 4 runtimes:* rejected in
    favor of `SessionStart` (plus Claude `source: "compact"`) unless a runtime
    empirically shows multi-turn drift.
  - *`PreToolUse` workflow policing:* rejected in favor of keeping
    `PreToolUse` strictly security-only (`secret-path-guard.mjs`).
  - *Bundling parent-folder multi-repo into breaking `0.6.0`:* rejected in
    favor of shipping the single-repo daily companion core in `0.6.0` and
    splitting `R3.5` multi-repo and broad external ADR auto-normalization into
    additive `0.6.1`.
  - *Standalone `complexity-router` skill:* rejected in favor of a ~10–12 line
    always-loaded rule so routing is guaranteed on every turn without an extra
    skill-load hop.
  - *Copying or migrating existing client ADRs into `.wolven-harness/`:*
    rejected in favor of indexing and authoring ADRs in place.
  - *Separate root-tracked layout default for empty repositories:* rejected in
    favor of a single uniform `.wolven-harness/` quiet layout.
  - *Extra CLI prompt for an initial ADR audit during `setup`:* rejected to
    preserve the single-ok `setup` flow; users who want an audit run
    `wolven-guide`.
  - *Retiring `code-loop` completely:* rejected because active workflows depend
    on it; it moves to the catalogue as `wolven-loop` without `code-ci`.
- **Recorded deferrals:**
  - Secondary runtime native wiring (`docs/deferrals/secondary-runtimes-06-wiring/secondary-runtimes-06-wiring-deferral.md`).
  - Machine-local shortcut for opening an agent directly inside a child repo
    (`docs/deferrals/child-repo-local-shortcut/child-repo-local-shortcut-deferral.md`).
  - Multi-round evaluation for `wolven-swarm`
    (`docs/deferrals/swarm-multi-round-eval/swarm-multi-round-eval-deferral.md`).
  - Dynamic multi-repo discovery continues to preserve
    `docs/deferrals/multi-repo-install/multi-repo-install-deferral.md`.
