---
name: wolven-swarm
description: Executes a confirmed TLC Lean plan in parallel with disjoint file ownership and one independent evaluation.
---

# Wolven Swarm

Use only on an explicitly authorized TLC Lean execution. Never combine
`wolven-swarm` with `tlc-spec-driven`. If the runtime cannot spawn agents,
report that limitation and execute the authorized Lean plan inline.

1. Give each worker disjoint files, its task and dependency boundaries, and
   the evidence required for completion. Queue work with dependencies until
   those dependencies finish.
2. Start all independent workers immediately in parallel, up to 10 agents.
   Ask the Human before starting more than 10.
3. Once changes are integrated, send the diff and acceptance criteria to
   1 fresh evaluator who did none of the implementation. Ask for concrete
   findings by criterion with reproducible evidence.
4. Make 1 fix pass for those findings and rerun the affected gates. Report
   remaining blockers with their evidence and stop. Local per-slice commits
   follow the approved plan and pushes require separate confirmation.
