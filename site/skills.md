---
description: All available skills, which ones setup installs, and the rules your agent follows.
---

# Skills

A skill is a set of instructions your coding agent follows when you ask for it by name.

## What to ask for next

Use `wolven-guide` to set up or diagnose your installation, or run `wolven-harness doctor` for a health check. The router uses the cost of a mistake to choose between direct work, `tlc-spec-lean`, and `tlc-spec-driven`. Use `wolven-wizard` when you need to map unknowns, or `wolven-grilling` to settle a confused request.

Plan approval authorizes local commits for completed slices. Confirm a push separately. Pull request creation and review leave merging to you.

## Full inventory

All skills are available under `.agents/skills/`, or `.wolven-harness/.agents/skills/` in a quiet install. Setup installs the thirteen core skills (`wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `pragmatic-guard`, `qmd`, `prototype`, `handoff`, `the-fool`, `the-jury`). The optional `ship` set contains `wolven-loop` and the optional `discovery` set contains `create-prd`, `journey-map`, `research`. The default selection is `ship`. Choose `--skills ship,discovery` for both optional sets, or `--skills none` for core only. Setup fetches the two TLC skills separately when online.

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
| `wolven-adr` | Record durable architecture tradeoffs in the repository’s existing ADR format. |
| `wolven-grilling` | Settle open decisions one question at a time. |
| `wolven-guide` | Set up, diagnose, update, or clean up an installation and audit architecture decisions. |
| `wolven-loop` (ask-only) | Take a request through implementation, pull request, and review until it is ready or blocked. |
| `wolven-pr` | Commit changes and open or update a pull request with separate confirmation to push. |
| `wolven-review` | Review a pull request against its cited requirements and diff. |
| `wolven-swarm` | Execute independent work in an approved Lean plan and run one evaluation and fix pass. |
| `wolven-wizard` | Map uncertain work, resolve ready tickets, and hand off the resulting decisions. |

## Rules applied each session

Five rules live under `.agents/rules/`, or `.wolven-harness/.agents/rules/` in a quiet install. Your agent follows them in every session:

- `comments` defines the style checked by `wolven-harness comments`.
- `project-skill-precedence` directs the agent to use your project's copy of a skill before any copy in your user folder.
- `qmd-first` directs the agent to search the repo’s documents before answering from memory or the web.
- `secrets` directs the agent never to read or print keys, certificates, `.env` files and credential folders, and to ask you when access is truly needed.
- `yagni-strict` directs the agent to challenge unnecessary scope and record deferred work under `docs/deferrals/`.
