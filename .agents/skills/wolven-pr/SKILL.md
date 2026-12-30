---
name: wolven-pr
description: Creates scoped local commits and, with separate push confirmation, opens or amends pull requests with verified evidence.
---

# Wolven PR

## Commit locally

Use this section for an explicit commit request or for completed slices of an approved plan. Check the repository root, branch, staged diff and working tree. Keep unrelated staged work out of the commit and check for secrets. Leave the default branch before committing unless the repository explicitly directs otherwise.

Stage paths or hunks explicitly. Commit one coherent change per slice after its named checks pass. Keep the slice completion mark with its own change when the plan tracks completion. Never use broad staging, force-push, amend someone else’s commits, or bypass local hooks. Use the repository's configured commit convention or Conventional Commits (`type(scope): summary`) by default. Inspect the final staged diff and run applicable repository gates before committing. If verification fails, resolve the failure within scope or report the blocker. When a commit fails, restore only the staging or plan state this attempt changed, preserving pre-existing staged work. Report the commit ID and checks.

## Commit convention

The harness home always uses Conventional Commits for a separate linked install. For changes in the repository named by `codeRepo`, read `commitConvention` from the harness configuration before choosing the commit subject or PR title.

- `{ "style": "conventional" }` uses Conventional Commits.
- `{ "style": "pattern", "pattern": "<regex>", "example": "<subject>" }` uses the recorded pattern, with `example` as the model.

In a quiet install with `layout: "linked"` and `harnessHome` set to `.wolven-harness`, the root `.wolven-harness.json` has no `codeRepo`. Its `commitConvention` applies to every commit and PR title, including harness paths. Stage a path under `.wolven-harness/` only when you name it explicitly, and never stage with `git add -A` or `git add .`. Default to Conventional Commits when there is no applicable configuration.

## Open or amend a PR

Publish only on an explicit PR request. An approved plan or completed implementation is not authority to publish.

1. Inspect the base, branch and actual diff, including any unrelated branch commits. A partial implementation can be sent as a draft when requested. Commit only authorized changes as described above.
2. Obtain separate Human confirmation for `git push` if the Human has not already confirmed that action. Plan approval covers local per-slice commits. Use the [host operations](references/host-operations.md) for the confirmed push and PR operations.
3. Find the existing open PR for this branch and base, or use the PR the Human named. Read its current body, diff and discussion before amending. If multiple PRs match, ask which one to use.
4. Use the [PR body template](references/pr-body-template.md) and the repository's PR title convention, defaulting to Conventional Commits. Link relevant requirements at a revision where they exist. Describe the actual change and record gates that ran on this revision. State what remains open. Reset the Before merge checkboxes to `[ ]`, then tick only evidenced checks. Read [pre-merge closure](references/pre-merge-closure.md) when the Human asks for a readiness check.
5. Open or amend as authorized and report the URL and head. Leave merging, auto-merge, and review actions to the Human or a separately authorized workflow.
