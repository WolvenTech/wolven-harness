---
name: wolven-adr
description: Proactively records durable architecture tradeoffs, using the repository's existing ADR format and managing promotion and supersession.
---

# Wolven ADR

Use this skill when a decision constrains future work across features, such as an architecture boundary, dependency, or standing convention. Keep implementation choices, progress, and blockers for a single spec in `.specs/STATE.md`. If a spec depends on a durable decision, link to its in-force ADR from the state file.

1. Search existing decisions with `qmd query -c adrs` or read ADRs directly if QMD is unavailable. Read the live decision and nearby ADRs to determine the active repository's folder, numbering, status vocabulary, and template. Check for duplicate or superseded decisions.
2. Allocate the next free number in the existing scheme, including four-digit schemes. Preserve the folder and format. If no project scheme exists, use `docs/adrs/adr-NNN-<slug>.md` and the [harness ADR template](references/adr-template.md). Never reuse or renumber an existing decision.
3. Write the context, decision and consequences. Explain the rejected options and concrete tradeoffs relevant to this choice. Record a Human-confirmed tradeoff as in force (`stable` in the harness profile). Record an agent-initiated proposal as `draft` or the neighbor format's proposed state. Promote only after the Human confirms the decision as written. Cite only in-force decisions as constraints.
4. When superseding an ADR, promote the replacement, repoint live claims, and mark the replaced record with the local superseded status and a link to the replacement. The harness profile uses `status: deprecated` and `superseded_by` with the replacement filename stem. Preserve historical records and follow the local format.
5. Run `wolven-harness validate` or the repository's equivalent. Strict harness profile checks apply to harness ADRs. Keep client ADRs in place and report validator warnings affecting them. Refresh the QMD index when applicable.
