---
description: All available skills, which ones setup installs, and the rules your agent follows.
---

# Skills

A skill is a set of instructions your coding agent follows when you ask for it by name.

## What to ask for next

`setup` wires an always-loaded Cynefin router that points every task at the
right path before work begins: `qmd` → `pragmatic-guard` → the domain
(Clear, Complicated, Complex, Chaotic, Confused). Ask for `wolven-guide`
to review wiring and choose follow-up work, or ask for a skill by name.

## Full inventory

All skills are available under `.agents/skills/`, or
`.wolven-harness/.agents/skills/` in a quiet install. `setup` always installs
the base skills (`wolven-guide`, `wolven-grilling`, `wolven-pr`,
`wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `qmd`,
`pragmatic-guard`, `prototype`, `the-fool`, `the-jury`, `handoff`). The
`ship` set (`wolven-loop`) and the `discovery` set (`create-prd`,
`journey-map`, `research`) are optional. `setup` also fetches
`tlc-spec-lean` and `tlc-spec-driven` from upstream when online. A fresh
interactive setup preselects `ship`; a fresh non-interactive setup defaults to
`ship`. Select `--skills discovery` or `--skills ship,discovery` to add sets,
or `--skills none` for base skills only. Re-runs never remove installed files
or sets. Skills marked **ask-only** run only when you ask for them. PR
creation, review, and CI work never merge the PR.

`wolven-grilling` (base) interviews toward a settled plan. `the-fool`
challenges without forcing a decision. `the-jury` spawns five isolated juror
agents, then deliberates with shared first-round opinions, and returns a
dissent-preserving advisory verdict with confidence and a concrete test. Keep
the three distinct.

| Skill | Description |
| --- | --- |
| `create-prd` | Clarify the problem, draft a lean PRD, and mark it stable only on approval. |
| `handoff` (ask-only) | Save a handoff document to the OS temp directory for a fresh session. Ask-only; never automatic. |
| `journey-map` | Draw a flow, a set of options, or a user journey as one interactive HTML page you can walk through, answer, and send feedback from. |
| `pragmatic-guard` | Challenge unnecessary scope and record deferred work with a trigger for revisiting it under `docs/deferrals/`. |
| `prototype` | Build a throwaway prototype that answers one question, then discard or promote it deliberately. |
| `qmd` | Search local markdown notes, docs, and wikis with QMD, the local search tool the agent uses; retrieve documents or set up access. |
| `research` | Investigate against primary sources, cite every claim, and land the answer as an in-repo note. |
| `the-fool` | Challenge an idea or plan with structured critique; does not force a decision. |
| `the-jury` | Decide between options with five juror agents, deliberation, and a dissent-preserving advisory verdict. |
| `tlc-spec-driven` | Feature planning and implementation with four adaptive phases and deterministic gate scripts. |
| `tlc-spec-lean` | Freeze what must be true, then build slice by slice and review with a fresh reader. |
| `wolven-adr` | Record durable architecture choices in the repo's ADR format. |
| `wolven-grilling` | Interview one question at a time until every open branch of a plan, decision, or idea is settled. |
| `wolven-guide` | Inspect setup, explain doctor findings, and guide cleanup. |
| `wolven-loop` (ask-only) | Run the optional workflow through PR and review when the Human asks; never merges. |
| `wolven-pr` (ask-only) | Create commits and open or update pull requests when asked; never merges. |
| `wolven-review` (ask-only) | Review a pull request against its requirements without merging. |
| `wolven-swarm` | Implement approved work in parallel with disjoint file ownership and one independent evaluator. |
| `wolven-wizard` | Work through complex decisions and build tickets. |

## Rules applied each session

Six rules live under `.agents/rules/`, or `.wolven-harness/.agents/rules/` in a
quiet install. Your agent follows them in every session:

- `wolven-router` classifies every task before work begins, with QMD-first and a durable-ADR boundary.
- `comments` defines the style checked by `wolven-harness comments`.
- `project-skill-precedence` directs the agent to use your project's copy of a skill before any copy in your user folder.
- `qmd-first` directs the agent to search the repo's documents before answering from memory or the web.
- `secrets` directs the agent never to read or print keys, certificates, `.env` files and credential folders, and to ask you when access is truly needed.
- `yagni-strict` directs the agent to challenge unnecessary scope and record deferred work under `docs/deferrals/`.
