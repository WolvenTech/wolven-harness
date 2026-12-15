---
type: prd
title: Undo line in setup summary and harness-init closing
description: Add a plain one-line undo notice to quiet setup's closing summary and require harness-init's closing hand-back to list tracked files changed and end with an undo line.
status: deprecated
---

# Undo line in setup summary and harness-init closing

## Problem

- **Who:** Developers installing `@wolven-tech/harness` into a client or shared repository, where confidence in clean reversibility matters before changing git state.
- **Pain:** Quiet setup's closing summary lists what was created and kept, with no undo line at the end; removal is only mentioned as a drop step in the numbered next steps and does not name `wolven-harness uninstall`. In `harness-init`, the closing hand-back summarizes what is installed, left for later, and next steps, but tracked files changed during the run are only surfaced in the commit offer (which is skipped when the repository has no remote), and the closing message ends without telling the developer how to remove what was just installed.
- **Why now:** GitHub issue #95 reports from a persona review of the install copy that an undo line is the single biggest trust builder for a developer installing into a client's repository, and `wolven-harness uninstall` now ships in the CLI alongside manual removal.
- **Evidence:** Persona review captured in GitHub issue #95; direct inspection of quiet setup's closing summary output and `harness-init`'s closing hand-back copy.

grilling did not run.

## Goals

- Quiet setup's closing summary ends with one plain undo line naming `wolven-harness uninstall` and the manual removal paths — success signal: every quiet setup run ends its summary with a single plain-text removal line tailored to whether bootstrap links were created, with no markdown backticks or internal layout jargon.
- `harness-init`'s closing hand-back always surfaces tracked files changed and ends with one undo line — success signal: every `harness-init` run lists the tracked files it changed (or "none") in the installed summary, even when no commit offer ran, and finishes its closing message with one removal line fitted to quiet or full installs.

**Non-goals**

- Changing full-install or outside-repository setup summaries.
- Rewording quiet setup's numbered next steps.
- Changing `wolven-harness uninstall` behavior, options, or exit codes.
- Editing the install guide documentation site.

## User stories

### US-1: Quiet setup summary ends with a plain undo line

**As a** developer running quiet setup in a client repository,
**I want** the closing summary to end with one plain line explaining how to remove the install,
**so that** I know immediately how to undo everything setup just wrote before I continue.

Traces to goal: Quiet setup's closing summary ends with one plain undo line naming `wolven-harness uninstall` and the manual removal paths.

#### AC-1.1: Quiet setup created runtime bootstrap links

**Given** a developer runs quiet setup in a repository where setup creates one or more runtime bootstrap links
**When** setup displays its closing summary
**Then** the final line of the summary tells the developer they can run `wolven-harness uninstall`, or delete `.wolven-harness/`, `.wolven-harness.json`, and the links listed above, using plain terminal text with no backticks and no internal layout jargon

#### AC-1.2: Quiet setup created no runtime bootstrap links

**Given** a developer runs quiet setup when no runtime bootstrap links are created (for example, existing paths were kept or the selected runtime uses manual entry)
**When** setup displays its closing summary
**Then** the final line of the summary tells the developer they can run `wolven-harness uninstall`, or delete `.wolven-harness/` and `.wolven-harness.json`, without mentioning links that were not listed above, using plain terminal text with no backticks and no internal layout jargon

### US-2: harness-init closing message lists tracked changes and ends with an undo line

**As a** developer finishing `harness-init` in a repository,
**I want** the closing message to list every tracked file the run changed and end with one line on how to remove what was installed,
**so that** I have a clear record of git-visible changes and an immediate undo path whether or not a commit was offered.

Traces to goal: `harness-init`'s closing hand-back always surfaces tracked files changed and ends with one undo line.

#### AC-2.1: Quiet install closing message with tracked changes

**Given** `harness-init` completes a quiet install in a repository (whether or not the repository has a remote)
**When** the agent delivers the three-part closing hand-back message
**Then** the installed summary explicitly lists every tracked file the run changed, the three-part structure and confirmation guard before starting next work remain intact, and the closing message ends with one quiet-install undo line naming `wolven-harness uninstall` and the manual removal paths

#### AC-2.2: Closing message when no tracked files were changed

**Given** `harness-init` completes a run that did not create or edit any tracked files
**When** the agent delivers the closing hand-back message
**Then** the installed summary explicitly states "none" for tracked files changed rather than omitting the field

#### AC-2.3: Full install closing message

**Given** `harness-init` completes a full install in a repository
**When** the agent delivers the closing hand-back message
**Then** the installed summary lists every tracked file the run changed (or "none"), and the closing message ends with one full-install undo line instructing the developer to revert the tracked files listed above and delete the untracked harness files

## Scope

**In**

- Adding the one-line undo notice to the end of quiet setup's closing summary for both the links-created and no-links-created cases.
- Updating `harness-init`'s closing hand-back instructions to require listing every tracked file changed (or "none") and ending with a quiet-install or full-install undo line.
- Updating automated tests and package template metadata needed to verify and ship these copy changes.

**Out**

- Full-install and outside-repository setup summaries.
- Quiet setup's numbered next steps.
- Changes to `wolven-harness uninstall` behavior or flags.
- Changes to the documentation site install guide.

## Changed during review

PR #124 went through six review iterations. The shipped result differs from this PRD in three ways:

- **Install guide:** listed as out of scope, but changed. The undo lines link to its hand-removal steps, which had to handle a custom or shared harness folder and edited rules.
- **Next steps:** listed as out of scope, but quiet setup's `To drop the harness instead` step was removed, because it repeated the undo line and left earlier links dangling.
- **Undo line text (AC-1.1, AC-1.2, AC-2.1):** one line for every quiet install. It names `wolven-harness uninstall`, sends a shared harness folder to an agent-led plan with the `grilling` skill, and links to the guide instead of listing paths to delete.

The `uninstall` behavior behind the shared-folder warning is tracked in [#125](https://github.com/WolvenTech/wolven-harness/issues/125).

## Open questions

None.

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
