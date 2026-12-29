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
empirical validation. The companion third-party TLC skills ADR records the
upstream fetch mechanism for the spec skills adopted in 0.6.

## Decision

The items in this section are the public contract. Nothing else is.

### Commands

`wolven-harness <command> [options]`. The commands are `setup`, `doctor`,
`validate`, `comments`, and `skills`.

- No command, `--help` or `-h` as the first argument prints usage to stdout
  and exits 0.
- `--version` or `-v` as the first argument prints `<package name> <version>`
  and exits 0.
- An unknown command writes the error message to stderr and usage to stdout,
  then exits 1.
- Every command exits 0 on success and 1 on any handled failure. No other
  exit code is used.

### Runtime ids

`claude`, `codex`, `cursor`, `opencode`, `amp`, `copilot`, `gemini`, `kiro`,
`antigravity`. Each id names one agent runtime. Which files `setup` creates
for an id is not contract (see Not contract), but an id, once listed, is
never removed without a superseding ADR.

### `doctor`

Checks the installed harness without writing files or using the network.

- Flag: `--dir <path>` or `--dir=<path>`, default the current directory.
  A missing value or any other argument exits 1 before checks run.
- It reads `.wolven-harness.json` in that folder. For `layout: "linked"`,
  `harnessHome` names the harness home relative to that config file. Entry,
  skills and rules wiring are checked under the open folder, following
  symlinks; source rules and templates are checked in the harness home.
- Findings print one per line as `<level> [<code>] <message>`. An error is
  followed by `fix: <text>`. Level and code are contract; message and fix
  text are not.
- The last line is `doctor: ok` with no errors, otherwise
  `doctor: <X> error(s), <Y> warning(s)`.
- Exit 0 with no error-level findings, 1 otherwise. Warnings do not change
  the exit code.
- It never installs a tool, changes a file or commits.

Finding codes:

| Code | Level | Meaning |
| --- | --- | --- |
| `doctor-config` | error | The config is missing or invalid; no other check runs. |
| `doctor-entry` | error | A wired runtime's instruction chain does not reach the harness section. |
| `doctor-rules` | error | A wired runtime cannot reach its standing rules, or the inline block is missing or incomplete. |
| `doctor-rules-stale` | error | A generated rule copy or the inline block differs from current source rules, or a generated copy has no source rule. |
| `doctor-skills` | error | A wired runtime cannot reach the expected installed skills from the open folder. |
| `doctor-docs` | error | The docs folder is missing, outside a git repository with a commit, or ignored. In a quiet install, the docs folder may be partly ignored by the nested `.gitignore`; the finding fires when `docs/adrs/` is ignored, including by a rule that ignores the harness home itself, and names that rule. |
| `doctor-qmd` | error | qmd is absent from PATH, or the nearest index config found upward from the open folder does not reach the harness home's indexed `.qmd` folder. |
| `doctor-code-repo` | error | A harness-owned path exists under the configured code repository; unrelated agent settings do not count. |
| `doctor-not-global` | warn | The CLI is absent from PATH; a local or cached executable gets the resolved manager's global-install hint. |
| `doctor-version-behind` | warn | The recorded package version is older than the running CLI. |
| `doctor-drift-missing` | warn | An expected template file is absent. |
| `doctor-drift-stale` | warn | A file matches a known earlier template form but differs from the current form. |
| `doctor-drift-edited` | warn | A file differs from the current form and every known earlier form. |

Rules and drift:

- One install-wide rules mode applies. If any wired runtime reads the
  inline block, all wired runtimes receive it and no native rules wiring
  is required. A block finding names every runtime that reads it.
- A generated per-rule copy is compared byte-for-byte with the registry's
  rendering of the current source rule. An orphan generated copy also
  fails. Direct links, import lists and file wiring point at source rules
  and are checked for reachability rather than copied-body drift.
- The inline block holds current rule bodies in file-name order, with YAML
  frontmatter removed and headings transformed as `harness-init` writes
  them. Whitespace runs count as one space; extra or changed body text is
  stale. Fix guidance names `harness-doctor`.
- qmd lookup walks upward from the open folder to the first
  `.qmd/index.yaml` or `.qmd/index.yml`. That folder's real path must equal
  the harness home's `.qmd`, and it must hold `index.sqlite`.
- For a quiet install, Claude Code's `CLAUDE.local.md` links to the home's
  `AGENTS.md`. Real `.claude/skills/` and `.claude/rules/` folders hold one
  link per home skill or rule, beside client files. These satisfy the
  entry, skills and rules checks. Other runtimes use the registry's
  quiet-install entry points; missing wiring names the manual step.
- In a quiet install, `doctor-code-repo` does not run without `codeRepo`.
- `.wolven-harness/wiring.json` is an ignored, machine-local wiring record,
  not a config key. It records each entry point's path and outcome:
  `linked`, `merged`, `prefixed`, `skipped` or `unwired`. An entry recorded
  as `merged`, `prefixed` or `skipped` raises a warning under its wiring
  code, naming the kept client path and outcome, instead of an error.
  A missing or dangling `linked` entry still fails. With no record, each
  runtime gets one warning that it is not connected yet. Codex is a warning
  that clears once the harness block is in the root `AGENTS.md`. A rerun
  asks again only for a missing entry point with no recorded outcome.
- File drift in a quiet install expects the bytes setup writes: the fixed
  path map on skill and rule templates, and the rendered `.qmd/index.yml`.
  Known forms hold those quiet forms too, so a stale file reports as stale
  and a hand edit still counts as edited.
- File drift compares current template bytes first, then known forms
  shipped with the package. Earlier installs need no adoption step or
  local write record. `WOLVEN.md` is not classified because initialization
  folds it into the entry file and deletes it.

### `skills`

Copies selected ship and discovery skills from the package templates without
running `setup`. It can run in any directory, without a Git repository or
an installed harness.

Each value flag accepts `--flag value` or `--flag=value`. Values and list
entries are trimmed; empty list entries are ignored and duplicates removed.

| Flag | Value |
| --- | --- |
| `--runtimes` | comma-separated `claude`, `codex`, `cursor` |
| `--scope` | `project`, `global`, or both as `project,global` or `global,project` |
| `--skills` | comma-separated ship or discovery skill names, the set names `ship` and `discovery`, or a mixture |

- `skills --help` or `skills -h` alone prints help to stdout, exits 0,
  and writes nothing. Help names the flags, values, available skills, and
  that core skills are installed by `setup`.
- An unknown argument or an omitted flag value exits 1 before prompting or
  writing. `none` is not a valid skill choice; `both` is not a scope value.
- Set names expand to their member skills. A skill selected through a set
  and individually is installed once. Core and unknown skill names fail
  with exit 1 before any write; the diagnostic names the choice and `setup`.
- Prompts appear only when stdout and stdin are terminals. Without a
  terminal, all three flags are required; a missing or invalid choice
  exits 1 before writing. Choice prompts run in runtime, scope, skill order.
- On a terminal, missing or invalid runtime and scope choices are prompted
  again. Supplied valid choices are retained. Missing skills are prompted;
  supplied core or unknown skill names fail rather than being re-prompted.
- The skill prompt offers ship and discovery sets and individual members.
  It names the core skills and directs users to the harness for code-lane,
  `adr`, and `qmd`, but does not offer core skills for selection.

Load paths:

| Runtime | Project | Global |
| --- | --- | --- |
| Claude | `.claude/skills/<skill>/` | `~/.claude/skills/<skill>/` |
| Codex and Cursor | `.agents/skills/<skill>/` | `~/.agents/skills/<skill>/` |

Project paths are relative to the current directory. Global paths are
relative to the home directory: a non-empty `HOME` takes precedence over
`os.homedir()`. Destinations are deduplicated before any prompt or write,
so selecting Codex and Cursor writes their shared directory once.

Guarantees:

- Only chosen skill folders are copied. No harness config, rules, runtime
  links, import files, `AGENTS.md`, package scripts, or dependencies are
  created or edited. The command never commits.
- A folder with the same relative file paths and file bytes as the package
  copy is left in place without a prompt or rewrite.
- Each differing destination has its own replacement question, in sorted
  path order. Every question is asked before any write. A yes replaces
  that folder with the package copy, deleting extra files; a no preserves
  it while allowing missing chosen folders to be added.
- Without a terminal, differing folders are preserved without prompting,
  and missing chosen folders are still copied. This is a successful run.
- Cancelling any choice or replacement prompt exits 1 and writes nothing,
  even when an earlier replacement question was answered yes.
- A handled filesystem error exits 1 and writes a diagnostic to stderr.
  Folders already written are not rolled back. A folder that was not
  selected for replacement is not deleted.
- Exit 0 when the run completes, including preserved existing folders.
  Exit 1 on a handled flag, choice, cancellation, or filesystem failure.
  Human-readable diagnostics and prompt wording remain outside the contract.

### `validate`

- Flag: `--verbose`. Any other argument exits 1.
- Exit 0 when there are no error-level findings. Exit 1 when there is at
  least one, when the config is invalid, or when not in a git repository.
- Warnings never change the exit code.
- Findings print one per line as `<level> [<code>] <file>:<line>: <message>`.
  `level` is `error` or `warn`. The `:<line>` part and then the file part are
  left out when there is no line or file. The level and code are contract;
  the message is not.
- The last line is `validate: ok` when there are no errors, else
  `validate: <X> error(s), <Y> warning(s)`.
- A finding marked verbose-only prints only with `--verbose` and never
  counts.
- `step0-pending` fires while `WOLVEN.md` exists and `AGENTS.md` lacks the
  `<!-- wolven-harness:start -->` marker.
- In a quiet install, run anywhere in the repository:
  - profile docs are read under `.wolven-harness/docs/`, and the repository
    root's own `docs/` is not a profile folder;
  - claims resolve against `.wolven-harness/docs/adrs/` and are read only in
    files under `.wolven-harness/`, including ignored files, so a client's
    own ADR mentions are neither claims nor findings;
  - `harness-ignored` checks only the paths the nested `.gitignore`
    re-includes. The entry points and the rest of the harness home are
    ignored by design and are not reported;
  - `ignore` entries are relative to the harness home;
  - a tracked or untracked-but-not-ignored Markdown file in a root `docs/`
    folder (`adrs`, `prds`, `specs`, `notes`, `deferrals`, `maps`) with a
    profile `type` raises a warning naming its proper home folder; no other
    client file is read.

Finding codes:

| Code | Level |
| --- | --- |
| `ignore-entry` | error |
| `profile-filename` | error |
| `profile-adr-name` | error |
| `profile-frontmatter` | error |
| `profile-type-dir` | error |
| `profile-status` | error |
| `profile-superseded-by` | error |
| `profile-flat-layout` | error |
| `profile-missing-main-doc` | error |
| `skill-frontmatter` | error |
| `rule-missing` | error |
| `harness-ignored` | error |
| `claim-missing` | error |
| `claim-duplicate` | error |
| `claim-invalid` | error |
| `claim-draft` | error |
| `claim-deprecated` | error |
| `claim-slug-mismatch` | error |
| `profile-iteration-doc` | warn |
| `profile-map-doc` | warn |
| `skill-stub-open` | warn |
| `step0-pending` | warn |
| `harness-misplaced` | warn |
| `adr-unrecognized` | warn |
| `legacy-adr` | warn |
| `adr-status-mismatch` | warn |
| `legacy-claim` | warn, verbose-only |

An `ignore-entry` error stops validation early. Only that finding and the
summary line are printed.

### `comments`

- Flag: `--base <ref>`. A missing value or any other argument exits 1.
- Without `--base`, the base is the merge-base with `origin/HEAD`, then
  `origin/main`, then `main`. If none exists it exits 1 and asks for `--base`.
- It judges comment lines added since the base, including untracked files.
  Built-in extensions are `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`.
- Exit 0 with no findings. Exit 1 with any finding, an invalid `comments`
  config, or when not in a git repository. Every finding is blocking.
- Each finding is one line: `<file>:<line>: [<kind>] <reason>`. The kind is
  contract; the reason is not.
- The last line is `comments: ok (0 findings)` with no findings. A count of
  files skipped for lack of a comment syntax appends `, N skipped: no syntax`
  inside the parentheses. With findings it is `comments: N finding(s)`.

Finding kinds: `untagged`, `over-length`, `change-narration`,
`dead-citation`, `review-vantage`, `reviewer-addressed`, `flow-narration`,
`planning-id`, `todo`.

### `.wolven-harness.json`, schema `version: 1`

A JSON object in the folder `setup` ran in: the repository root at a git
top-level, otherwise that folder.

| Key | Type | Rule |
| --- | --- | --- |
| `version` | number | Required. Must be `1`. It is the schema version, not the package version. |
| `gitHost` | string | Required. `gh` or `bit`. |
| `runtimes` | array | Required. Non-empty. Each entry a runtime id. |
| `skillSets` | array | Optional. Each entry `ship` or `discovery`. |
| `ignore` | array of strings | Optional. Each entry `<dir>/**`, with no glob characters in `<dir>`, no `..`, and `<dir>` not `docs` or `.agents` or under either. |
| `packageVersion` | string | Optional. Rewritten by `setup` on every run. |
| `packageManager` | string | Optional. `npm`, `yarn`, `pnpm` or `none`. |
| `layout` | string | Optional. `home` or `linked`; `home` makes the open folder the harness home. An absent `layout` means `home`. |
| `harnessHome` | string | Required for `linked`, forbidden otherwise. A non-empty path relative to this config file. |
| `codeRepo` | string | Optional. A path relative to this file's folder. |
| `commitConvention` | object | Optional. `{ "style": "conventional" }`, or `{ "style": "pattern", "pattern": "<regex>", "example": "<subject>" }` where `pattern` compiles as a JavaScript regular expression. |
| `comments.paths` | non-empty array of strings | Optional. Directory prefixes. When set, it replaces the default scope, `ignore` included. |
| `comments.languages` | object | Optional. Extension to `{ "line": "<non-empty string>", "block": ["<open>", "<close>"] }`. `block` is optional. |

- Unknown extension keys are preserved untouched on rewrite. Unsupported
  installation-layout combinations are rejected.
- Existing keys keep their order. New keys are appended.
- A file that is invalid JSON, not an object, or breaks a rule above makes
  the command that reads it exit 1.

### `setup`

Flags. Each value flag takes `--flag value` or `--flag=value`.

| Flag | Value |
| --- | --- |
| `--git-host` | `gh` or `bit` |
| `--runtimes` | comma-separated runtime ids; entries are trimmed and deduplicated |
| `--skills` | comma-separated `ship`, `discovery`, or `none` alone |
| `--package-manager` | `npm`, `yarn`, `pnpm` or `none` |
| `--verbose` | none |
| `--debug` | none |
| `--offline` | none |

- Any other argument is an error and exits 1.

#### Two-phase, one-command, one-ok setup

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
  and adds them to `.qmd/index.yml`. QMD indexes ADRs and harness docs. Root
  `.specs/` stays outside those collections.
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

- This record supersedes `ADR-007` directly.
- Setup has no external score installation step. Existing user-managed score
  configuration and scripts are preserved. Score tooling stays outside the
  public contract.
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
