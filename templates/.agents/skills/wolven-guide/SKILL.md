---
name: wolven-guide
description: Explains harness setup, skill selection, install health, optional ADR audit, and guided removal.
---

# Wolven Guide

Start by reading the repository's entry file and local harness config. Resolve the
harness home from that config and use the installed CLI from the repository root.

## Setup and skill choice

Run `wolven-harness setup` for a new install or to refresh wiring. Review its summary
before accepting the write. Use `--offline` when local setup should skip external
steps. Setup wires the common runtimes and uses in-place ADR folders. Preserve the
repository's authored entry text and ADR layout.

Use the always-loaded Cynefin router to select the next skill. Clear work needs no
formal plan. Use TLC Lean for bounded work and TLC Driven for cross-cutting work.
Use `wolven-grilling` to settle an open choice and `wolven-adr` for durable decisions.
Use `wolven-wizard` for a decision with several dependent tickets.

Record ADRs incrementally as decisions arise. Only offer an audit when useful or
requested. A simple audit reviews about five current decisions. A full audit follows
all active architecture sources. Show candidate decisions and evidence, then use
`wolven-adr` to record the decisions the Human confirms.

## Doctor

Run `wolven-harness doctor` first. Explain each finding with its exact path.
For stale templates, show and apply the proposed refresh one file at a time
with approval. For generated rule drift, show the replacement and confirm
before replacing it. For mention-only entry text, use setup to propose the
marked block, preserve its surrounding text, then verify the installed marker.
Re-run doctor and report remaining findings.

## Remove

Offer cleanup for retired harness skills discovered during setup. Identify the
files and show what would be removed before any write. Run `wolven-harness
uninstall` only when the Human requests uninstall and approves its summary.

For requested guided cleanup, inspect shared config, runtime files, scripts,
and ignored paths for remaining harness-owned edits. Propose the exact diff
for each file and apply it only after explicit approval. Preserve client text,
unrelated files, `docs/` and `.specs/`. Leave declined changes untouched.
Verify the retained files and report every approved removal and remaining item.
Offer to remove this guide's own skill folder last when uninstall left it available.
