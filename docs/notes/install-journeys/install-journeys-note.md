---
type: note
title: Install journeys for harness 0.6
description: Three install scenarios across three install locations, what setup 0.4.1 does in each today, and a lowest-friction proposal to walk as a map.
status: draft
---

# Install journeys for harness 0.6

## Question

What is the least a person should have to do to install the harness, in each place it can live and each state a repository can be in?

## The proposal

One command, one ok, nothing to run afterwards. `setup` detects the location, the repositories, the decision records, the agent files and the coding agents, shows one summary, and does everything after one ok. The agent asks only when a choice belongs to the person, and only when work reaches it.

Walk `install-journeys-map.html` (built from `install-journeys-map.json`), then paste back its "Copy for agent" text. The map is in Portuguese for the person who walks it. Its recommended options are proposals, not decisions.

## What happens today

Observed on 2026-12-28 by running `setup` 0.4.1 in throwaway folders.

| Case | Result |
| --- | --- |
| Repository with ADRs in three common shapes (four-digit, three-digit outside `docs/adrs/`, three-digit without the `adr-` prefix) | Quiet install. `validate` printed `ok` and named none of them. |
| Repository with a loose decision note, its own `adr` skill, `.cursorrules` and `CLAUDE.md` | Quiet install. `setup` and `validate` named no conflict. |
| Empty repository | Quiet install. `doctor` failed on the missing search index. |
| Plain folder above one repository | Core skills only. `doctor` reported 10 errors before `harness-init` ran. |
| Git folder above two repositories with their own ADRs, `AGENTS.md` and skills | Quiet install inside the parent. No child repository was detected. |

One QMD index in the parent folder found ADRs in both child repositories, although the parent's git ignores them. Only keyword search was tested.

## Conflicts to settle before a spec

- `setup` never edits a consumer's `AGENTS.md`. A single ok that also connects the agent needs that rule to change.
- The layout step never writes under the code repository. ADRs versioned in each code repository need an exception.
- `docs/deferrals/multi-repo-install/multi-repo-install-deferral.md` defers a repository registry. Detecting child repositories needs no registry, but the deferral should be revisited.
- The earlier “Make the quiet install the default at a repository root” decision governed the default install during this audit. Its successor, ADR-008, records the 0.6 changes.

## Limits

- `mood` values are the author's estimates of the proposed flow on the map's −2 to +2 scale. No one was interviewed.
- How each coding agent loads parent and child files comes from `docs/notes/runtime-instruction-loading/runtime-instruction-loading-note.md`, not from a new test.
- The local pointer for child repositories is an idea and has not been tried.
