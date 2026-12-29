---
name: wolven-loop
description: Runs a new ask through the Wolven Harness flow, pull request, and review until it is ready for the Human. Use only when explicitly requested.
disable-model-invocation: true
---

# Wolven Loop

Start only on an explicit loop request. Confirm the outcome and scope and
resolve project skills by the runtime's normal precedence. Treat any absent
required skill as a blocker and name it in the stop report.

1. Follow the active Wolven route for the ask. Search decisions using QMD
   when available and apply `pragmatic-guard`. Clear work goes straight to
   implementation and verification. For Complicated work use
   `tlc-spec-lean` or `tlc-spec-driven` according to the cost of error.
   Use `wolven-adr` to record durable tradeoffs. For Complex work use
   `wolven-wizard` to settle the unknowns before building. Stabilize
   Chaotic work before routing it again. Honor the chosen lane's approvals,
   evals, and checks.
2. Once the work is verified and the Human has separately authorized the
   push, use `wolven-pr` to commit the in-scope work and open or update the
   pull request.
3. Use `wolven-review` against the actual PR head. Share the outcome with
   the Human. With authorization, fix grounded blockers within the approved
   scope, run relevant checks, update the same PR through `wolven-pr`, and
   review its new head through `wolven-review`. Re-read head, checks, and
   unresolved threads before every readiness claim. Post or resolve review
   threads only with the Human's authority and evidence from that head.
4. Report the PR URL, reviewed head, evidence from checks and review, and
   any remaining nits once the latest head has passing applicable checks and
   no blocking findings or unresolved blockers. Follow the
   `wolven-pr` pre-merge closure reference for initiative PRs before
   claiming readiness. The Human owns the merge. Never merge or enable
   auto-merge.

When a missing approval, unresolved decision, failing check, unavailable
dependency, or a review round without progress prevents continuation,
stop with **TRIED / NEED**. Report the actions and results already observed,
the current head if there is a PR, and the one Human decision or missing
prerequisite needed to continue.
