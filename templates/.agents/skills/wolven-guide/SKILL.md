---
name: wolven-guide
description: Guides Wolven Harness setup, upgrades, diagnostics, removal, optional skill selection, and ADR audits.
---

# Wolven Guide

Inspect the repository location, existing harness config and home, runtime
load paths, and ADR directories. Use the installed CLI's help to check which
commands and options this version supports.

## Install or update

1. Explain where setup will run and which runtimes require wiring. Run
   `wolven-harness setup` with the supported options for that location.
   Let setup present the exact managed AGENTS.md block and its single
   confirmation. Preserve project text outside the managed block.
2. For an update, use the project's existing package manager and install
   method to select the requested harness version. Rerun setup. On a 0.4
   or 0.5 installation, surface setup's legacy cleanup offer. Use the
   CLI's ownership detection to identify retired files and preserve modified
   or unowned files. Keep docs in place.
3. Review setup's results for optional network steps that need a retry.
   When QMD is available, check that the project is indexed. Otherwise use
   direct ADR reads and relay setup's install hint. For Codex, mention the
   one-time `/hooks` trust confirmation for `.codex/hooks.json`.

## Choose skills

Explain the default skills and catalogue choices against the actual work.
Offer `wolven-loop` for an explicitly requested run from a new ask to a
reviewed PR. Use `wolven-harness skills --help` and target the selected skill,
runtime, and project scope. Use existing project and vendor skills in place.

## Diagnose and repair

Run `wolven-harness doctor` against the installed project. Inspect the
reported paths and distinguish missing managed wiring from project-owned
edits. Use setup to repair managed wiring. Show a diff and obtain approval
before replacing an edited shared file. Rerun doctor and
`wolven-harness validate` and report any remaining findings.

## Remove

On an explicit removal request, run `wolven-harness uninstall` with the
target directory and let it list the detected installation before confirming
removal. Preserve all documentation, shared files, and customized or unowned
skills. If the Human requests deeper cleanup, inspect remaining AGENTS.md
blocks, ignore entries, scripts, hooks, and runtime links. Show the exact
residual edits and obtain approval before each shared-file edit or deletion.
Check that authored documentation stayed intact.

## Optional ADR audit

When requested, locate existing ADRs using QMD or direct reads. Report
conflicting or superseded decisions, broken claims, and gaps where a durable
tradeoff should be recorded. Keep ADRs in place and follow their local
format. Route new records or status changes through `wolven-adr`, with
Human confirmation of the decision.
