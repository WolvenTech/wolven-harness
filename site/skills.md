---
description: All available skills, which ones setup installs, and the rules your agent follows.
---

# Skills

A skill is a set of instructions your coding agent follows when you ask for it by name.

## What to ask for next

After `harness-init`, the usual path is:

1. `code-spec` — agree on the change and how to verify it.
2. `code-plan` — approve the implementation steps.
3. `code-execute` — make the change and run the checks.
4. `code-commit` — commit the result when you are ready.

Commits stay manual by default. `code-execute` can commit when you explicitly enable automatic commits; see [the config and requirements](./cycle#commits-and-pull-requests).

For a one-file change, you can ask for `code-execute` directly and skip the spec and plan. Validation still applies.

## Full inventory

All skills are available under `.agents/skills/`, or `.wolven-harness/.agents/skills/` in a quiet install. `setup` always installs the thirteen core skills (`harness-init`, `adr`, `grilling`, `pragmatic-guard`, `qmd`, `research`, `code-spec`, `code-plan`, `code-execute`, `harness-doctor`, `harness-remove`, `docs-for-agents`, `docs-for-humans`). The `ship` set (`code-commit`, `code-pr`, `code-review`, `code-ci`, `orchestrate`, `code-loop`) and the `discovery` set (`create-prd`, `prototype`, `journey-map`, `wayfinder`, `handoff`, `the-fool`, `the-jury`) are optional. A fresh interactive setup preselects `ship`; a fresh non-interactive setup defaults to `ship`. Select `--skills discovery` or `--skills ship,discovery` to add sets, or `--skills none` for core skills only. Re-runs never remove installed files or sets. Skills marked **ask-only** run only when you ask for them. PR creation, review, and CI work never merge the PR.

`grilling` (core) interviews toward a settled plan. `the-fool` challenges without forcing a decision. `the-jury` spawns five isolated juror agents, then deliberates with shared first-round opinions, and returns a dissent-preserving advisory verdict with confidence and a concrete test. Keep the three distinct.

| Skill | Description |
| --- | --- |
| `adr` | Create, promote, and supersede decision records (ADRs) under `docs/adrs/`; update references when one replaces another. |
| `code-ci` (ask-only) | Drive a PR to merge-ready: conflicts, then comments, then failing checks. Explicit ask; never merge. |
| `code-commit` | Create a Conventional Commit when asked, or when `code-execute` meets the automatic commit requirements above. |
| `code-execute` | Implement an approved plan and run checks. Commit behavior follows the config described above. |
| `code-loop` (ask-only) | Start from a new ask, approve the PRD and run size, then build and review the PR through a merge-ready report. |
| `code-plan` | Turn an approved spec into ordered tasks, with dependencies, check points, and an explicit choice to work inline or use a subagent. |
| `code-pr` (ask-only) | Push the branch and open or amend a PR from the body template. Ask-only; never merges. |
| `code-review` (ask-only) | Review an open PR against the refs it cites; post blocking or nit findings. Never merges. |
| `code-spec` | Write a spec from a product requirements document (PRD) or confirmed request, pairing each requirement with a way to verify it. |
| `create-prd` | Clarify the problem, draft a lean PRD, and mark it stable only on approval. |
| `docs-for-agents` | Write and revise docs an agent loads, and mixed docs such as specs and plans, with a plain summary on long sections. |
| `docs-for-humans` | Write and revise README files, PR descriptions and their diagrams, then scrub them for writing tells. |
| `grilling` | Interview one question at a time until every open branch of a plan, decision, or idea is settled. |
| `handoff` (ask-only) | Save a handoff document to the OS temp directory for a fresh session. Ask-only; never automatic. |
| `harness-init` | Connect the harness to your repo and your coding agents, move old decision records, suggest skills, and write a session note. |
| `harness-doctor` | Check an install and guide one approved repair at a time. |
| `harness-remove` (ask-only) | Guide thorough removal of remaining harness edits and configuration while preserving docs/. |
| `journey-map` | Draw a flow, a set of options, or a user journey as one interactive HTML page you can walk through, answer, and send feedback from. |
| `orchestrate` (ask-only) | Enter a session mode that delegates hands-on work to subagents and checks their evidence. |
| `pragmatic-guard` | Challenge unnecessary scope and record deferred work with a trigger for revisiting it under `docs/deferrals/`. |
| `prototype` | Build a throwaway prototype that answers one question, then discard or promote it deliberately. |
| `qmd` | Search local markdown notes, docs, and wikis with QMD, the local search tool the agent uses; retrieve documents or set up access. |
| `research` | Investigate against primary sources, cite every claim, and land the answer as an in-repo note. |
| `the-fool` | Challenge an idea or plan with structured critique and synthesis after the user responds; does not force a decision. |
| `the-jury` | Spawn five distinct juror agents for a parallel isolated first round, deliberate with shared opinions, preserve dissent, and deliver an advisory verdict with confidence and one concrete test. |
| `wayfinder` | Chart a decision too big for one session as a map of tickets under `docs/maps/`, work one ticket per session, and hand the settled decisions to a PRD or spec. |

## Rules applied each session

Five rules live under `.agents/rules/`, or `.wolven-harness/.agents/rules/` in a quiet install. Your agent follows them in every session:

- `comments` defines the style checked by `wolven-harness comments`.
- `project-skill-precedence` directs the agent to use your project's copy of a skill before any copy in your user folder.
- `qmd-first` directs the agent to search the repo’s documents before answering from memory or the web.
- `secrets` directs the agent never to read or print keys, certificates, `.env` files and credential folders, and to ask you when access is truly needed.
- `yagni-strict` directs the agent to challenge unnecessary scope and record deferred work under `docs/deferrals/`.
