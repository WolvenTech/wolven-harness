---
name: wolven-loop
description: Runs an explicit ask through the Harness 0.6 flow, PR publication, and review until closure or a blocker.
disable-model-invocation: true
---

# Wolven Loop

Start only on an explicit request to run the loop. Follow the Cynefin router
and use the selected 0.6 workflow from approval through validation.

1. Confirm the scope and follow the selected TLC approval gate when a plan
   is needed. Apply `wolven-swarm` only to authorized Lean work.
2. Execute the approved work and collect fresh evidence against acceptance.
3. Run `wolven-pr` after obtaining separate authorization to push and publish
   the current branch. Keep the PR scope aligned to the validated diff.
4. Run `wolven-review` against the current head and cited acceptance evidence.
   Address in-scope findings through the selected workflow, publish approved
   updates, and confirm fresh checks and unresolved threads before reporting
   closure.

Stop on a concrete blocker with `TRIED / NEED`: state the exact action taken,
the result, and the dependency or decision needed next. Never merge or enable
auto-merge. Report the PR and current-head evidence at handoff.
