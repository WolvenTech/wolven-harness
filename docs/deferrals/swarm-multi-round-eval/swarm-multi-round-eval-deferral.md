---
type: deferral
title: Multi-round evaluation and plateau detection for wolven-swarm
description: Deferring multi-round fix/re-evaluation loops and plateau detection in wolven-swarm until v1 single-pass execution shows recoverable failures in practice.
status: stable
---

# Multi-round evaluation and plateau detection for wolven-swarm

**Deferred:** a multi-round fix and re-evaluation loop (up to 3 rounds) and plateau detection ("stop when a round improves nothing") for `wolven-swarm`.

**Why:** during the 2026-12-29 `pragmatic-guard` audit for 0.6.0, this scored Need 6/10 vs Complexity 7/10. Shipping a leaner v1 first reduces orchestration surface area and token cost while establishing whether a single fix pass is sufficient in practice.

**Today:** `wolven-swarm` v1 in 0.6 ships leaner: plan with evals, parallel builders on disjoint files (starts immediately up to 10 agents, asks above 10), one fresh evaluator, and one fix pass — before adding multi-round orchestration and plateau heuristics.

## Triggers

- [ ] A real benchmark comparing `tlc-spec-lean` and `wolven-swarm` v1 shows that a single fix pass leaves recoverable failures often enough to justify multi-round token cost and complexity.
- [ ] Repeated manual re-runs of `wolven-swarm` are needed on the same task due to evaluator findings after the first fix pass.

## Non-goals while deferred

- No multi-round cap state machine or plateau-detection rubric in `wolven-swarm` v1.
