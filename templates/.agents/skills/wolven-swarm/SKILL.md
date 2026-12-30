---
name: wolven-swarm
description: Executes a Lean plan with evals, parallel builders, one fresh evaluator, and one fix pass. Use when the Human selects Swarm for Lean work.
---

# Wolven Swarm

Use Swarm with a Lean plan, including one from `tlc-spec-lean`. Never
combine it with `tlc-spec-driven`. Confirm the outcome, break the plan into
work with disjoint file ownership, and record observable evals before
starting builders. Give each unit its scope, owned files, acceptance checks,
and dependencies. Sequence work that would touch the same files.

1. **Build.** Start the ready builders immediately when the plan needs at
   most 10 builder agents. Ask the Human before starting a plan that needs
   more than 10. Each builder edits only its assigned files, runs its
   checks, and returns evidence and blockers. The coordinator integrates
   the results and owns shared checks. If the runtime cannot spawn agents,
   report the limitation and continue the selected Lean workflow without
   claiming a Swarm run.
2. **Evaluate.** After all builders finish, give one fresh evaluator the
   original ask, plan, evals, and aggregate diff. The evaluator owns no
   files and checks each eval against the integrated work, returning
   concrete failures with evidence.
3. **Fix.** Make one fix pass over the evaluator's findings, retaining
   disjoint ownership for parallel fixes. Rerun the failed evals and
   integration checks. Close with evidence for each eval and any remaining
   failures. Remaining failures go back to the Human. There is no second
   evaluator round or fix pass.

Follow the project's authorization for commits. Obtain separate
confirmation before pushing.
