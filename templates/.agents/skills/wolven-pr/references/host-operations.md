# Host operations

Use these git-host operations for Wolven PR and review work.
Read `gitHost` from `.wolven-harness.json` (`gh` = GitHub, `bit` = Bitbucket
Cloud) and use the matching half of the table. When `.wolven-harness.json`
has no `gitHost`, the host action does not happen, the reply names `setup`,
and the skill does not assume GitHub. For each operation, try the
MCP tool for that host first; if the MCP tool is absent or the call fails,
fall back to the `gh` command or the Bitbucket REST route in the same row
without asking. Never merge, enable auto-merge, or read merge settings —
merging is never a step here.

Take credentials only from an already-connected MCP session, or from an
environment variable named below — never from a value typed into a prompt,
and never write a credential to the repo. GitHub: the MCP session, or
`GH_TOKEN` (the `gh` CLI also honors its own logged-in `gh auth` session).
Bitbucket: the MCP session, or the pair `BITBUCKET_EMAIL` and
`BITBUCKET_API_TOKEN` for the REST fallback. Bitbucket REST routes below are relative to `https://api.bitbucket.org`, sent with HTTP basic auth from that pair.

| Operation | GitHub MCP | gh fallback | GitHub doc | Rovo MCP (Bitbucket) | Bitbucket REST | Bitbucket doc |
|---|---|---|---|---|---|---|
| push branch | none — no MCP tool pushes a local branch to either host | `git push` (plain git, not GitHub-specific) | https://github.com/github/github-mcp-server | none — no MCP tool pushes a local branch to either host | `git push` (plain git, not Bitbucket-specific) | https://support.atlassian.com/bitbucket-cloud/docs/interacting-with-bitbucket-via-mcp/ |
| open PR | `create_pull_request` | `gh pr create` | https://cli.github.com/manual/ | `createPullRequest` | `POST /2.0/repositories/{workspace}/{repo_slug}/pullrequests` | https://support.atlassian.com/bitbucket-cloud/docs/interacting-with-bitbucket-via-mcp/ |
| read PR and diff | `pull_request_read` (`method: get`, `method: get_diff`) | `gh pr view`, `gh pr diff` | https://github.com/github/github-mcp-server | `getPullRequestDetails` (no separate diff method) | `GET /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}` and `.../pullrequests/{pull_request_id}/diff` | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/ |
| list unresolved threads | `pull_request_read` (`method: get_review_comments`) | `gh api graphql` (query `reviewThreads`, filter on `isResolved: false`) | https://cli.github.com/manual/gh_api | none — no tool filters by resolution state; `getPullRequestComments` returns comments only | `GET /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}/comments` (entries with no `resolution` field) | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/ |
| reply to a thread | `add_reply_to_pull_request_comment` | `gh api repos/{owner}/{repo}/pulls/{pull_number}/comments/{comment_id}/replies` | https://cli.github.com/manual/gh_api | `addPullRequestComment` | `POST /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}/comments` (body sets `parent.id` to the comment being answered) | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/ |
| resolve a thread | `pull_request_review_write` (`method: resolve_thread`) | `gh api graphql` (`resolveReviewThread` mutation) | https://cli.github.com/manual/gh_api | none — no tool marks a comment resolved | `POST /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}/comments/{comment_id}/resolve` | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/ |
| post a review comment | `add_comment_to_pending_review`, then `pull_request_review_write` (`method: submit`) | `gh pr review --comment -b "..."` | https://cli.github.com/manual/ | `addPullRequestComment` | `POST /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}/comments` | https://support.atlassian.com/bitbucket-cloud/docs/interacting-with-bitbucket-via-mcp/ |
| read check status | `pull_request_read` (`method: get_check_runs`) | `gh pr checks` | https://cli.github.com/manual/gh_pr_checks | `analyzePullRequestCommitStatusFailures` (surfaces failures, not a plain pass/fail read) | `GET /2.0/repositories/{workspace}/{repo_slug}/pullrequests/{pull_request_id}/statuses` | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-commit-statuses/ |
| read a failing log | `get_job_logs` (`failed_only: true`) | `gh run view --log-failed` | https://cli.github.com/manual/gh_run_view | none — `analyzePipelineStepFailure` diagnoses a failure but returns no raw log text | `GET /2.0/repositories/{workspace}/{repo_slug}/pipelines/{pipeline_uuid}/steps/{step_uuid}/log` | https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pipelines/ |

## Review payloads

These instructions apply to PR review rounds. Use the same host
selection, credentials and MCP-first fallback as the table. For an amend, use the host PR update operation (`gh pr edit` or Bitbucket's pull request update route) after reading the current PR. Re-read the
head before posting, and re-read comments before retrying an uncertain
write. Match the finding's path, line and body to avoid duplicate threads.

- **GitHub findings:** post an inline review comment with the reviewed
  head SHA, file path, line and side. If the connector cannot attach the
  anchor, use `gh api` to send a POST to
  `repos/{owner}/{repo}/pulls/{number}/comments` with `commit_id`, `path`,
  `line`, `side` and `body`.
  [Review comments](https://docs.github.com/en/rest/pulls/comments#create-a-review-comment-for-a-pull-request)
- **Bitbucket Cloud findings:** send the comment to the same comment
  operation in the table, with its anchor when the connector supports it.
  Otherwise use the REST route with `content.raw` and `inline.path`, plus
  `inline.to` for the new-file line or `inline.from` for the old-file line.
  [Pull request comments](https://developer.atlassian.com/cloud/bitbucket/rest/api-group-pullrequests/#api-repositories-workspace-repo-slug-pullrequests-pull-request-id-comments-post)
- **Round summaries:** use a top-level pull request comment. Read the
  conversation for the run ID and round number before posting. On GitHub use the
  issue-comment connector or `gh pr view --json comments` and
  `gh pr comment`. On Bitbucket Cloud use the comments operations in the
  table and omit the inline anchor and parent.
- **Green-check proof (GitHub):** `get_check_runs` alone misses commit
  statuses. Read both `get_check_runs` and `get_status` for the current head,
  or use `gh pr checks`, which covers both. A combined status with zero
  statuses means the commit has none, not a pending check, so the check runs
  decide. If both reads are empty, report checks as unavailable.
- **Unresolved threads at closure:** on Bitbucket Cloud, count only
  non-deleted root comments (no `parent`) with no `resolution`, and leave out
  the loop's round summaries, which carry the run ID. A top-level Human or bot
  comment that is not a round summary counts until it is resolved.
