---
type: spec
title: QMD skill trigger and structured query guidance
description: Freeze the proactive QMD skill description, the QMD-first skill-load directive and worked structured query example, append-only known-forms regeneration, and contract/drift tests for Issue #105.
status: deprecated
---

# QMD skill trigger and structured query guidance

**Source:** `docs/prds/archived/qmd-skill-trigger/qmd-skill-trigger-prd.md` (status `deprecated`)
**Next:** After the Human approves → `code-plan` → `code-execute`, wave **1**
**Named proof (this spec's own structural gate):** `proof-qmd-skill-trigger-spec-obligations`

## Repository grounding

| Surface | Present today | Role for this initiative |
|---------|----------------|----------------------------|
| `templates/.agents/skills/qmd/SKILL.md` | yes | Packaged QMD skill template; frontmatter `description` currently waits for explicit user note-search asks |
| `.agents/skills/qmd/SKILL.md` | yes | Repo live copy of the QMD skill; must stay byte-identical to `templates/.agents/skills/qmd/SKILL.md` (`test/skill-qmd-empty-index.test.ts`) |
| `AGENTS.md` | yes | Repo entry doc; `### Skills` table row for `qmd` mirrors the skill `description` |
| `templates/.agents/rules/qmd-first.md` | yes | Packaged always-applied rule (`alwaysApply: true`); currently ends with bare `Skill: \`qmd\`.` and lacks a worked structured `qmd query` example |
| `.agents/rules/qmd-first.md` | yes | Repo live copy of `qmd-first.md`; must stay byte-identical to `templates/.agents/rules/qmd-first.md` (`test/rules-frontmatter.test.ts`, `test/skill-qmd-empty-index.test.ts`) |
| `.cursor/rules/wolven-qmd-first.mdc` | yes | Cursor always-applied rule copy (`alwaysApply: true` frontmatter only, same body as `qmd-first.md`) |
| `known-forms.json` | yes | Shipped append-only SHA-256 table of historical template forms used by `src/doctor/drift.ts` to distinguish `doctor-drift-stale` from `doctor-drift-edited` |
| `scripts/known-forms.mjs` | yes | Generator invoked via `pnpm gen:known-forms`; preserves every existing hash in `known-forms.json` and adds current full + quiet-mapped forms |
| `src/doctor/drift.ts` | yes | Compares installed bytes against current template (quiet-mapped when applicable) and `known-forms.json` hashes; emits `doctor-drift-stale` on prior hash hit, `doctor-drift-edited` otherwise |
| `src/setup/path-map.ts` | yes | Rewrites `docs/` and `.agents/` prefixes under quiet installs (`ADR-007`); unchanged invariant checked by `test/quiet-install-qmd.test.ts` |
| `test/skill-qmd.test.ts` | yes | Runs `assertSkillBasics('qmd')` (non-empty `description`, no `\|` characters, valid links); target for new `qmd` trigger & `qmd-first` guidance assertions |
| `test/doctor-drift.test.ts` | yes | Tests `runDriftChecks` clean, stale, edited, and refreshed states; target for `qmd/SKILL.md` and `qmd-first.md` upgrade-drift tests |
| `test/quiet-install-qmd.test.ts` | yes | Invariant `proof-iter1-rules-mapped`: asserts zero unmapped bare `docs/` paths in quiet-installed `qmd-first.md` and zero drift |
| `test/rules-frontmatter.test.ts` | yes | Invariants: `alwaysApply: true`, non-empty `description`, no `trigger`, template/live byte parity, and tool-failure reporting wording in `qmd-first.md` |
| `test/doctor-runtime.test.ts` | yes | Invariant: references exact heading `Search ADRs first, then widen` in `qmd-first.md` |
| `test/skill-qmd-empty-index.test.ts` | yes | Invariants: template/live byte parity for `qmd/SKILL.md` and `qmd-first.md`, `## Index readiness` preceding `## Search ADRs first` |
| `docs/adrs/adr-007-quiet-install-contract.md` | yes (`stable`) | Governs quiet-install path mapping and offline drift classification (`ADR-007`) |

## Surface walk

- **In scope:**
  - `templates/.agents/skills/qmd/SKILL.md` (frontmatter `description` only)
  - `.agents/skills/qmd/SKILL.md` (mirror of template)
  - `AGENTS.md` (`qmd` row under `### Skills` only)
  - `templates/.agents/rules/qmd-first.md` (`## Then` item 1 worked structured `qmd query` example + closing skill-load directive)
  - `.agents/rules/qmd-first.md` (mirror of template)
  - `.cursor/rules/wolven-qmd-first.mdc` (body synced to `qmd-first.md`, keeping Cursor `alwaysApply: true` frontmatter)
  - `known-forms.json` (regenerated append-only via `pnpm gen:known-forms`)
  - `test/skill-qmd.test.ts` (contract tests for proactive description, parity, worked structured query example, and skill-load directive)
  - `test/doctor-drift.test.ts` (upgrade-drift tests for prior forms of `qmd/SKILL.md` and `qmd-first.md`)
- **Out of mutate scope (unchanged):**
  - `src/**` (including `src/doctor/drift.ts`, `src/doctor/report.ts`, `src/setup/path-map.ts`, `src/setup/apply.ts`) — CLI behavior, quiet-install mapping, and drift classification logic are unchanged
  - `scripts/known-forms.mjs` — append-only generator logic is unchanged
  - `templates/.agents/skills/create-prd/**`, `templates/.agents/skills/code-spec/**`, `templates/.agents/skills/adr/**` and their `.agents/skills/` mirrors — refused under pragmatic-guard
  - `templates/.agents/skills/qmd/SKILL.md` body below frontmatter — workflow and anti-patterns remain unchanged
  - `.qmd/index.yml`, `templates/.qmd/index.yml`, `.agents/hooks/**`, `package.json`, and upstream `@tobilu/qmd` — unchanged

## Waves

Single-wave initiative: template/mirror updates, `known-forms.json` regeneration, and tests all land in Wave 1 before the repository ship gate.

```mermaid
flowchart TD
  A["Wave 1: Update qmd skill & qmd-first rule, regenerate known-forms.json, add tests"] --> G1{"Gate PASS: build, test, lint, validate, comments, score"}
  G1 -->|abort| X["Stop — fix before continuing"]
  G1 -->|pass| B["Done: tick spec acceptance and commit"]
```

## Requirements (obligation ↔ proof)

### R1 — Proactive `qmd` skill trigger description and parity

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R1.1 | Rewrite frontmatter `description` in `templates/.agents/skills/qmd/SKILL.md` to exact text: `Searches this repo's decisions and docs (ADRs, PRDs, specs, notes, deferrals) with QMD, using structured qmd query, ADRs first. Use before answering any question the repo might already answer, before drafting or changing a PRD, spec, ADR, plan or map, and before using the web.` — containing no `\|` characters and passing `assertSkillBasics('qmd')`. | `proof-qmd-skill-trigger-description` | Test in `test/skill-qmd.test.ts` asserting exact frontmatter `description`, absence of `\|`, and `assertSkillBasics('qmd')` |
| R1.2 | Keep `.agents/skills/qmd/SKILL.md` byte-identical to `templates/.agents/skills/qmd/SKILL.md` and update the `qmd` row in `AGENTS.md` under `### Skills` to carry the exact same description string. | `proof-qmd-skill-trigger-skill-parity` | Test in `test/skill-qmd.test.ts` comparing template vs live `SKILL.md` and asserting the `AGENTS.md` `\| qmd \| ... \|` row matches the frontmatter description |

### R2 — Always-applied `qmd-first` rule directive, worked structured query example, and invariants

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R2.1 | Update `templates/.agents/rules/qmd-first.md` to replace `Skill: \`qmd\`.` with `Load the \`qmd\` skill before your first search in a session; it holds the query syntax and the anti-patterns.` and add one worked structured `qmd query` example containing `intent:`, `lex:`, `vec:`, and `hyde:` directly under `## Then`, item 1 (without introducing any bare `docs/` path). | `proof-qmd-skill-trigger-rule-guidance` | Test in `test/skill-qmd.test.ts` asserting the skill-load directive, removal of bare `Skill: \`qmd\`.`, and presence of a worked `qmd query` fenced example with `intent:`, `lex:`, `vec:`, and `hyde:` under `## Then` |
| R2.2 | Keep `.agents/rules/qmd-first.md` byte-identical to `templates/.agents/rules/qmd-first.md`, and keep `.cursor/rules/wolven-qmd-first.mdc` body identical to `templates/.agents/rules/qmd-first.md` (body after YAML frontmatter) while preserving `.cursor/rules/wolven-qmd-first.mdc`'s `alwaysApply: true` frontmatter. | `proof-qmd-skill-trigger-rule-parity` | Test in `test/skill-qmd.test.ts` comparing template vs live `qmd-first.md` bytes and comparing body parity with `.cursor/rules/wolven-qmd-first.mdc` |
| R2.3 | Preserve all existing `qmd-first.md` contracts: YAML frontmatter (`alwaysApply: true`, non-empty `description`, no `trigger`), `## Index readiness` before `## Search ADRs first, then widen`, item 3 tool-failure reporting wording, and zero unmapped bare `docs/` paths under quiet-install mapping (`ADR-007`). | `proof-qmd-skill-trigger-rule-invariants` | Existing suites pass unchanged: `test/quiet-install-qmd.test.ts` (`proof-iter1-rules-mapped`), `test/rules-frontmatter.test.ts`, `test/doctor-runtime.test.ts`, and `test/skill-qmd-empty-index.test.ts` |

### R3 — Append-only `known-forms.json` regeneration and upgrade drift classification

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R3.1 | Regenerate `known-forms.json` with `pnpm gen:known-forms` in append-only mode so every previously committed hash for `.agents/skills/qmd/SKILL.md` and `.agents/rules/qmd-first.md` is retained and the new current full-install and quiet-mapped forms are added. | `proof-qmd-skill-trigger-known-forms` | Test in `test/doctor-drift.test.ts` verifying `known-forms.json` matches `build()` from `scripts/known-forms.mjs` and contains both prior shipped hashes and current template hashes for both files |
| R3.2 | Prove via `runDriftChecks` that upgrading installs holding prior shipped copies of `.agents/skills/qmd/SKILL.md` and `.agents/rules/qmd-first.md` report `doctor-drift-stale` (not `doctor-drift-edited`), locally edited copies report `doctor-drift-edited`, and copies refreshed to current templates report zero drift findings. | `proof-qmd-skill-trigger-upgrade-drift` | Test in `test/doctor-drift.test.ts` exercising prior-form stale classification, local-edit classification, and post-refresh clean check for both `.agents/skills/qmd/SKILL.md` and `.agents/rules/qmd-first.md` |

### R4 — Repository verification gate

| ID | Obligation | Named proof | Evidence shape |
|----|------------|--------------|------------------|
| R4.1 | Full build, test, lint, doc validation, comment check, and harness score pass cleanly after all Wave 1 changes land. | `proof-qmd-skill-trigger-repo-gates` | Commands `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|-----------|---------------|---------|
| validation | obligation ↔ proof | R1.1 (`assertSkillBasics('qmd')`), R2.3 (frontmatter, heading, empty-index, and quiet-install path-map suites), and R4.1 (`pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, `pnpm score`) |
| failure modes | obligation ↔ proof | R2.3 preserves item 3's rule requiring the agent to report any failing harness tool and error to the Human before falling back; R3.2 guarantees locally edited copies classify as `doctor-drift-edited` rather than `doctor-drift-stale` so upgrades never silently overwrite user edits |
| idempotency and retry | obligation ↔ proof | R3.1 (`pnpm gen:known-forms` / `scripts/known-forms.mjs` is append-only and deterministic on re-runs); R3.2 verifies refreshing stale copies converges to zero drift warnings |
| authorization | n/a | No new permissions, credentials, or access boundaries. Cited unchanged surface: `src/**` and `.agents/hooks/**` |
| concurrency and ordering | obligation ↔ proof | R2.1 and R2.3 preserve the rule's ordered search sequence (`## Index readiness` → `## Search ADRs first, then widen` → `## Then` structured query example → tool-failure report → web) and require loading `qmd` before the first search in a session |
| data lifecycle | obligation ↔ proof | R3.1 enforces append-only retention of historical template SHA-256 hashes in `known-forms.json` so older consumer installs remain classifiable across releases |
| external-dependency failure | n/a | Upstream QMD CLI availability and error behavior are unchanged; failures continue to follow R2.3's preserved reporting rule. Cited unchanged surface: upstream `@tobilu/qmd`, `package.json`, and `.qmd/index.yml` |
| state transitions | obligation ↔ proof | R3.2 verifies the consumer upgrade state transition for both files: prior shipped form (`doctor-drift-stale`) → refreshed form (clean / zero findings), while locally modified form stays `doctor-drift-edited` |
| observability | n/a | No new telemetry, logs, or doctor finding codes are added; existing `doctor-drift-stale` and `doctor-drift-edited` warnings surface drift. Cited unchanged surface: `src/doctor/drift.ts` and `src/doctor/report.ts` |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|------------|-------------------|-------|-------------------|--------------|
| None | No open product or contract decisions remain | — | Non-blocking | Optional skill-chaining item 3 of Issue #105 is refused under Pragmatic-guard refuses below |

## Out of scope

- Chaining `create-prd`, `code-spec`, and `adr` skills to explicitly invoke or load `qmd`.
- Modifying `templates/.agents/skills/qmd/SKILL.md` body sections below the YAML frontmatter.
- Changing CLI implementation under `src/**` or generator code in `scripts/known-forms.mjs`.
- Modifying `.qmd/index.yml` or upstream `@tobilu/qmd`.

## Pragmatic-guard refuses

- **Refuse optional item 3 of Issue #105 (chaining `create-prd`, `code-spec`, and `adr` to load `qmd`)** — Need 3/10 vs Complexity 4/10. Injecting explicit `qmd` skill-load instructions into three standalone workflow skills creates cross-skill coupling across six files (templates plus live mirrors) and extra `known-forms.json` churn before testing whether fixing the root cause (`qmd` skill `description` + `alwaysApply` `qmd-first.md` directive and worked example) already resolves the trigger failure. Revisit only if post-fix consumer sessions still skip `qmd` during PRD, spec, or ADR work.

## Acceptance

### Wave 1

- [x] `proof-qmd-skill-trigger-description` PASS — `templates/.agents/skills/qmd/SKILL.md` has the exact proactive `description`, contains no `|`, and passes `assertSkillBasics('qmd')` (pairs with R1.1)
- [x] `proof-qmd-skill-trigger-skill-parity` PASS — `.agents/skills/qmd/SKILL.md` byte-matches the template and `AGENTS.md` Skills table `qmd` row matches the description (pairs with R1.2)
- [x] `proof-qmd-skill-trigger-rule-guidance` PASS — `templates/.agents/rules/qmd-first.md` replaces `Skill: \`qmd\`.` with the explicit first-search load directive and adds one worked structured `qmd query` example (`intent:`, `lex:`, `vec:`, `hyde:`) under `## Then`, item 1 (pairs with R2.1)
- [x] `proof-qmd-skill-trigger-rule-parity` PASS — `.agents/rules/qmd-first.md` byte-matches the template and `.cursor/rules/wolven-qmd-first.mdc` matches the rule body while keeping `alwaysApply: true` frontmatter (pairs with R2.2)
- [x] `proof-qmd-skill-trigger-rule-invariants` PASS — `test/quiet-install-qmd.test.ts`, `test/rules-frontmatter.test.ts`, `test/doctor-runtime.test.ts`, and `test/skill-qmd-empty-index.test.ts` all pass unchanged (pairs with R2.3)
- [x] `proof-qmd-skill-trigger-known-forms` PASS — `known-forms.json` regenerated append-only via `pnpm gen:known-forms`, preserving prior hashes and adding new full + quiet-mapped forms (pairs with R3.1)
- [x] `proof-qmd-skill-trigger-upgrade-drift` PASS — `test/doctor-drift.test.ts` proves prior forms of `qmd/SKILL.md` and `qmd-first.md` report `doctor-drift-stale` (not `doctor-drift-edited`), local edits report `doctor-drift-edited`, and refreshed copies report clean (pairs with R3.2)
- [x] `proof-qmd-skill-trigger-repo-gates` PASS — `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm validate`, `pnpm comments`, and `pnpm score` all exit 0 (pairs with R4.1)

## Eval / gates

| Gate | Command / check | When | PASS | Abort |
|------|-------------------|------|------|-------|
| Spec obligations | `proof-qmd-skill-trigger-spec-obligations` — 1:1 obligation ↔ unique named proof matrix; all nine dimensions landed; every `n/a` cites an unchanged surface | Before `code-plan` | all hold | Do not plan |
| Build | `pnpm build` | End of Wave 1 | exit 0 | Fix compile errors; do not proceed |
| Test suite | `pnpm test` | End of Wave 1 | exit 0, all tests pass | Fix failing tests; do not proceed |
| Lint | `pnpm lint` | End of Wave 1 | exit 0 | Fix Biome issues; do not proceed |
| Integrity | `pnpm validate` | End of Wave 1 | exit 0, 0 failures | Fix writing profile / ADR claims; do not proceed |
| Comments | `pnpm comments` | End of Wave 1 | exit 0, 0 findings | Fix added comment style; do not proceed |
| Harness score | `pnpm score` | End of Wave 1 | exit 0 (meets `--min-level 3`) | Fix score regressions; do not proceed |

## Cross-domain leak table

| Leak | Refuse |
|------|--------|
| Chaining `create-prd`, `code-spec`, or `adr` to load `qmd` | Refused under pragmatic-guard — test the root-cause fix first |
| Modifying CLI source under `src/**` or `scripts/known-forms.mjs` | Refused — existing setup, path-mapping, and drift code already handles template updates |
| An executable plan from this skill | `code-plan` only |

## ADR

None needed this initiative. This change updates shipped skill and rule guidance and regenerates `known-forms.json` within the existing quiet-install and offline drift contract established by ADR-007.

## Section checklist

| Section | Required when | Present |
|---------|-----------------|---------|
| Source | Always | yes |
| Repository grounding | Always | yes |
| Surface walk | Always | yes |
| Waves | Single-wave summary | yes |
| Requirements with obligation ↔ proof | Always | yes |
| Nine-dimension landings | Always — all nine named | yes |
| Unresolved | Always | yes |
| Out of scope | Always | yes |
| Pragmatic-guard refuses | Always | yes |
| Acceptance | Always — tick a box only once its evidence exists | yes |
| Eval / gates | Always | yes |
| Cross-domain leak table | Always | yes |
| ADR | Always | yes |
