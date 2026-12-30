---
name: wolven-review
description: Reviews a pull request against linked requirements and the current head, with grounded findings, CI and unresolved-thread evidence.
---

# Wolven Review

Use for a requested PR review or a review round of `wolven-loop`. Respect the Human's authority for commenting, recommending changes, resolving threads, and fixing code. A chat review needs no host write.

Consult `pragmatic-guard` when the diff introduces additions or complexity beyond the cited requirements.

1. Read the PR body, latest head, complete diff, and every applicable cited requirement. Record the head SHA, CI status and unaddressed threads. Use the [host operations](../wolven-pr/references/host-operations.md).
2. Apply the [review criteria](references/review-criteria.md). Trace each finding to the changed line and the violated requirement or observable behavior. Check whether a finding is already covered in an open thread. Run the applicable repository gates for the reviewed head and report any axis you could not check, including ADR claims when `harness:validate` or `wolven-harness validate` could not run.
3. Label findings **Blocking** or **Nit** and explain the effect and actionable fix. Post only when authorized and only to the correct PR. Report the PR URL, head, blocking findings, non-blockers, check status and any unverified axes.
4. If asked to get the PR ready, fix in-scope conflicts, then blocking findings, then failing checks. Check whether a red check also fails on the base and report inherited failures. Confirm authorization before replying to or resolving threads, and resolve only after evidence addresses the finding. Apply the router again when a finding changes obligations. Run targeted checks and the applicable full gates. Push only with separate Human confirmation, then read the current head, required checks and threads again.
5. Report readiness only when the current head satisfies the requested review, thread, conflict and check requirements. Otherwise report the specific blocker. Never merge or enable auto-merge.
