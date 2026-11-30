---
type: spec
title: Secret-path guard, iteration 1 (issue 103 bypass gaps)
description: Delta obligations that close brace-expansion and colon-suffix bypasses and make the guard's hook wiring fail closed, with runtime-observable proof per install mode.
status: deprecated
---

# Secret-path guard, iteration 1 (issue 103 bypass gaps)

**Source:** `docs/prds/archived/secret-path-guard-gaps/secret-path-guard-gaps-prd.md` (status `stable`), plus the review of [PR #104](https://github.com/WolvenTech/wolven-harness/pull/104) at `4cd0167`. Base spec: `docs/specs/archived/secret-path-guard/secret-path-guard-spec.md` (status `stable`). This file holds only the delta obligations; every base obligation R1–R5 stays in force.
**Next:** After the Human approves this spec and moves the PRD to `stable` → `code-plan` → `code-execute`, waves **1 → 2**.
**Named proof (this spec's own structural gate):** `proof-secret-path-guard-it1-spec-obligations`

## Terms

- **Brace alternative:** one word produced by expanding `{a,b}` groups in a shell word or a Glob/Grep pattern, nested groups included. Expansion is capped at 256 alternatives per word.
- **Colon tail:** the text after the last `:` in a shell token, and the text after the first `=` in an assignment-shaped token. `HEAD:.env` has the colon tail `.env`.
- **Fail closed:** when the guard cannot start (no `node` on `PATH`, missing script) or exits with an error, the runtime blocks the tool call. For Claude Code this means the hook command exits `2`; for Cursor it means the hook entry carries `failClosed: true`.
- **Full install / quiet install:** the two `setup` layouts named in `AGENTS.md`. A full install is `layout: 'home'`; the default quiet install is `layout: 'linked'` under `.wolven-harness/`.

## Review findings carried into this iteration

| Finding (PR #104 review) | Severity | Where it lands |
|---|---|---|
| State Claude Code coverage in the default quiet install and the full install; the quiet-install test asserts no `.claude/settings.json` | blocking | R3.1, R3.2, R3.4: the full install wires hooks from `setup`, the quiet install from `harness-init` as ignored local files; both become fail-closed (Human, 2026-11-30, revised during execution) |
| AC-3.1/AC-3.2 check config shape only; acceptance must show the runtime blocks the call when the guard cannot start or fails | blocking | R3.2, R3.3 |
| Open question on the 256 cap contradicts AC-1.3 | nit | R1.3 freezes "deny the whole tool call"; the PRD open question is closed by this spec |

| Found during execution: a symlinked entry path skipped the guard and exited 0 (allow) | blocking | R3.6 (Human, 2026-11-30) |

## Repository grounding

| Surface | Present today | Role for this iteration |
|---------|----------------|----------------------------|
| `templates/.agents/hooks/secret-paths.mjs` (`isSecretPath`, `commandTouchesSecret`) | yes | Gains brace expansion and colon-tail checks |
| `templates/.agents/hooks/secret-path-guard.mjs` (`decide`, `namesSecret`, `DENY_EXIT = 2`) | yes | Glob checks `pattern` only today; Grep `path`/`glob` fields gain the same classification. Unhandled errors must exit `2` |
| `src/setup/runtimes.ts` (`cursorHooks`, `claudeSettingsJson`) | yes | Emits `node <script>` with no `failClosed` and no `|| exit 2` today |
| `templates/.agents/hooks/README.md` | yes | Manual wiring snippets; must match generated config |
| `test/secret-path-guard.test.ts` | yes | Pattern and spawn tests; gains issue 103 fixtures |
| `test/setup-hook-wiring.test.ts` | yes | Full-install (`layout: 'home'`) wiring tests, including "the wired guard command denies a secret read" |
| `test/setup-quiet-install.test.ts` (`proof-quiet-install-setup-default`) | yes | Asserts the quiet install writes no `.claude/settings.json` |
| `templates/.agents/skills/harness-init/references/layout.md` (`### Claude Code hooks`, `### Cursor hooks`) and its `.agents/skills/` copy | yes | The quiet install's guard wiring, written by harness-init as ignored local files; gains fail-closed forms |
| `src/setup/runtimes.ts` `quietGeneratedFiles` | yes | Renders the quiet Cursor `hooks.json` through `cursorHooks`; doctor and uninstall read it |

## Surface walk

- **In scope:** the three files under `templates/.agents/hooks/`; `src/setup/runtimes.ts` hook config strings; the two hook blocks in `harness-init/references/layout.md` (template and home copy); `known-forms.json`; `test/secret-path-guard.test.ts`; `test/setup-hook-wiring.test.ts`; `test/harness-init-layout.test.ts`.
- **Out of mutate scope (unchanged):** `src/setup/apply.ts` and the skip-if-exists rule; `src/doctor/**` and harness-score; `templates/.agents/rules/secrets.md` and the deny message text; hook wiring for runtimes other than Cursor and Claude Code; `package.json` dependencies.

## Waves

```mermaid
flowchart TD
  A[Wave 1: brace + colon-tail matching, Grep fields, guard error exit, unit and spawn tests] --> G1{pnpm build && pnpm test && pnpm lint && node dist/cli.js validate}
  G1 -->|abort| X[Stop — fix before continuing]
  G1 -->|pass| B[Wave 2: fail-closed wiring in setup + README, runtime-failure tests per install mode]
  B --> G2{same gate}
  G2 -->|abort| X
  G2 -->|pass| C[Ready for code-review]
```

A failed gate aborts before the next wave.

## Requirements (obligation ↔ proof)

### R1 — Brace expansion (PRD US-1)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | `cat {.env,README.md}` and `cat {x.pem,y}` are denied when the guard is spawned with a Bash payload on stdin. | `proof-sp-it1-brace-shell-deny` | `pnpm test`, spawn case |
| R1.2 | A Glob `pattern` or a Grep `path`/`glob` of `*.{pem,key}` is denied. | `proof-sp-it1-brace-glob-grep-deny` | `pnpm test`, spawn case |
| R1.3 | A word whose expansion exceeds 256 alternatives makes the guard deny the whole tool call. | `proof-sp-it1-brace-cap-deny` | `pnpm test` with a nested-brace fixture |
| R1.4 | `ls docs/{adrs,runbooks}`, Glob `*.{md,mjs}` and `awk '{print $1}' file` are allowed. | `proof-sp-it1-brace-safe-allow` | `pnpm test` |

### R2 — Colon tails (PRD US-2)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | `git show HEAD:.env` and `scp prod:.env /dev/stdout` are denied. | `proof-sp-it1-colon-deny` | `pnpm test`, spawn case |
| R2.2 | `git show HEAD:README.md` and `FOO=bar.txt cmd` are allowed. | `proof-sp-it1-colon-allow` | `pnpm test` |

### R3 — Fail closed at the runtime (PRD US-3, review blockers)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R3.1 | The Cursor hook config, written by `setup` in a full install and by `harness-init` in a quiet install (R3.4), is a `.cursor/hooks.json` whose `beforeReadFile` and `beforeShellExecution` entries both carry `"failClosed": true`. Because Cursor then reads empty stdout as a failure, the guard prints `{"permission":"allow"}` on allow (`proof-sp-it1-cursor-allow-output`). Cursor's runtime behavior is checked by hand: a normal read is allowed, and with the guard script renamed, a read is blocked; and the result is recorded in the PR's Manual test section. | `proof-sp-it1-cursor-failclosed` | `test/setup-hook-wiring.test.ts`, JSON inspect; manual check in the PR |
| R3.2 | The Claude Code hook config, written by `setup` in a full install and by `harness-init` in a quiet install (R3.4), has a `PreToolUse` command that, run through `sh -c` with Claude Code's payload on stdin, exits `2` when (a) `node` is absent from `PATH` and (b) the guard script is missing. Exit `2` is the code Claude Code treats as a block. | `proof-sp-it1-claude-unavailable-blocks` | `pnpm test`: run the generated command string with a stripped `PATH` and with the script removed; assert exit `2` |
| R3.3 | When the guard throws an unhandled error after start, it exits `2`, not `1`, so the Claude command blocks without relying on `|| exit 2` alone. | `proof-sp-it1-guard-error-blocks` | `pnpm test`: spawn the guard with a forced error; assert exit `2` |
| R3.4 | The quiet install keeps its existing wiring: `setup` writes nothing at the root, and `harness-init` writes the ignored `.claude/settings.local.json` and `.cursor/hooks.json` that run `.wolven-harness/.agents/hooks/secret-path-guard.mjs` (`harness-init/references/layout.md`, `quietGeneratedFiles`). Both blocks become fail-closed: the Cursor block renders through the shared `cursorHooks` with `"failClosed": true`, and the Claude `PreToolUse` command gains `\|\| exit 2`. The layout.md blocks equal what the code renders. | `proof-sp-it1-quiet-install-hooks` | `test/harness-init-layout.test.ts`: Cursor block equals `quietGeneratedFiles`; the Claude guard command in layout.md, run via `sh -c` with no `node` on `PATH`, exits `2` |
| R3.5 | The Cursor and Claude Code snippets in `templates/.agents/hooks/README.md` are byte-equal to the generated config, so a manual wiring gets the same fail-closed semantics. | `proof-sp-it1-readme-parity` | `pnpm test` comparing README code blocks with `runtimes.ts` output |
| R3.6 | The guard runs its decision when invoked through a path that contains a symlink: the entry check compares real paths, so a symlinked path never exits 0 without deciding. | `proof-sp-it1-symlink-entry` | `pnpm test`: spawn the guard through a symlinked hooks folder on a `.env` read; assert exit `2` |

### R4 — Regression floor (PRD US-4)

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R4.1 | Base-spec tests (`.env.example` allow, non-secret globs, shell forms) still pass; no new runtime dependency. | `proof-sp-it1-regression-floor` | `pnpm test`, `pnpm lint`, `node dist/cli.js validate` |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | R1.1–R2.2 classify every brace alternative and colon tail. |
| failure modes | obligation ↔ proof | R3.2 (guard cannot start), R3.3 (guard crashes) and R3.6 (symlinked entry path) all block; R1.3 denies past the cap. |
| idempotency and retry | n/a | Unchanged surface: skip-if-exists in `src/setup/apply.ts`; a re-run does not rewrite existing hook config. R3.5 covers manual upgrades. |
| authorization | obligation ↔ proof | R3.1–R3.3: no path where a guard failure lets the tool run in a full install. |
| concurrency and ordering | n/a | Unchanged surface: the `setup` sequence in `src/setup/index.ts`; the guard is stateless per call. |
| data lifecycle | n/a | Unchanged surface: the guard reads the payload and persists nothing. |
| external-dependency failure | obligation ↔ proof | R3.2: `node` missing blocks. Cursor's `failClosed` cannot run in CI, so R3.1 adds a manual check recorded in the PR. |
| state transitions | obligation ↔ proof | R3.1, R3.2, R3.4: the full install goes from no hook config to fail-closed config on its first `setup`; the quiet install does so when `harness-init` writes its local files. A re-run skips existing files. |
| observability | n/a | Unchanged surface: deny message copy in `secret-path-guard.mjs`. |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|
| `U-quiet-install-hooks` | Whether the default quiet install wires the guard hooks | Human | — | **Settled 2026-11-30:** it already does, through `harness-init`; this iteration makes that wiring fail-closed and adds no root files from `setup` (R3.4) |
| `U-cursor-runtime-proof` | How to prove Cursor's `failClosed` blocks at runtime | Human | — | **Settled 2026-11-30:** config-shape test plus a manual check in the PR (R3.1) |
| `U-prd-stable` | The source PRD is `draft` | Human | Blocks `code-plan` | PRD edited to match; moves to `stable` only on the Human's explicit approval |

## Out of scope

- Merging the guard into an existing `.cursor/hooks.json` or `.claude/settings.json`.
- Hook wiring for runtimes other than Cursor and Claude Code.
- `setup` writing root hook config in a quiet install; `harness-init` stays its only writer.
- Doctor or harness-score checks, pre-commit scanning, pattern overrides.

## Pragmatic-guard refuses

- Refuse a shell parser dependency; brace and colon handling stay in `secret-paths.mjs` on Node built-ins.
- Refuse a configurable expansion cap; 256 is fixed.
- Refuse a doctor prompt that upgrades existing hook config; README parity (R3.5) covers it.

## Acceptance

### Wave 1

- [ ] Brace shell, Glob and Grep forms deny; cap denies; safe forms allow (R1.1–R1.4: `proof-sp-it1-brace-shell-deny`, `proof-sp-it1-brace-glob-grep-deny`, `proof-sp-it1-brace-cap-deny`, `proof-sp-it1-brace-safe-allow`)
- [ ] Colon tails deny secrets and allow safe paths (R2.1–R2.2: `proof-sp-it1-colon-deny`, `proof-sp-it1-colon-allow`)
- [ ] Guard exits `2` on an unhandled error (R3.3: `proof-sp-it1-guard-error-blocks`)

### Wave 2

- [ ] Cursor hook entries carry `failClosed: true` in both modes, and the manual check is recorded in the PR (R3.1: `proof-sp-it1-cursor-failclosed`)
- [ ] The generated Claude command exits `2` with no `node` and with no script (R3.2: `proof-sp-it1-claude-unavailable-blocks`)
- [ ] Quiet-install hook blocks in `layout.md` are fail-closed and match the rendered config (R3.4: `proof-sp-it1-quiet-install-hooks`)
- [ ] README snippets equal generated config (R3.5: `proof-sp-it1-readme-parity`)
- [ ] The guard decides when run through a symlinked path (R3.6: `proof-sp-it1-symlink-entry`)
- [ ] Regression floor green (R4.1: `proof-sp-it1-regression-floor`)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Integrity | `pnpm build && node dist/cli.js validate` | End of each wave | exit 0 | Fix; do not proceed |
| Test suite | `pnpm test` | End of each wave | exit 0 | Fix failing tests |
| Lint | `pnpm lint` | End of each wave | exit 0 | Biome fix |
| Comments | `pnpm comments` | End of wave 2 | exit 0 | Rewrite added comments |
| Spec obligations | `proof-secret-path-guard-it1-spec-obligations`: each acceptance box names its R-row proofs, no proof serves two obligations, all nine landings present, each `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Editing the PRD's acceptance text | `create-prd` revision on PR #104 (`U-prd-stable`) |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed this iteration. Fail-closed wiring and in-module matching extend the base spec's choices; no new dependency or convention.
