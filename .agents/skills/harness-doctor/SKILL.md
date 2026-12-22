---
name: harness-doctor
description: "Checks a wired harness install with `wolven-harness doctor`, then repairs it one Human-approved fix at a time: stale templates are refreshed one file at a time, rule copies are refreshed after review, and a mention-only entry file goes through harness-init. Use when an install seems half-working, after an upgrade, or when the Human asks to check the harness."
---

# Harness Doctor

`wolven-harness doctor` answers one question: does this install work for every
runtime it says it wires? It reads `.wolven-harness.json`, then checks the entry
chain, the rules and the skills for each wired runtime, followed by `docs/`,
`qmd`, the code repository, the global CLI, version drift, template drift and env
files git does not ignore.
This skill turns those findings into repairs the Human approves, one at a time.

**Consult:** `harness-init` (step 0 for a mention-only entry file), `qmd`,
`code-commit` (when installed).

**In / out / handoff:** a wired install → findings read, approved fixes applied,
`doctor` rerun → a closing summary that keeps every declined check failing.

## Hard gates

1. **`doctor` is the only source of truth.** Run `wolven-harness doctor` and read
   every line: `<level> [<code>] <message>`, the `fix:` line under each error,
   and the last line (`doctor: ok` or the counts). Never guess a check's status.
2. **One fix at a time.** Propose exactly one fix, say what it changes and which
   code it clears, and apply it only after the Human says yes. Rerun `doctor`
   before proposing the next one.
3. **Declined stays failing.** A declined fix is not applied, retried silently,
   or reported as fixed. The closing summary lists it as still failing.
4. **Keep the layout.** Never move, rename or restructure a folder. A layout move
   is offered only when a check cannot pass otherwise, and only after the
   Human's explicit yes.
5. **Read-only checks stay read-only.** A finding is fixed in the install, never
   by weakening the check that reports it.
6. **No new commands.** Every fix is an existing command or a named skill. This
   skill invents no flags and no tools.

## Workflow

### 1. Read the report

Run `wolven-harness doctor`, adding `--dir <path>` when the install is not the
current folder. Keep the whole output; the last line is the baseline.

- An **error** means the install is broken for something the contract promises.
- A **warning** never changes the exit code, but it still gets a proposal.
- When `doctor-config` is the only finding, the folder has no usable
  `.wolven-harness.json`: run `wolven-harness setup` here (or fix the named
  key), then rerun. Repair nothing else until the config reads.
- The `score:` line rates the harness from L0 (Unharnessed) through Documented,
  Guided and Sensing to L4 (Self-correcting). It is a rough guide from simple
  file signals, not proof that anything works. It never changes the result;
  mention its next gap only when the Human asks.

### 2. Propose one fix

Before handling any finding, collect the paths that `doctor-secrets` names. For
those paths, never show their contents or a diff in step 3 or step 4. Tell the
Human to have git ignore the file and, if it was ever committed, to remove and
rotate the key first, then rerun `doctor`.

Take the first finding and propose its fix in plain language, with the code as
supporting detail. Apply it after a yes, rerun `doctor`, then take the next
finding.

| Code | Level | The fix to propose |
| --- | --- | --- |
| `doctor-config` | error | Run `wolven-harness setup`, or fix the key the message names in `.wolven-harness.json`. |
| `doctor-entry` | error | A mention-only entry file goes through step 4 below. Any other broken chain: re-run `wolven-harness setup` to restore the runtime's import file, then `harness-init` when the harness section is still missing. |
| `doctor-rules` | error | Re-run `wolven-harness setup` to restore the runtime's rules wiring (the `.claude/rules` link, generated rule files, or `opencode.json`). In a quiet install, `setup` does not write the generated root files, so use `harness-init` for those. For an inline rules block, use `harness-init` to rebuild the block between its markers. |
| `doctor-rules-stale` | error | Review the diff and follow step 4 below to refresh the stale rule copy or inline block. In a quiet install, a stale generated root file is deleted and recreated through `harness-init`. |
| `doctor-skills` | error | Re-run `wolven-harness setup` to restore the runtime's skills path and the missing skill folders. |
| `doctor-docs` | error | Commit the repository, or re-include `docs/` with rules appended after the broad ignore — never by deleting its ignore lines. |
| `doctor-qmd` | error | Install `qmd`, then run `qmd update` and `qmd embed`; or create the index where the finding says it is missing. |
| `doctor-code-repo` | error | Move the named harness path out of the code repository. This is the one case where a layout move is expected: propose the move, never do it silently. |
| `doctor-not-global` | warn | Offer the global install command that `setup` prints for this project's package manager. |
| `doctor-version-behind` | warn | Re-run `wolven-harness setup` to refresh `packageVersion`. |
| `doctor-drift-stale` | warn | Offer the template refresh in step 3. |
| `doctor-drift-edited` | warn | Show the diff in step 3 and change nothing. |
| `doctor-drift-missing` | warn | Offer to recreate the missing file from its template. |
| `doctor-secrets` | warn | Have git ignore the named env file; if git already tracks it, run `git rm --cached` on it too. If it was ever committed, have the Human rotate what it held. Never open the file or print the value. |

### 3. Template drift

The doctor recognizes known installed forms and compares their files with the
current templates. It does not rely on a recorded install inventory.

- **`doctor-drift-stale`** — the file matches a known earlier template. Show
  which file will change and offer to replace that one file with the current
  template. Replace it only after a yes, then rerun `doctor` before proposing
  another refresh.
- **In a quiet install**, the installed files hold the template text with a
  fixed path map applied, and `doctor` compares them after that map. Refresh
  one by deleting that one stale file after a yes, then running
  `wolven-harness setup`, which recreates it with the map applied. Never write
  the file or its paths yourself.
- **`doctor-drift-edited`** — show the diff between the file and the current
  template, then change nothing. Never merge the two or overwrite the edit.
- **`doctor-drift-missing`** — offer to create the missing file from its current
  template. Create it only after a yes, then rerun `doctor`.

### 4. Stale rule copies and mention-only entry files

For **`doctor-rules-stale`**, show the diff between each stale copy and the
current rule, then ask before changing anything. On a no, leave it unchanged;
the closing summary keeps the check failing. On a yes:

- For a stale or orphan per-rule file, delete only that approved copy, then run
  `wolven-harness setup` to recreate a stale copy from its current rule. In a
  quiet install, `setup` does not write the generated root files, such as
  `.cursor/hooks.json` and the Cursor, Copilot, Kiro and Antigravity rule
  copies, so recreate them through the `harness-init` skill's wiring step. If
  the source rule no longer exists, explain that the orphan can only be
  deleted. Handle and approve each copy separately.
- For an inline block, replace only the text between
  `<!-- wolven-harness:rules:start -->` and
  `<!-- wolven-harness:rules:end -->` with the current rule bodies in file-name
  order, with frontmatter removed. Preserve all surrounding text.

Rerun `doctor` after each approved repair. When `doctor-entry` reports an entry
file that only mentions `WOLVEN.md` and lacks `<!-- wolven-harness:start -->`,
route to the `harness-init` skill, step 0, and let the Human pick Full or Light:

- **Full** folds the whole router and skills table into `AGENTS.md`.
- **Light** adds the short summary block and leaves the existing text alone.

After the fold lands, verify `<!-- wolven-harness:start -->` and
`<!-- wolven-harness:end -->` are both in `AGENTS.md`, then rerun `doctor`. If
the Human declines the fold, record the declined check in the closing summary.

### 5. Close

Rerun `doctor` one last time and keep its last line. Close with a short summary:

1. **Fixed** — each code that cleared, with the fix that cleared it.
2. **Still failing** — every finding that remains, declined fixes included, with
   its code and level. A declined check is still failing, not fixed.
3. **Next** — offer `harness:validate` when the run changed files and the repo
   has the script, and name anything that needs a human decision later.

## Anti-patterns

- Applying several fixes at once, or a fix the Human did not approve.
- Reporting a declined check as fixed or "skipped".
- Merging a consumer edit with a template, or overwriting an edited file.
- Replacing more than one stale template file before rerunning `doctor`.
- Deleting a rule copy or rewriting an inline block before the Human approves.
- Moving a folder to make a check pass when the finding names a smaller fix.
- Weakening the check instead of repairing the install.
- Rerunning `doctor` before the proposed fix is applied and claiming progress.
