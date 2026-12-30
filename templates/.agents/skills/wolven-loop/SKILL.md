---
name: wolven-loop
description: Runs an explicitly requested change through the 0.6 router, PR publication, and review until the pull request is ready.
disable-model-invocation: true
---

# Wolven Loop

Start only on explicit request. Identify the requested change, repository, branch and existing PR.

1. Follow the always-loaded 0.6 router. Perform Clear work directly, use Lean or Driven for Complicated work, and settle uncertain work with the routed skill before building. Obtain any plan approval required by that workflow. Preserve scope and record proof per slice.
2. Invoke `wolven-pr` to commit and open or amend the PR. Obtain separate Human confirmation for `git push`, even when the plan was approved.
3. Invoke `wolven-review` on the current head. Clear in-scope conflicts, blocking findings and required check failures, reroute newly discovered obligations, and verify the resulting revision. Return through `wolven-pr` for any confirmed push or PR update. Inspect the new current head before claiming readiness.
4. Stop when the current PR is ready with verified checks and no unresolved blockers. If progress requires missing authority, a Human decision, or an external dependency you cannot resolve, stop with **TRIED / NEED** and name the evidence and exact action required.

Report the PR URL, verified head, checks and any remaining blockers. Never merge or enable auto-merge.
