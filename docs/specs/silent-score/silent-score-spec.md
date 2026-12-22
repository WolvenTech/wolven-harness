---
type: spec
title: Silent score
description: Freezes the removal of harness-score, the native score line and env-file warning in doctor, and what happens to older installs.
status: stable
---

# Silent score spec

**Source:** [Silent score PRD](../../prds/silent-score/silent-score-prd.md). Locked by the code loop; the Human asked for a run with no interruptions.
**Named proof:** `proof-silent-score-spec-obligations`

## Repository grounding

| Surface | Role |
|---|---|
| `src/doctor/index.ts`, `src/doctor/report.ts` | Run checks and print; gain the score line and one finding code |
| `src/setup/{index,harness-score,package-script,summary,render-wolven,package-manager}.ts` | Print, script and scaffold the score today |
| `src/uninstall/discover.ts`, `known-forms.json` | Recognize older score files; keep |
| `harness-init`, `harness-doctor`, `harness-remove` skills, in `templates/` and in-repo | Hold the score phase, the finding table and the legacy cleanup |

## Surface walk

- **In scope:** the surfaces above, this repo's scripts, CI, `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `site/`, and the two score deferrals.
- **Unchanged:** `validate`, `comments`, `skills`, the config schema, `uninstall` behavior, doctor's exit codes, counts and last line.

## Requirements

| ID | Obligation | Named proof |
|---|---|---|
| R1 (AC-1.1) | `setup` writes no score file, adds no score script and prints nothing about scoring, in both layouts. Code left unused is deleted. | `proof-silent-score-setup` — setup tests assert absence |
| R2 (AC-1.2) | `harness-init` has no score step, no gap question, no safety-audit question and no score section in the note. | `proof-silent-score-init` — skill tests assert absence |
| R3 (AC-1.3) | A rerun keeps an existing score file and script. `uninstall` still finds the file. | `proof-silent-score-legacy` — setup and uninstall tests |
| R4 (AC-2.1) | `doctor` prints `score: L<n> <Name> (<pct>%), next: <gap>` immediately before the last line. `, next: …` is left out when nothing is missing. | `proof-silent-score-line` — doctor test |
| R5 (AC-2.2) | Rules and skills are read from the harness home. README, sensors, CI and lockfile are read from the project: `codeRepo` when set, else the open folder. | `proof-silent-score-quiet` — doctor test |
| R6 (AC-2.3) | No score line on a config error or when `git ls-files` fails. Scoring never throws. | `proof-silent-score-none` — doctor test |
| R7 (AC-3.1) | `doctor-secrets` (warn), one per env file git does not ignore, judged by name only. `.env.example` is the only exempt name, as in the shipped secret guard. No file is searched for keys. In the printed path, a run of 20 or more letters, digits, `_` or `-` that holds a digit reads `[redacted]`. A name made only of letters still prints, because `doctor` cannot tell it from an ordinary name; the Human accepted that limit on 2026-12-22. The score and the env-file warning never open a file that is secret-shaped by its own name or its target. | `proof-silent-score-secrets` — doctor tests |
| R8 | No tracked file outside history (`docs/**`, `CHANGELOG.md`, known forms, uninstall and its tests, `harness-remove`) names `harness-score` or `harness:score`, except the guide's one note on older installs' leftovers in `site/commands.md` and the test that asserts the reference file is gone. | `proof-silent-score-grep` — grep |

## The score

Points and level gates follow harness-score 1.12.5 (MIT), written fresh and cut to checks that read files.

| Dimension | Checks (points) |
|---|---|
| Context | entry file present (4); it has 20 or more non-blank lines and 2 or more headings (3); a standing rule exists (4); every rule is at most 500 lines (2); README (1) |
| Skills | a skill exists (4); every skill has a name and description (3); every description is 40 or more characters (2) |
| Hooks | a valid hooks config (4); a hook that can block an action (4); a hook that gives feedback after one (2) |
| Sensors | test runner (6); linter (5); type check (4); formatter (3); test files (2) |
| CI | a pipeline file exists (4) |
| Hygiene | env files ignored (4); lockfile (3) |

| Level | Name | Needs, with every lower level |
|---|---|---|
| L0 | Unharnessed | — |
| L1 | Documented | Context 40% |
| L2 | Guided | Context 60%; Skills or Hooks 30%; Hygiene 50% |
| L3 | Sensing | Sensors 60%; CI 50% |
| L4 | Self-correcting | Hooks 70%; total 80% |

The next gap is the highest-point failing check in the dimension that blocks the next level, or over all dimensions when only the total blocks or the level is L4. The percent is points earned over points possible, rounded down.

The score checks that a pipeline and hooks exist, not what they run. A pipeline is recognised by its file name in the git file list and is never opened. A hook handler is recognised by its fields. An empty or blank script earns nothing. A Makefile target is recognised only when it is alone before the colon, indented by spaces at most, and something follows it: a prerequisite, a variable or a recipe that is not blank. Files over 1 MiB are not read. Env files are looked for in the open folder, the project and the harness home, each file once, and a folder git cannot list is skipped.

A skill is a direct child folder of the skills folder that holds `SKILL.md`. A rule is a markdown file directly in the rules folder. A skill or rule file that exists but cannot be read still counts and fails the metadata or length checks, and an instructions file that cannot be read earns nothing.

There is no drop list. A repo that does not build a dimension sees one line and no failure.

## Nine-dimension landings

| Dimension | Landing |
|---|---|
| validation | n/a: `doctor` flags are unchanged |
| failure modes | R6 |
| idempotency and retry | R3; doctor stays read-only |
| authorization | The score and the env-file warning never open a secret-shaped file |
| concurrency and ordering | R4 fixes the line's place |
| data lifecycle | R3 leaves older files in place |
| external-dependency failure | R1 removes the outside tool; git failure is R6 |
| state transitions | n/a: no stored state |
| observability | R4 and R7 are the only outputs. No frontmatter source text is printed |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|---|---|---|---|---|
| U-contract | The install contract names the score script and the install hint, so removing them needs a superseding record and a deprecation release or a waiver. | Human | Merge | Resolved: the Human confirmed the record (ADR-009) and the waiver on 2026-12-22. ADR-009 is `stable` and supersedes the previous record. |

## Out of scope

- Searching file contents for keys. A dedicated secret scanner does that job.
- Interpreting CI and hook commands. Reading what they run needs shell and pipeline interpreters, and partial ones scored wrongly.
- A `--score` flag, JSON output, a CI threshold, a drop list, and per-check output.

## Acceptance

- [ ] R1 to R8 hold with their named proofs.
- [ ] `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments` and `pnpm docs:build` exit 0.

## ADR

ADR-009 is the superseding contract record, confirmed by the Human on 2026-12-22 (see U-contract).
