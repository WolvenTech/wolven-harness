---
name: code-loop
description: "Runs the code lane from an explicit ask through review and merge-ready closure. Use only when the Human explicitly asks for a code loop."
disable-model-invocation: true
---

# Code Loop

Runs one approved ask through the code lane and stops at a merge-ready report or a concrete blocker. Only the Human starts a run. This skill never merges or enables auto-merge.

**Input:** a new ask, not an existing PRD, spec, plan or pull request.
**Output:** an open or amended pull request with review-round records and fresh closure evidence, or a TRIED / NEED stop.
**Companion:** when the runtime exposes a spawn tool, require the installed `orchestrate` skill and its model-ladder reference. If either is missing, stop before PRD approval or build and report the missing prerequisite. Do not duplicate its model ladder or invent runtime controls. Only a runtime with no spawn tool uses inline build and records that it was not orchestrated. Do not modify or install the companion as part of this skill.

## Ask-only entry

Start only after the Human explicitly invokes `/code-loop` with a new ask or explicitly asks to run a code loop. An ordinary task, an approved PRD, spec or plan, and an offer to help do not start a run. If the Human supplies an existing PRD, spec or plan, say that code-loop starts from a new ask and direct them to run the code-lane skills by hand. Do not continue the run from that document.

At entry, confirm the ask and check that `code-loop` is installed for the selected runtime. Resolve `create-prd` by normal project-skill precedence: check the current skill directory and project runtime paths first, then the configured harness home's `.agents/skills/` directory using its resolved path (including a quiet install), then the runtime's user skill path and session skill list. Read the first usable copy. When none is present, use the existing targeted installer for only the selected supported runtime:

```sh
wolven-harness skills --skills create-prd --runtimes <runtime> --scope project
```

In a repo with `layout: linked`, this install lands in visible `.agents/skills/` paths. Tell the Human before installing and keep those files out of the run's commits.

Then load and follow the installed `create-prd` procedure. If that installer is unavailable or fails, stop and report the exact missing prerequisite and command result. Do not invent a PRD or start at a later lane. Before asking the Human to approve the PRD, verify that the selected runtime can load every peer skill this run needs. A missing lane skill is a prerequisite error; do not change ship/discovery membership or try to substitute another procedure.

## Size and approval

Run `create-prd`'s grilling, draft and approval procedure. In the approval summary, include the proposed run size and its reason:

- **Small:** one clear change in at most three files, up to three obvious build steps, with no new architecture or cross-component dependency. Build directly from the approved PRD; do not write a spec or plan. Record the completed steps and the PRD acceptance each step meets in the pull request description.
- **Large:** everything else. After approval, use `code-spec` and `code-plan` to write and lock both artifacts without another approval. For every typed Unresolved row, record the recommended disposition in the spec, including Human-owned rows.

Proceed only when the Human explicitly approves both the PRD and the proposed size. Assign a unique run ID at approval and put it in the pull request description when publishing. Keep that ID on retries of the same run. Reassess size during implementation. If a small run needs work beyond its approved scope, stop before expanding it and ask whether to switch to a large run.

## Build

After approval, inspect the branch. On the repository's default branch, create a branch named from the PRD slug; on any non-default branch, continue there. Follow the repo's `autocommit` and `autocommit-rule` values. When no opt is set, commit each passing step or unit through `code-commit`. With `autocommit: false`, leave changes uncommitted during the build. After all gates pass, the explicit loop ask authorizes the in-scope publication commit required by `code-pr` under its Commit when needed gate. Apply `code-commit` to those validated changes before pushing. The same ask authorizes one in-scope commit and push for each review-round fix and for closure, so each thread reply can name its fix commit. Rerun the build gates on each such batch before pushing it, and stop with **TRIED** / **NEED** if a gate fails. Never change the repo's `autocommit` setting.

When the runtime exposes a spawn tool, use the installed `orchestrate` procedure under the authorization of this explicit code-loop ask. Give it the already-approved ask and the explicit named model or resolved default in the loop brief, so it does not ask the Human for the task or model a second time. For a locked plan, honor each unit's `Subagent` value exactly; `inline` units and gate units stay inline. Accept a builder's result only with its diff or command output. Every terminal outcome, merge-ready or **TRIED** / **NEED**, leaves orchestrate mode, clears the run's model choice and reports any subagent still running. If the Human had turned the mode on before the loop, keep it and its named model.

Apply the installed peer skills' procedures inline under the original code-loop ask. Do not independently invoke their ask-only entry gates or change their standalone behavior. When the runtime has no spawn tool, announce inline execution and mark the run as not orchestrated in the pull request description. Collect diff or command evidence for every completed unit.

Apply `code-execute` to the locked plan on a large run. On a small run, apply its validation, isolation and build-stop rules to the PRD steps without writing a spec or plan. A build stop, unresolved discrepancy, unisolatable dirty path, or failing gate stops the run before opening or pushing a pull request. Report **TRIED** and **NEED**. Do not hide a failed gate or widen the approved scope.

## Pull request

After the build gates pass, use `code-pr` to push and open or amend the pull request. The explicit code-loop ask authorizes this handoff for this run. Include the relevant PRD and, for a large run, spec and plan links. Describe the actual completed steps and acceptance coverage, name any inline fallback, and cite the validation commands actually run. Use the existing PR body template and host procedure; do not merge.

## Review rounds

Run at most three rounds. Each round uses a fresh reviewer with no session context. Choose a callable reviewer in this order: a different vendor, then a different model tier, then the builders' model. Probe candidates and identify the actual model used in the round summary. When available, probe `claude` and `codex` on `PATH`; check each local `--help` for the supported non-session command and model selector before use (for example, Claude `claude -p --no-session-persistence --model sonnet` or Codex `codex exec --ephemeral -m MODEL`). Use only supported flags and report unsupported candidates before trying the next one. Give the reviewer only the pinned pull request, its cited refs, the diff, and the review brief in fresh read-only context; do not share the builder session or unrelated workspace context. If none can start a fresh reviewer, stop with **TRIED** / **NEED**. Keep the review pending and do not reuse the build session to review.

Use `code-review`'s criteria. Before posting, read current threads and avoid duplicating an unresolved finding; a deduplicated repeat of an open Blocking finding counts as a Blocking finding of the current round. Post each grounded finding as an anchored **Blocking** or **Nit** review comment using `../code-pr/references/host-operations.md`. If the host has no MCP route, use that reference's documented platform equivalent. After review, apply `code-ci` in order to conflicts, threads and checks. Reply to each thread with the fix commit or the reason it was declined and resolve it only after addressing it. Keep closure for this loop’s final batch. On a `Needs the Human` verdict, post the round record, stop with **TRIED** / **NEED**, and do not run closure or claim merge-ready.

Use the existing host operations and platform equivalents for all PR reads and writes. On GitHub, prefer the GitHub MCP, then its documented `gh` fallback. On Bitbucket Cloud, prefer Rovo MCP, then the documented REST route. Do not invent another host route. Re-read the PR head before each round and before retrying a host write. Preserve fresh-head checks; detect an existing round summary by its run ID and round number before posting, and re-read threads before repeating a write.

Post exactly one ordinary PR conversation comment per completed round. Mark it with the run ID and round number, and list fixed and declined finding counts, reviewer model, and check status. Say explicitly when no different model was available. Use the [code-loop host instructions](../code-pr/references/host-operations.md#code-loop-review-payloads) for both anchored findings and round summaries. Keep findings as anchored review comments through `code-review`'s procedure. On GitHub, prove green checks with both check runs and commit statuses on the current head, as the host instructions describe. On Bitbucket Cloud, prove green checks only with the REST `statuses` read, because the Rovo status tool reports failures, not a pass. Report checks as green only when a fresh host read proves they passed for the current head; report missing, unavailable, or not-configured checks as unavailable, never green. If the host write fails, fall back using the host procedure without asking; re-read state first so a retry cannot duplicate a summary or thread action.

A round with zero Blocking findings, no unresolved Blocking thread from any round, and verified green checks on its current head is eligible for closure only when the head the reviewer saw is still the current head. In a round with zero Blocking findings, decline Nits with a reason and resolve their threads so the reviewed head stays unchanged. If `code-ci` changed code after the review, start another round within the cap, or stop with **TRIED** / **NEED**; closure's own documentation commit is exempt. If round one or two has Blocking findings, apply the fixes and start a fresh review against the current head. Wait for pending checks during the same round. Report a check you cannot unblock under **TRIED** / **NEED**. If a third round has any Blocking findings, stop after the round and its `code-ci` pass without a fourth review. Even if follow-up work fixes them, there is no fresh zero-Blocking review proof; list each open Blocking finding with its thread link, including any fixed after round three but not re-reviewed, and report the remaining need for a new explicit run with **TRIED** / **NEED**.

## Closure

After an eligible round, run `code-pr`'s pre-merge closure as the final batch. Record the expected post-closure head: the SHA closure pushed, or the reviewed head when closure pushed nothing. Only closure's own documentation commit may separate it from the reviewed head. Then freshly re-read check status against that expected head. Include a fresh no-conflicts read of the PR and a fresh unresolved-thread read, through the host reference's list operation, in the post-closure check. Count unresolved threads as the host instructions define, which leaves out this loop's round summaries on Bitbucket Cloud. Report merge-ready only when no counted thread of any author is unresolved; otherwise stop with **TRIED** / **NEED**. Wait for pending checks on the post-closure head and stop with **TRIED** / **NEED** only if they cannot finish or be unblocked. If closure or checks are unavailable, stale, not configured, or red, do not claim merge-ready. Report the missing evidence under **TRIED** / **NEED**. Before reporting merge-ready, re-read the PR head and confirm it still equals the expected post-closure head. If the head moved, the new commits have no review: do not claim merge-ready; start a fresh review round within the cap, or stop with **TRIED** / **NEED** when the cap is reached.

Report **merge-ready** only when the final round has zero Blocking findings, no Blocking thread from any round is unresolved, the PR head still equals the expected post-closure head, the reported checks are green on it, closure passed, the PR has no merge conflicts, and the round summaries and check read are cited. Never merge or enable auto-merge.

## Hard gates

1. Only an explicit Human ask starts a run; never start from another task or an existing PRD, spec or plan.
2. One approval must explicitly cover both the PRD and its stated run size.
3. Small runs write neither spec nor plan; large runs lock both and record every typed disposition.
4. Stop before work exceeds an approved small scope or before a pull-request mutation when a build gate stops.
5. When a spawn tool exists, require installed orchestrate; if absent, stop as a prerequisite error. Use inline execution only when the runtime has no spawn tool.
6. Review the exact fresh PR head, use no more than three rounds, and never duplicate a round summary on retry.
7. Every finding is anchored and labelled; every addressed thread is replied to and resolved through host operations.
8. Closure is the final batch and must be followed by a fresh current-head check read.
9. Never merge.
