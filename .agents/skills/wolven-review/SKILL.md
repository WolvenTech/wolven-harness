---
name: wolven-review
description: "Reviews an open PR's diff against the refs its description cites and posts blocking or nit findings, and never merges. Use when the Human asks for a review of an open PR."
disable-model-invocation: true
---

# Wolven Review

Reads an open PR the way a reviewer would: the PR's own description, the
refs it cites, and the diff — then posts grounded findings and a verdict.

**Input:** an open PR (URL or number) whose description cites the refs it
implements.
**Does not:** implement fixes, open a PR, reply to or resolve a thread,
merge, enable auto-merge, or read merge settings. Changes and thread follow-through require separate authorization.

**Consult:** when the session skill list includes `pragmatic-guard`, consult
it when the reviewed changes introduce unreviewed additions or complexity, then
follow this skill. When it is absent or not consulted, follow this skill's own
steps; that run writes no deferral and no sentence claiming the guard ran. A
folder on disk or a remembered name is not loaded. Name no install command.

Reading `pragmatic-guard was not consulted` in the PR body or a thread does
not treat the guard as having run and does not claim merge-ready.

**Host steps:** read PR and diff, list unresolved threads, and post a review
comment go through host operations. A host action follows
`wolven-pr/references/host-operations.md` when `wolven-pr/SKILL.md` is at
`.agents/skills/wolven-pr/SKILL.md` or `.claude/skills/wolven-pr/SKILL.md`. When
that file is on neither path, stop before the host action, name `wolven-pr`,
and do not copy the host procedure. That check does not consult the session
skill list.

**References (read when):**

| File | When to read |
|---|---|
| [review-criteria.md](references/review-criteria.md) | Before finding anything — citation rule, axes, severity, verdict |
| [host operations](../wolven-pr/references/host-operations.md) | Before each host step above |

## Ask-only

Runs only on an **explicit** ask for a review. Nothing else in this bundle
invokes it automatically — A Human-authorized `wolven-loop` includes its review step.

## Grounding

1. Read PR and diff (host operations).
2. Read every ref the PR body cites: a spec
   (`docs/specs/<slug>/<slug>-spec.md`), its plan
   (`docs/specs/<slug>/<slug>-plan.md`), a PRD
   (`docs/prds/<slug>/<slug>-prd.md`), and any ADR it names
   (`docs/adrs/adr-NNN-<slug>.md`).
3. List unresolved threads (host operations) so a new finding never repeats
   one that is already open.
4. Read [review-criteria.md](references/review-criteria.md), then judge the
   diff against what those refs promise — not against personal taste or
   scope the refs never named.

A finding with no cited diff line and no ref it violates is not posted.

## Findings

1. Label every finding exactly one of **Blocking** or **Nit**, per
   review-criteria.md's Severity table.
2. Post each finding — post a review comment (host operations) — with
   file:line, its label, and a one-line why tied to the diff line or ref it
   comes from.
3. When `harness:validate` cannot be run, post the other findings, the
   posted review says the ADR-claims axis was not checked, and do not judge
   those claims by eye.
4. **Review-fix handoff** — pass each blocking finding and its evidence
   to the Human or the authorized `wolven-loop`. Route new decisions and
   scope changes through the active Wolven workflow before editing.
5. End with one verdict from review-criteria.md's Verdict table (Approve
   with nits / Request changes / Needs the Human) — never a merge.

## Chat closeout

After the review reaches a verdict, close out in chat with a clickable link
to the actual PR and the verdict from the Verdict table. Summarize **Blocking
findings** and **Non-blockers** separately. In Portuguese use **Bloqueios**
and **Ajustes menores**. The second heading represents findings labeled
**Nit** on the PR. Link to the posted findings when links are available.
The findings posted on the PR are the review record.

Mark each empty category explicitly as **None** or its equivalent in the
chat language. Report any unchecked review axis that affects the handoff,
including ADR claims when `harness:validate` could not run. End with the
next action from the review-fix handoff or the verdict.

## Never merges

This skill never merges, approves-and-merges, or enables auto-merge, and
never reads a host's merge settings. The verdict is advice for whoever owns
the merge, not authority to perform one.

## Hard gates

1. **Explicit ask** — run on a requested review or within an authorized
   `wolven-loop`.
2. **Cited grounding** — read the PR, its cited refs, and the diff before
   finding anything.
3. **No uncited findings** — a finding needs a diff line or a ref it
   violates.
4. **Blocking vs nit** — every finding carries one label.
5. **Never merge** — no merge, no auto-merge, no reading merge settings.
6. **No fixes, no thread follow-through** — post findings only; no code
   edit, no thread reply or resolve.
7. **Missing guard** — follow **Consult**: no deferral, no sentence that
   the guard ran, no install command.
8. **Missing `wolven-pr`** — stop before a host action, name `wolven-pr`, and
   do not copy the host procedure.
9. **ADR-claims axis** — when `harness:validate` cannot be run, say that
   axis was not checked; never judge those claims by eye.

## When not to use

- Commit, push, or open a PR → `wolven-pr`.
- Follow up on an addressed review finding → request authorized thread
  follow-through and verify the actual PR head.

## Anti-patterns

- A finding with no cited ref or diff line, or with no blocking / nit label
- Duplicating a finding an unresolved thread already has open
- Judging ADR claims by eye when `harness:validate` cannot be run
