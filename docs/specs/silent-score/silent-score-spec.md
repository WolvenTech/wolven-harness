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
| R5 (AC-2.2) | Rules and skills are read from the harness home. README, sensors, CI and lockfile are read from the project: `codeRepo` when set, else the open folder. Hook files are read from the open folder, and instruction files from the open folder and the harness home. | `proof-silent-score-quiet` — doctor test |
| R6 (AC-2.3) | No score line on a config error or when `git ls-files` fails in the project. Scoring never throws. | `proof-silent-score-none` — doctor test |
| R7 (AC-3.1) | `doctor-secrets` (warn), one per env file git does not ignore, judged by name only: `.env` or `.env.*`, in any case. `.env.example` is the only exempt name, as in the shipped secret guard. No file is searched for keys. In the printed path, the ending of the file name shows only when it is one or two plain words of up to 15 letters, `_` or `-`, such as `.env.development.local`; any other ending reads `[redacted]`. A folder name of 20 or more characters that holds a digit reads `[redacted]`, and control, format and line-separator characters read `?`. A shorter folder name or one made only of letters still prints, because `doctor` cannot tell it from an ordinary name; the Human accepted that limit on 2026-12-22. The score and the env-file warning never open a file whose own path, any link in its own chain, or resolved path is secret-shaped. | `proof-silent-score-secrets` — doctor tests |
| R8 | No tracked file outside history (`docs/**`, `CHANGELOG.md`, known forms, uninstall and its tests, `harness-remove`) names `harness-score` or `harness:score`, except the guide's one note on older installs' leftovers in `site/commands.md` and the test that asserts the reference file is gone. | `proof-silent-score-grep` — grep |

## The score

Points and level gates follow harness-score 1.12.5 (MIT), written fresh and cut to checks that read files. The score is a rough guide from simple file signals. It does not prove that a tool, hook or pipeline works, and it can be fooled.

### Known limits

- Hooks are read only from `.claude/settings.json`, `.claude/settings.local.json` and `.cursor/hooks.json`. The hook files of Codex and other runtimes are not read.
- A handler under any event name counts as a hook handler, also when hooks are switched off. It counts only with the field its type needs. Blocking and feedback event names are the ones listed in `src/setup/runtimes.ts`.
- Instruction files are `AGENTS.md`, `CLAUDE.local.md` and each runtime's entry file in `src/setup/runtimes.ts`, plus `AGENTS.md` in the harness home.
- A heading is a line that starts with 1 to 6 `#` and then white space or a line break, also inside a code fence. Underlined headings are not counted.
- A pipeline is recognised only by these names at the top of the project: `.github/workflows/*.yml` or `*.yaml`, `.gitlab-ci.yml`, `.circleci/config.yml`, `bitbucket-pipelines.yml`, `azure-pipelines.yml` or `.yaml`, `Jenkinsfile`. It is never opened, and what it runs is not read.
- A tool is recognised only by the script names, dependency names, configuration keys, `pyproject.toml` tool tables and file names in `src/doctor/score.ts`. A script or dependency needs a nonblank string, the `prettier` key a nonblank string or an object, and a script that holds `no test specified` earns nothing.
- A Makefile target is read only from `Makefile` at the top of the project. It counts by name when it is alone before the colon and indented by spaces at most, also when it does nothing.
- Project files are the ones git lists, without vendored, built and runtime folders and the harness home. `package.json`, `pyproject.toml` and `Makefile` are read from disk at the top of the project.
- Files over 1 MiB are not read. The size is checked once, before reading.
- Env files are those git lists in the open folder, the project and the harness home, each file once. A file whose name is not valid UTF-8, which only some systems allow, is missed. A folder git cannot list is skipped, and the files of a repository nested inside one of them are not seen.
- Secret-shaped names, in any case, are `.env*` (`.env.example` included), `.npmrc`, `.netrc`, `id_rsa*`, `id_ed25519*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.keystore`, and any path through a `.ssh`, `.aws` or `.config/gcloud` folder. A linked folder is judged by its own path and where it resolves, not by the links in between.

### Checks and levels

| Dimension | Checks (points) |
|---|---|
| Context | at least one instructions file (4); one has 20 or more non-blank lines and 2 or more heading lines (3); at least one rule (4); there is a rule, and every rule is read and is at most 500 lines (2); README at the top of the project (1) |
| Skills | at least one skill (4); there is a skill, and every one has a name and description that are not blank (3); there is a skill, and every description is 40 or more characters, outer spaces aside (2) |
| Hooks | at least one hook handler (4); a handler under a blocking event (4); a handler under a feedback event (2) |
| Sensors | test runner signal (6); linter signal (5); type check signal (4); formatter signal (3); test file name (2) |
| CI | a file with a recognised pipeline name (4) |
| Hygiene | no env file that git does not ignore (4); a lockfile name (3) |

| Level | Name | Needs, with every lower level |
|---|---|---|
| L0 | Unharnessed | — |
| L1 | Documented | Context 40% |
| L2 | Guided | Context 60%; Skills or Hooks 30%; Hygiene 50% |
| L3 | Sensing | Sensors 60%; CI 50% |
| L4 | Self-correcting | Hooks 70%; total 80% |

The next gap is the highest-point failing check in the dimensions of the next level's unmet needs, or over all dimensions when only the total blocks or the level is L4. A tie goes to the check listed first. The percent is points earned over points possible, rounded down.

A skill is a direct child folder of the skills folder that holds a `SKILL.md` that is not a folder. A rule is an entry named `*.md` directly in the rules folder that is not a folder. A file cannot be read when it is over 1 MiB, holds a NUL byte, is secret-shaped or fails to open. Such a skill or rule file still counts and fails the metadata or length checks, and such an instructions file earns nothing.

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
- Interpreting CI commands, hook commands and Makefile recipes. Reading what they run needs shell, pipeline and make interpreters, and partial ones scored wrongly.
- Exact scores for odd inputs. The line is a rough guide that changes no finding and no exit code, so more parsing costs more than it gives. The Human confirmed this on 2026-12-22.
- A `--score` flag, JSON output, a CI threshold, a drop list, and per-check output.

## Acceptance

- [ ] R1 to R8 hold with their named proofs.
- [ ] `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments` and `pnpm docs:build` exit 0.

## ADR

ADR-009 is the superseding contract record, confirmed by the Human on 2026-12-22 (see U-contract).
