---
description: What setup installs, where harness files live, and what validate checks.
---

# Files and validation

`wolven-harness setup` installs the harness in your repository. It creates missing paths only and writes one marked block into your root `AGENTS.md`; every line outside the block is preserved.

## Two layouts

At a repository root, setup installs the quiet layout by default. It asks no layout question.

| Layout | Description |
| --- | --- |
| Quiet install | The harness lives in `.wolven-harness/`, and git sees only what you pick. |
| Full install | The harness sits at the repo root, and git tracks all of it. Only for repos you own. Reached only by the route below. |

A quiet install writes the harness into `.wolven-harness/`, plus `.wolven-harness.json`, a marked block in your root `AGENTS.md`, a `wolven-guide` entry link in each coding agent's skills folder, and the three-layer wiring for the primary runtimes (see [Agent runtimes](./runtimes)). `git status` shows these as untracked until you commit them. Ask your agent to run the `wolven-guide` skill to connect the rest; it shows each diff before writing and lets you pick what git tracks. The table below describes the main paths; in a quiet install the harness-owned files sit inside `.wolven-harness/`.

### Full install guide

Want git to track the whole harness? Follow the [uninstall steps](./install#uninstall-a-quiet-install), but keep `.wolven-harness.json`. In that file, set `layout` to `home` and remove `harnessHome`, then run `wolven-harness setup`.

Each worktree gets its copies of the local-only harness files when it is created. A rule you change later reaches only new worktrees, so copy the change into the others by hand.

The table shows the main paths and how `wolven-harness validate` treats them.

| Path | What it contains | Validation behavior |
| --- | --- | --- |
| `AGENTS.md` | Your repository's agent entry point. Setup writes one marked block between `<!-- wolven-harness:start -->` and `<!-- wolven-harness:end -->`; all text outside it is preserved. | The harness section marker must be present when a wired runtime relies on the block. |
| `.agents/skills/` | Thirteen base skills, the fetched `tlc-spec-lean` and `tlc-spec-driven`, plus optional `ship` and `discovery` skills. | Every skill folder needs a `SKILL.md` with non-empty `name` and `description` frontmatter. An unfinished marked stub is a warning. |
| `.agents/rules/` | The rules your agent follows in every session: `wolven-router`, `comments`, `project-skill-precedence`, `qmd-first`, `secrets` and `yagni-strict`. | Rules cited from `AGENTS.md` or wired by setup must exist. |
| `.agents/hooks/` | The shared `SessionStart` reminder and the security-only `secret-path-guard` hook. Setup wires them for the four primary runtimes. | The path must not be hidden by a repository ignore rule. |
| `docs/adrs/` | Decision records (ADRs) in one flat folder, named `adr-NNN-<slug>.md`. | Frontmatter, filename, status, and supersession rules apply. ADR references must resolve to a unique stable decision. |
| `docs/prds/<slug>/` | A PRD named `<slug>-prd.md`. | Required main document, frontmatter, slug, and type are checked. |
| `docs/specs/<slug>/` | A spec named `<slug>-spec.md`, optionally with `<slug>-plan.md` and `<slug>-iteration-<N>-{spec,plan}.md`. | Required main document, frontmatter, slug, and type are checked; iteration docs only warn. |
| `docs/notes/<slug>/` | A note named `<slug>-note.md`. | Required main document, frontmatter, slug, and type are checked. |
| `docs/deferrals/<slug>/` | A deferral named `<slug>-deferral.md`. | Required main document, frontmatter, slug, and type are checked. |
| `docs/maps/<slug>/` | With the `discovery` set: a `wolven-wizard` map named `<slug>-map.md`, plus one file per ticket. | Required main document, frontmatter, slug, and type are checked; map findings only warn. |
| `docs/WRITING-PROFILE.md` | The writing and naming rules used for profile documents. | Informational; the validator reads its own profile rules. |
| `.qmd/index.yml` | QMD collection configuration for local document search. | Its contents are not checked, but `.qmd/` must not be hidden by a repository ignore rule. Setup does not install QMD itself. |
| `.harness-score.json` | The starter set of harness-score checks this repository can adjust. | Not checked by `validate`; consumed by `harness-score`. |
| `.wolven-harness.json` | Setup choices, package version, optional ignore rules, and preserved extra config such as comment settings. | Ignore entries are validated. `docs/` and `.agents/` cannot be excluded from the scan. |
| `.claude/skills` and `CLAUDE.local.md` | Created only when Claude Code is selected. The first holds the `wolven-guide` entry link; the second imports `AGENTS.md`. | The skills link is a required harness path. Existing paths are preserved. |

## Document profile

The document profile is the set of naming and metadata rules `validate` checks. ADRs live directly in `docs/adrs/` and use a three-digit number and kebab-case slug. Other document types live in one slug folder per document, with a main file named `<slug>-<type>.md`. Spec folders may also hold `<slug>-plan.md` and numbered `<slug>-iteration-<N>-spec.md` / `<slug>-iteration-<N>-plan.md` files for review-fix rounds. Findings on iteration docs and on anything under `docs/maps/` are reported as warnings. Required frontmatter fields are `type`, `title`, `description`, and `status`; status is `draft`, `stable`, or `deprecated`.

Deprecated ADRs need a `superseded_by` field pointing to an existing ADR filename without `.md`. Active document folders need their main document. The validator skips everything under `docs/<type>/archived/`, for example `docs/specs/archived/<slug>/`. See [Commands](./commands) for finding codes and scan behavior.

## Ignore rules

The optional top-level `ignore` array in `.wolven-harness.json` excludes paths from validation scans. Each entry must be a directory prefix in the form `<dir>/**`; glob patterns, absolute paths, `..`, `docs/`, and `.agents/` are rejected. Required harness paths must remain visible to Git.

The `comments` command uses the same ignore paths by default. A `comments.paths` setting replaces that default comments scope. See the [configuration reference](./commands#configuration).

The wolven-harness repository's own `docs/` folder differs from an install like yours: it stores that project's decisions, specs, PRDs, notes, and deferrals.
