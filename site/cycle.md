---
description: Specify, plan, and implement a small change with your coding agent.
---

# Development workflow

After [Installation](./install), try a small change: add a retry limit to outbound calls.

The always-loaded router `setup` wires classifies the task before work begins. A small, unambiguous change is **Clear** — just do it. A change with real tradeoffs routes to a spec skill instead.

## Specify and plan

Ask for `tlc-spec-lean` to freeze what must be true and leave how it is built open. For example:

> “I need to limit outbound calls to three retries and add a test that proves we stop at the cap.”

The agent reads the documentation, then writes one human-reviewed plan: the EARS criteria that must hold, the path, the entities, the interface, the one-way doors, what must never happen, and the third-party behavior it relies on. A fresh sub-agent breaks the plan before you approve it.

When the error cost is high, ask for `tlc-spec-driven` instead: it writes testable requirements in EARS notation, sizes the depth, and turns the work into vertical slices, each with a gate and a commit, and a test named after each requirement ID.

## Build

Approve the plan, then the agent builds one vertical slice at a time, running the checks each slice needs. Approving the plan authorizes local commits per slice; `git push` still needs a separate confirmation. You review the diff and results as you go.

## Commits and pull requests

Commits happen per slice after you approve the plan. Opening a pull request (`wolven-pr`), reviewing it (`wolven-review`), and resolving failing PR checks each require a separate request. None merges the PR. The optional `wolven-loop` runs the whole path — plan, pull request, review — when you ask, and it never merges.
