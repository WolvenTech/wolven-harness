# AGENTS.md — wolven-harness (package repo)

Dev entry for agents working in this repository, which builds and publishes `@wolven-tech/harness`.

## Build, test, validate

```
pnpm install
pnpm build      # tsc -p tsconfig.json -> dist/
pnpm test       # tsx --test "test/**/*.test.ts"
pnpm lint       # biome check: lint and format src/, test/ and the site config
pnpm validate   # node dist/cli.js validate — run after `pnpm build`
pnpm score      # harness-score --min-level 3, with drops in .harness-score.json
```

`pnpm install` runs `prepare`, which installs simple-git-hooks: pre-commit refuses the default branch, then runs `biome check --staged`; pre-push refuses a push to the default branch.

## Layout

- `src/` — CLI source (`cli.ts`, `setup/`, `validate/`, `comments/`); `pnpm build` compiles it to `dist/`.
- `templates/` — files `setup` copies into a consumer repo.
- `renderer/` — the one source of the canvas renderer files; `pnpm sync:renderer` copies each skill only the files its manifest in `renderer/sync.mjs` lists, into `templates/.agents/skills/<skill>/renderer/` and `.agents/skills/<skill>/renderer/`, and `test/renderer-copies.test.ts` fails on any drift. Outside `"files"`, so it does not ship; edit here, never in a copy.
- `test/` — `node:test` suites, run in-process against `src/` via `tsx` (no build required).
- `CONTRIBUTING.md` — contributor entry point: requirements, the local gate, and the PR rules.
- `assets/` — the Wolven marks the `README.md` header embeds; outside `"files"`, so they do not ship.
- `site/` — the VitePress source for the GitHub Pages guide; `pnpm docs:build` builds it, and `.github/workflows/pages.yml` deploys it from the latest release's tag after a manual `Release` run succeeds, never from unreleased `main`, so the repo's Pages source must be set to GitHub Actions.

## Rules

- Runtime dependencies: `yaml` and `@clack/prompts` (the `setup` prompts and progress UI, `src/setup/ui.ts`) only. Adding another runtime dependency is a decision, not a default.
- `setup` creates only missing paths, and never creates or edits a consumer's `AGENTS.md`. A new install in a consumer repo is quiet, under `.wolven-harness/`, and adds no scripts; a full install does add missing `harness:validate`, `harness:comments` and `harness:score` scripts to an existing `package.json` (never a dependency; it prints the `harness-score` install command instead), and it rewrites `packageVersion` in `.wolven-harness.json` on every run. The `comments` base, when `--base` is omitted, is the merge-base with `origin/HEAD`, then `origin/main`, then `main`.
- Architecture claims follow ADR-001 (`docs/adrs/adr-001-claim-path.md`).
- Added comments under `src/`, `test/` and `renderer/` must be `why:`/`hazard:`/`invariant:` (at most 4 lines) or an informative JSDoc comment on the declaration below them, with no narration of what changed and no references outside this repository; `pnpm comments` (`wolven-harness comments`) judges comment lines added since the merge-base with `origin/main` and enforces it.

## Wolven harness

| Where | What lives there |
| --- | --- |
| `.agents/skills/` | Agent skills, one folder per skill, each with a `SKILL.md` |
| `.agents/rules/` | Standing rules the harness wires into each runtime |
| `.agents/hooks/` | Hook scripts and wiring (placeholder until the project needs one) |
| `docs/adrs/` | Architecture decision records (profile ADRs), flat: `adr-NNN-<slug>.md` |
| `docs/prds/<slug>/` | Product requirement docs: `docs/prds/<slug>/<slug>-prd.md` |
| `docs/specs/<slug>/` | Active specs: `<slug>-spec.md`, optional `<slug>-plan.md`, and review-fix `<slug>-iteration-<N>-{spec,plan}.md` |
| `docs/notes/<slug>/` | Research notes: `docs/notes/<slug>/<slug>-note.md` |
| `docs/deferrals/<slug>/` | Deferred scope with revisit triggers: `docs/deferrals/<slug>/<slug>-deferral.md` |
| `docs/WRITING-PROFILE.md` | The four rules every `docs/**` markdown file follows |

Every doc-folder except `docs/adrs/` follows `docs/<folder>/<slug>/<slug>-<type>.md`.

### Before you answer from memory

Search this repo's knowledge before answering from memory or the web. ADRs are
the decisions you may depend on — search them first, then widen:

```
qmd query -c adrs "<question>"
qmd query "<question>"
```

### Skills

| Skill | Description |
| --- | --- |
| wolven-guide | Guides Wolven Harness setup, diagnosis, updates, cleanup, optional skill selection, and ADR audits. |
| wolven-grilling | Interviews relentlessly about a plan, decision, or idea, one question at a time, until every open branch is settled. Use when a plan still has open choices to settle with the Human before acting, or when the Human asks to be grilled. |
| wolven-pr | Creates scoped local commits and, with separate push confirmation, opens or amends pull requests with verified evidence. |
| wolven-review | Reviews a pull request against linked requirements and the current head, with grounded findings, CI and unresolved-thread evidence. |
| wolven-adr | Proactively records durable architecture tradeoffs, using the repository's existing ADR format and managing promotion and supersession. |
| wolven-wizard | Charts a decision that is too big to settle in one session as a map of tickets under docs/maps/, works ready tickets through the right skills, and hands the settled decisions to a PRD or spec. Use when the Human asks to chart, map or work through a large unknown, to pick up the next ticket on a map, or accepts a one-line offer of a map. |
| wolven-swarm | Executes an authorized Lean plan with parallel builders on disjoint files, one fresh evaluator, and one fix pass. |
| wolven-loop | Runs an explicitly requested change through the 0.6 router, PR publication, and review until the pull request is ready. |
| create-prd | Grills a problem to one confirmed statement, challenges its key terms against local docs, drafts a lean PRD with user stories and Given/When/Then acceptance, and moves it from draft to stable only on explicit approval. Use when a rough ask, issue, or notes need to become a PRD. |
| handoff | Save a handoff document to the OS temp directory so a fresh session can pick up the work — ask-only, never invoked automatically |
| journey-map | Draws a flow, a set of options, or a user journey as one interactive HTML page built from a JSON map tree, so the Human can walk it, answer it and send feedback back. Use when the Human asks for a journey map, a flow diagram to click through, or a decision map, or accepts a one-line offer of one. |
| pragmatic-guard | Enforces strict YAGNI — challenges over-build, refuses additions without a present need, and records deferrals with revisit triggers under docs/deferrals/. Use when adding features, abstractions, dependencies, or "we might need" work. |
| prototype | Build a throwaway prototype that answers one question — a runnable program for logic and state, or a few switchable variations for UI — then discard or promote it deliberately |
| qmd | Searches this repo's decisions and docs (ADRs, PRDs, specs, notes, deferrals) with QMD, using structured qmd query, ADRs first. Use before answering any question the repo might already answer, before drafting or changing a PRD, spec, ADR, plan or map, and before using the web. |
| research | Investigates a question against primary sources, cites every claim, and lands the answer as a note in the repository; refuses secondary-only summaries. Use when a question about a tool, API, library, spec, or standard needs an answer backed by evidence rather than memory. |

### Standing rules

- `.agents/rules/qmd-first.md` — QMD before web, ADRs first
- `.agents/rules/yagni-strict.md` — strict YAGNI; deferrals under `docs/deferrals/` only
- `.agents/rules/comments.md` — comment style for added lines; run `harness:comments` before handing work back
- `.agents/rules/project-skill-precedence.md` — before using a skill, check `.agents/skills/<name>/SKILL.md` and `.claude/skills/<name>/SKILL.md`; follow an available project copy, use the user-level copy only when neither exists, and resolve relative references from the selected skill directory

### Harness score

`harness:score` rates this repo's agent harness from its files alone, from L0
to L4. Checks the repo chooses not to build are dropped in
`.harness-score.json`, and every drop shows in the report.

### Architecture claims

Referencing an ADR as `ADR-NNN` or `adr-NNN-<slug>` anywhere in a tracked file
is a claim, not decoration. Each claim must resolve to exactly one **`stable`**
profile ADR under `docs/adrs/`:

- No matching profile ADR and no live legacy ADR — the claim **fails**, unless exactly one archived legacy ADR has that number, which **warns**.
- A **legacy** ADR (an ADR-shaped file outside `docs/adrs/`) — the claim
  **warns** until it is migrated into `docs/adrs/` via the `harness-init`
  skill.
- A `draft` or `deprecated` profile ADR, or more than one match — the claim
  **fails**.

This repo records its own architecture decisions as profile ADRs, starting
from `ADR-000` (see `docs/adrs/adr-000-record-architecture-decisions.md`).

### Validate

```
pnpm harness:validate
wolven-harness validate
```

Run validate after any change to `.agents/**` or `docs/**` — it enforces the
writing profile (`docs/WRITING-PROFILE.md`) and the architecture-claims rule
above.
