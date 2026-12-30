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
- `setup` creates only missing paths, and never creates or edits a consumer's `AGENTS.md`. A new install in a consumer repo is quiet, under `.wolven-harness/`, and adds no scripts; a full install does add missing `harness:validate` and `harness:comments` scripts to an existing `package.json`, and it rewrites `packageVersion` in `.wolven-harness.json` on every run. The `comments` base, when `--base` is omitted, is the merge-base with `origin/HEAD`, then `origin/main`, then `main`.
- Architecture claims follow ADR-001 (`docs/adrs/adr-001-claim-path.md`).
- Added comments under `src/`, `test/` and `renderer/` must be `why:`/`hazard:`/`invariant:` (at most 4 lines) or an informative JSDoc comment on the declaration below them, with no narration of what changed and no references outside this repository; `pnpm comments` (`wolven-harness comments`) judges comment lines added since the merge-base with `origin/main` and enforces it.

## Wolven harness

- `.agents/rules/wolven-router.md` — Cynefin routing and approval boundaries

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
| wolven-guide | Inspect setup, explain doctor findings, and guide cleanup. |
| wolven-grilling | Settle open choices with the Human one question at a time. |
| wolven-pr | Create commits and open or update pull requests when asked. |
| wolven-review | Review a pull request against its requirements without merging. |
| wolven-adr | Record durable architecture choices in the repo's ADR format. |
| wolven-wizard | Work through complex decisions and build tickets. |
| wolven-swarm | Implement approved work in parallel with disjoint file ownership and an independent evaluator. |
| wolven-loop | Run the optional workflow through PR and review when the Human asks. |
| create-prd | Turn a confirmed problem into a lean PRD and promote it when explicitly approved. |
| handoff | Save a handoff document to the OS temp directory when asked. |
| journey-map | Build an interactive HTML map when the Human asks for one. |
| pragmatic-guard | Enforce YAGNI and record accepted deferrals with revisit triggers. |
| prototype | Build a throwaway prototype to answer one specific question. |
| qmd | Searches this repo's decisions and docs (ADRs, PRDs, specs, notes, deferrals) with QMD, using structured qmd query, ADRs first. Use before answering any question the repo might already answer, before drafting or changing a PRD, spec, ADR, plan or map, and before using the web. |
| research | Investigate a question using primary sources and record the results. |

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
  **warns** until it is migrated into `docs/adrs/` with the `wolven-adr`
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
