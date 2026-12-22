---
type: deferral
title: File-names-only secrets check
description: A secrets check that never reads any file's contents waits until someone objects to doctor scanning MCP config and harness files.
status: deprecated
---

# File-names-only secrets check

**Deferred:** a mode of the `doctor-secrets` check that looks only at file names, so `doctor` opens no MCP config or harness file to look for keys.

**Before:** `wolven-harness doctor` judges env files by name only. It reads MCP config and harness files for key-shaped text, and reports the file and the kind of match, never the value. It never opens an env file or any other secret-shaped file.

**Why not now:** it would lose the part of the check that catches a key pasted into a file the agent loads. No one has yet objected to `doctor` reading those files.

## Revisit when

- [ ] Someone declines to run `doctor`, or asks to remove the check, because it reads MCP config or harness files.
- [ ] A compliance or client rule forbids any tool from reading those files.

Resolved 2026-12-22: the Human dropped the content search, so `doctor-secrets`
looks only at env file names. See
[ADR-009](../../../adrs/adr-009-silent-score-contract.md).
