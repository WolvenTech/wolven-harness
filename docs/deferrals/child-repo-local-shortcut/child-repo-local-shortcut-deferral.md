---
type: deferral
title: Machine-local child repository shortcut to a parent harness
description: Deferring machine-local child repo shortcuts until parent-folder multi-repo workflows prove insufficient and a clean, non-colliding wiring mechanism is validated.
status: stable
---

# Machine-local child repository shortcut to a parent harness

**Deferred:** creating a machine-local shortcut inside child repositories so opening an agent directly inside a child repo points to a parent harness without modifying the child repository's git history.

**Why:** during the 2026-12-29 `pragmatic-guard` audit, this scored Need 5/10 vs Complexity 9/10. Implementing it requires managing `.git/info/exclude` plus per-runtime local links or rules across child repositories (Cursor, Codex, and Antigravity lack a native `.local.md` mechanism), collides when a child repository already versions `.agents/` or `.cursor/`, and is untested in any runtime.

**Today:** opening the agent at the parent folder already covers the multi-repository workflow for 0.6 without writing into child repositories.

## Triggers

- [ ] Opening an agent directly inside a child repository causes recurring friction in real daily use despite parent-folder support.
- [ ] A clean machine-local wiring mechanism is validated in at least one primary runtime without colliding with tracked `.agents/` or `.cursor/` directories in child repositories.

## Non-goals while deferred

- No writes to child `.git/info/exclude`.
- No local symlink or rule injection inside child repositories during `setup` or `uninstall`.
