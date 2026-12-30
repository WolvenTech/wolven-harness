---
description: Specify, build, and review a small change with your coding agent.
---

# Development workflow

After [Installation](./install), try a small change: add a retry limit to outbound calls.

## Specify and build

Use `tlc-spec-lean` for a low-error-cost change, or `tlc-spec-driven` for one where a mistake is expensive. For example:

> “I need to limit outbound calls to three retries and add a test that proves we stop at the cap.”

The agent freezes what must be true, builds the change in vertical slices, and runs the checks after each slice. You approve the plan before it builds. For a one-file change, skip the spec and ask for `wolven-pr` directly.

## Commits and pull requests

Approving a plan authorizes local per-slice commits, but `git push` always needs a separate confirmation from you. When the change is ready, ask for `wolven-pr` to commit in-scope work, push the branch with your confirmation, and open or amend a pull request. Ask for `wolven-review` to review an open PR against the refs it cites. None of these merges the PR, and resolving CI failures is a separate manual step.

For an end-to-end run from a new ask through a reviewed PR, ask for `wolven-loop`; it stops at `TRIED / NEED` and never merges.

For a larger effort, `wolven-swarm` runs a Lean plan with parallel builders on disjoint files, one fresh evaluator, and one fix pass.
