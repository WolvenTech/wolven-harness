---
name: wolven-guide
description: Guides Wolven Harness setup, diagnosis, updates, cleanup, optional skill selection, and ADR audits.
---

# Wolven Guide

Read the repository instructions and installed harness configuration. Identify the repository root, active runtimes, and harness version before proposing a change. Use the operation the Human requested.

- **Set up or update.** Run `wolven-harness setup` from the target repository with the requested runtime and skill options. Use `--offline` if requested. For a package upgrade, identify how the CLI was installed and update through that same package manager with the Human's authorization. Review the single setup summary, including the marked `AGENTS.md` block and any legacy cleanup offer. Preserve all text outside the markers and keep ADRs in their existing folders. Run `wolven-harness doctor` afterward.
- **Diagnose.** Run `wolven-harness doctor`, compare each reported path with the checkout and installed template, and show the exact repair before applying it. Obtain one explicit Human yes per repair. Refresh a stale owned file from its matching template, recreate a missing owned file only if the path is still absent, and show the diff for an edited file without overwriting project changes. Apply approved shared-file repairs only inside a harness-owned marked rule or `AGENTS.md` block. Leave declined findings unresolved and report them. Rerun the check after repairs. For Codex hook trust, direct the Human to `/hooks`. If TLC validation needs Python and `python3` 3.8+ is missing, report the warning and continue with applicable checks.
- **Remove or clean up.** On explicit request, use `wolven-harness uninstall` to preview ownership and confirm removal. For a 0.4/0.5 upgrade, offer the inventory of retired harness-owned skills surfaced by setup. Remove only the approved owned paths. For shared files, show each residual harness edit and obtain approval before touching it. Preserve authored docs byte-for-byte and verify the diff afterward.
- **Choose skills.** Use the router to select the workflow. For an optional skill, inspect `wolven-harness skills --help`, explain what it would add, and install it only on request. If either TLC skill is unavailable after an offline or failed fetch, retry setup online when authorized. Until then, use Clear work directly and report any unavailable spec gate before proceeding with Complicated work.
- **Audit ADRs.** Default to incremental recording through `wolven-adr`. On request, offer a simple audit of about five durable decisions or a full repository audit. Check ADRs first, then project docs and code. Mark evidence-backed decisions and unresolved candidates distinctly. Record confirmed decisions using the repository's own ADR format and keep candidates draft.

Record a hand-back for guided setup or repairs using the [session note template](references/session-note-template.md) when the Human requests a record.
