---
description: All available skills, which ones setup installs, and the rules your agent follows.
---

# Skills

A skill is a set of instructions your coding agent follows when you ask for it by name.

## What to ask for next

After `wolven-guide`, the usual path for a code change is `tlc-spec-lean` (or `tlc-spec-driven` for high error cost), then `wolven-pr`, then `wolven-review`. Commits and pushes stay manual: approving a plan authorizes local per-slice commits, while `git push` still needs a separate confirmation. For a one-file change, ask for `wolven-pr` directly and skip the spec.

## Full inventory

All skills are available under `.agents/skills/`, or `.wolven-harness/.agents/skills/` in a quiet install. `setup` always installs the thirteen core skills (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `qmd`, `pragmatic-guard`, `prototype`, `the-fool`, `the-jury`, `handoff`). The `ship` set (`wolven-loop`) and the `discovery` set (`create-prd`, `journey-map`, `research`) are optional. A fresh interactive setup preselects `ship`; a fresh non-interactive setup defaults to `ship`. Select `--skills discovery` or `--skills ship,discovery` to add sets, or `--skills none` for core skills only. Re-runs never remove installed files or sets. `setup` also fetches `tlc-spec-lean` and `tlc-spec-driven` from the Tech Leads Club upstream during Phase 2; when offline it falls back cleanly and you can retry later. Skills marked **ask-only** run only when you ask for them. PR creation, review, and CI work never merge the PR.

`wolven-grilling` (core) interviews toward a settled plan. `the-fool` challenges without forcing a decision. `the-jury` spawns five isolated juror agents, then deliberates with shared first-round opinions, and returns a dissent-preserving advisory verdict with confidence and a concrete test. Keep the three distinct.

| Skill | Description |
| --- | --- |
| `create-prd` | Clarify the problem, draft a lean PRD, and mark it stable only on approval. |
| `handoff` (ask-only) | Save a handoff document to the OS temp directory for a fresh session. Ask-only; never automatic. |
| `journey-map` | Draw a flow, a set of options, or a user journey as one interactive HTML page you can walk through, answer, and send feedback from. |
| `pragmatic-guard` | Challenge unnecessary scope and record deferred work with a trigger for revisiting it under `docs/deferrals/`. |
| `prototype` | Build a throwaway prototype that answers one question, then discard or promote it deliberately. |
| `qmd` | Search local markdown notes, docs, and wikis with QMD, the local search tool the agent uses; retrieve documents or set up access. |
| `research` | Investigate against primary sources, cite every claim, and land the answer as an in-repo note. |
| `the-fool` | Challenge an idea or plan with structured critique and synthesis after the user responds; does not force a decision. |
| `the-jury` | Spawn five distinct juror agents for a parallel isolated first round, deliberate with shared opinions, preserve dissent, and deliver an advisory verdict with confidence and one concrete test. |
| `wolven-adr` | Create, promote, and supersede architecture decision records in the repo's existing ADR directory, matching the local folder and numbering format. |
| `wolven-grilling` | Interview one question at a time until every open branch of a plan, decision, or idea is settled. |
| `wolven-guide` | Guide setup, upgrades, diagnostics, removal, optional skill selection, and ADR audits; one approved step at a time. |
| `wolven-loop` (ask-only) | Run a new ask through the harness flow, pull request, and review until it is ready for the Human. Ask-only; never merges. |
| `wolven-pr` (ask-only) | Commit in-scope work, push the branch with separate confirmation, and open or amend a PR from the body template. Ask-only; never merges. |
| `wolven-review` (ask-only) | Review an open PR against the refs it cites; post blocking or nit findings. Never merges. |
| `wolven-swarm` | Execute a Lean plan with evals, parallel builders on disjoint files, one fresh evaluator, and one fix pass. |
| `wolven-wizard` | Chart a decision too big for one session as a map of tickets under `docs/maps/`, work ready tickets through the right skills, and hand the settled decisions to a PRD or spec. |

## Rules applied each session

Six rules live under `.agents/rules/`, or `.wolven-harness/.agents/rules/` in a quiet install. Your agent follows them in every session:

- `comments` defines the style checked by `wolven-harness comments`.
- `project-skill-precedence` directs the agent to use your project's copy of a skill before any copy in your user folder.
- `qmd-first` directs the agent to search the repo’s documents before answering from memory or the web.
- `router` is the always-loaded Cynefin router that classifies each task and routes it to the right skill.
- `secrets` directs the agent never to read or print keys, certificates, `.env` files and credential folders, and to ask you when access is truly needed.
- `yagni-strict` directs the agent to challenge unnecessary scope and record deferred work under `docs/deferrals/`.
