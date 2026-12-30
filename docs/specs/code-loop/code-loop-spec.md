---
type: spec
title: Code loop
description: Freezes the explicit code-loop workflow, its approval and review boundaries, and its installation contract.
status: stable
---

# Code loop spec

The approved [Code loop PRD](../../prds/code-loop/code-loop-prd.md) governs this run. This run began against the [Orchestrate mode PRD](../../prds/archived/orchestrate/orchestrate-prd.md) at the Human’s direction. The integrated [Orchestrate mode spec](../archived/orchestrate/orchestrate-spec.md) and its installed skill now supply the dispatch contract. This spec and the plan are locked under the handoff's single-approval instruction.

## Repository grounding

| Terms and surface | Current source |
|---|---|
| Run size and approval | Code loop PRD and `create-prd` approval summary |
| Typed Unresolved, build stop, commit cadence | `code-spec`, `code-plan`, `code-execute` and `code-commit` |
| Orchestrator, model ladder, brief and plan executor | Orchestrate mode spec and the `code-execute` builder brief |
| Blocking, Nit, host operations and merge-ready | `code-review` criteria, `code-ci` and `code-pr` references |
| Ship set, standalone selection and quiet layout | `src/setup/skill-sets.ts`, the [quiet install contract](../../adrs/adr-008-harness-06-public-contract.md) |

## Surface walk

The shipped skill, its in-repo copy, the ship membership list, the repo and public skill inventories, generated known forms and contract and installation tests carry the change. The tracked Claude skill directory points at the in-repo copy. The shared host reference records the payloads for this loop. Individual lane skills, config and CLI behavior outside skill selection keep their contracts.

## Requirements and proofs

| Acceptance | Obligation | Named proof and evidence |
|---|---|---|
| AC-1.1 | Start at `create-prd` from an explicit ask. The loop owns the ordered handoffs. | `entry` — skill contract inspection |
| AC-1.2 | Disable implicit calls on Claude and Codex and decline unsolicited starts and offers. | `ask-only` — ask-only suite |
| AC-1.3 | Route a supplied existing PRD, spec or plan to the manual lane without starting a run. | `new-ask` — skill contract inspection |
| AC-2.1 | Include size and rationale in the one PRD approval and require both explicitly. | `approval` — skill contract inspection |
| AC-2.2 | Build small changes from listed PRD steps, write neither planning artifact and map completed steps to acceptance in the PR. | `small-run` — skill contract inspection |
| AC-2.3 | Lock both large-run artifacts and record the recommended disposition of every typed row, including Human-owned rows. | `large-run` — skill contract inspection |
| AC-2.4 | Stop before work exceeds the approved small scope. | `size-stop` — skill contract inspection |
| AC-3.1 | Use orchestrate mode and its ladder for spawned builders, honor locked unit modes and accept only evidence. | `orchestrated-build` — skill contract inspection against the companion PRD |
| AC-3.2 | With no spawn tool, announce inline execution and record it on the PR. | `inline-build` — skill contract inspection |
| AC-3.3 | Branch from the default after approval and build on the existing non-default branch. | `branch` — skill contract inspection |
| AC-3.4 | Honor the repo cadence and commit per passing unit or step when no opt exists. | `cadence` — skill contract inspection |
| AC-3.5 | Stop on a build stop with TRIED / NEED before PR mutation or push. | `build-stop` — skill contract inspection |
| AC-4.1 | Run a fresh reviewer against the exact PR head and prefer a different vendor, then a different tier, then the builder model. | `reviewer` — skill contract inspection and a fresh review of this PR |
| AC-4.2 | Post grounded findings as anchored review threads and have each answered and resolved through the host procedures. | `threads` — skill contract inspection and host-contract tests against both host routes |
| AC-4.3 | Post one summary per round with counts, reviewer model and check status. | `round-report` — skill contract inspection and the round record on this PR |
| AC-4.4 | Require a round with zero Blocking findings and green checks, run closure last and recheck before a merge-ready claim. | `closure` — skill contract inspection and the final check read on this PR |
| AC-4.5 | Cap the run at three rounds and report any remaining block with TRIED / NEED. | `round-cap` — skill contract inspection |
| AC-5.1 | Ship the skill for the selected runtimes with the ship set. Install it beside `orchestrate`. | `ship-setup` — setup skill-set tests exercise installation of both skills |
| AC-5.2 | Omit the skill from none and discovery setup and support standalone installation. | `selection` — setup and skills command tests |

## Nine-dimension landings

| Dimension | Landing |
|---|---|
| Validation | The build gates precede any push. The round proof uses the current head and closure requires a fresh read. |
| Failure modes | Size growth, execute stops, unresolved review and missing prerequisites have explicit exits. |
| Idempotency and retry | Amend the existing PR, detect a round summary by its run ID and round number and re-read threads before repeating host writes. |
| Authorization | The explicit loop invocation authorizes the listed lane operations for this run. Explicit PRD and size approval gate the build. Merge is outside the run. |
| Concurrency and ordering | Reuse disjoint-path dispatch from orchestrate mode and the plan frontier. Review, triage, checks and closure follow in sequence. |
| Data lifecycle | Planning artifacts follow existing closure. Small runs keep their step evidence on the PR. A review receives only the PR review brief and fresh evidence. |
| External-dependency failure | Use existing host fallbacks and probe reviewer candidates in order. Stop with the review pending if a fresh reviewer cannot run. Unavailable host evidence blocks the merge-ready verdict. |
| State transitions | Ask, PRD approval, build, open or amend, review rounds, closure and terminal report. |
| Observability | Commands and diffs prove build steps. Review threads, round summaries and current-head checks prove the PR state. |

## Decisions

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|---|---|---|---|---|
| U-size | Translate the sizing rubric into two choices. | code-spec | Approval | Use small for one clear change in at most three files and up to three obvious build steps, with no new architecture or cross-component dependency. Use large otherwise. Assess before approval and recheck during work. |
| U-authorization | Start ask-only pieces without changing standalone invocation. | code-spec | Host work | Read each installed skill and apply its procedure inline under the explicit loop ask. The loop controls stage transitions and closure. Keep the standalone flags and gates. |
| U-cadence | Publish with automatic build commits disabled. | code-spec | PR publication | Preserve uncommitted build work until all gates pass. The initial ask supplies authority for the publication commit required by the existing code-pr procedure. |
| U-reviewer | Find and invoke a fresh alternate model. | code-spec | Review | Prefer a callable alternate-vendor agent, including `claude` or `codex` on PATH. Verify capability and model identity from the runtime. Fall back by the PRD order. Context is the pinned PR, cited refs and review brief only. |
| U-companion | Use the companion contract while its implementation is in flight. | Human | Combined installation proof | Planning proceeded against the companion PRD as directed. With the implementation integrated from PR #120, use its orchestrate skill and ladder reference directly. |
| U-intake | Get `create-prd` from a ship-only install. | code-spec | Intake | Resolve available skill copies first. Use the existing standalone install for a missing `create-prd` and the chosen runtime, and read the installed procedure. Keep discovery membership. A missing full lane after a standalone loop install is a prerequisite error. |

There are no undecided rows.

## Acceptance

- [x] AC-1.1, AC-1.2 and AC-1.3 pass their entry proofs.
- [x] AC-2.1, AC-2.2, AC-2.3 and AC-2.4 pass their approval and sizing proofs.
- [x] AC-3.1, AC-3.2, AC-3.3, AC-3.4 and AC-3.5 pass their build proofs.
- [ ] AC-4.1, AC-4.2, AC-4.3, AC-4.4 and AC-4.5 pass their review and closure proofs.
- [x] AC-5.1 and AC-5.2 pass their selection proofs.

## Eval and gates

| Gate | Check | Pass criterion |
|---|---|---|
| Spec structure | Compare AC identifiers to the PRD, named proofs and acceptance boxes. Read all nine dimension rows. | Every criterion has a proof and a matching checkbox. |
| Skill and selection | `pnpm exec tsx --test test/ask-only.test.ts test/skill-code-loop.test.ts test/skill-sets.test.ts test/setup-skill-sets.test.ts test/skills-command.test.ts test/host-contract.test.ts` | All tests pass. |
| Published inventory and forms | `pnpm docs:build`, `pnpm exec tsx --test test/readme-install.test.ts test/known-forms.test.ts` | The site builds, shows the new ask-only ship skill, and all template forms are recognized. |
| Integrity | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score` | All commands exit zero. A failed gate stops the build before pushing. |
| PR behavior | Review against the PR and use host operations for threads, closure and exact-head checks. | Round record and post-closure evidence support the verdict. |

## Scope and ADR

New runtime dependencies, a workflow engine, merge actions, new configuration keys and standalone lane changes are out of scope. Orchestrate packaging belongs to its own PR. The spec defines one skill's composition of existing procedures. It makes no new architecture decision.
