---
name: wolven-swarm
description: Executes an authorized Lean plan with parallel builders on disjoint files, one fresh evaluator, and one fix pass.
---

# Wolven Swarm

Use on an approved Lean plan with independent work. Never combine with `tlc-spec-driven`. Confirm the runtime exposes subagent tools. If work overlaps, run dependent work in order without concurrent writes.

1. Brief each builder with its exact owned paths, dependencies, acceptance criteria and verification commands. Split shared files into a separate sequential step. Start eligible builders immediately up to 10 parallel agents. Ask the Human before exceeding 10. A builder must report edits, commands, outcomes and blockers.
2. Integrate completed slices and run the plan's gates against the combined diff. Keep unrelated changes out. Give one fresh evaluator the accepted plan, integrated diff and verification evidence. The evaluator checks acceptance criteria, integration, regressions and missing evidence without editing the diff.
3. Run one fix pass for grounded evaluator findings, keeping writes disjoint, then rerun the affected gates. Report each fix, verification and any remaining blocker. Stop after this pass, even when further changes are needed. Approval permits local per-slice commits, with separate Human confirmation required to push.
