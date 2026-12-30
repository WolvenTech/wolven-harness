---
type: deferral
title: Custom 0.6 wiring and acceptance tests for secondary runtimes
description: Deferring custom 0.6 automatic wiring and clean-session acceptance tests for opencode, amp, copilot, gemini, and kiro while active testing focuses on primary runtimes.
status: stable
---

# Custom 0.6 wiring and acceptance tests for secondary runtimes

**Deferred:** custom 0.6 automatic wiring and clean-session acceptance tests for the five secondary registered runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`).

**Why:** during the 2026-12-29 `pragmatic-guard` audit for 0.6.0, this scored Need 4/10 vs Complexity 9/10. Active usage and testing focus on the four primary runtimes (Claude Code, Cursor, Codex, Antigravity), making custom per-runtime wiring and clean-session acceptance harnesses for all five secondary runtimes premature for 0.6.0.

**Today:** the five secondary runtimes remain supported via the marked `AGENTS.md` fallback block without new runtime-specific 0.6 wiring or clean-session acceptance harnesses.

## Triggers

- [ ] Active daily use or a concrete bug report arrives for one of the five secondary runtimes (`opencode`, `amp`, `copilot`, `gemini`, `kiro`).
- [ ] The `AGENTS.md` fallback block proves insufficient to trigger the 0.6 method in a secondary runtime that a user actively relies on.

## Non-goals while deferred

- No new runtime-specific rule or hook generators or clean-session acceptance test runs for `opencode`, `amp`, `copilot`, `gemini`, or `kiro` in 0.6.0.
