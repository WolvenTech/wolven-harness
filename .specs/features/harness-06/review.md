verified_sha: 7155658292cb4b0e3374e0e913f9dbd9da52a3b1
fix_pass_sha: 9f5be9e3c62036a4288e640102b775bed229b4d4

# Review — harness 0.6 (commits after 50fc94d)

**Verdict: one blocking finding — not approved as-is.** The four gates pass
(`pnpm build`, `pnpm test` = 965/965, `pnpm lint`, `pnpm validate` all exit 0),
all four quoted `## Answers` replies are honoured, and 6 of the 7 `## Must
never` rows hold on the paths I traced. One `## Must never` row (row 25) is
broken and is confirmed by probe: deprecated/superseded ADRs are not excluded
from QMD search, so they pollute active `qmd query`/`qmd search` results.

## Findings

### 1. `## Must never` row 25 broken — deprecated/superseded ADRs pollute QMD results (Issue #137 / criterion 19)

The mechanism the plan names — "`.qmd/index.yml` excludes `deprecated`/
superseded harness and archived ADRs" — is absent. `templates/.qmd/index.yml`
renders the `adrs` collection as `path: ./docs/adrs` + `pattern: "*.md"` with
no `ignore` list, and `qmd` 2.9.0 does not auto-filter `status: deprecated` /
`superseded_by` frontmatter (verified in its `dist/`; the only `status` logic
is a query-time `metadata-filter` example, not an index-time exclusion).

Probe (scratch dir `/tmp/wt-probe-qmd-Br6d`, outside the repo):

- Input:
  - `.qmd/index.yml`:
    ```yaml
    collections:
      adrs:
        path: ./docs/adrs
        pattern: "*.md"
    ```
  - `docs/adrs/adr-000-record.md` — `status: stable`.
  - `docs/adrs/adr-001-old.md` — `status: deprecated`, `superseded_by: adr-000-record`.
- Command: `qmd update` then `qmd search "pollute"` (a token present only in the deprecated ADR).
- Returned:
  - `qmd ls adrs` → `adr-000-record.md` **and** `adr-001-old.md` (both indexed, 2 files).
  - `qmd search "pollute"` → `qmd://adrs/adr-001-old.md:7` (the deprecated ADR surfaced).

Confirmed on the repository itself: `qmd ls adrs` lists `adr-003` through
`adr-007` (all five `status: deprecated`), and `qmd search "check-and-repair"`
returns the deprecated `qmd://adrs/adr-006-install-check-and-repair-contract.md`.
The repo's own `.qmd/index.yml` has the identical `adrs: pattern "*.md"` with
no `ignore`.

## Notes

- Criterion 17's "setup detects and adds client ADR folders (`docs/decisions`, `adr`, `adrs`, `docs/adr`) to `.qmd/index.yml`" is not implemented in `src/setup/`; only `validate` emits the `adr-unrecognized` warn (`src/validate/adr-folders.ts`), and the `adrs` collection stays pinned to `./docs/adrs`.
- Codex Layer 1 is the marked `AGENTS.md` block (harness entry router, ~6.8 KB), which references but does not inline the ~11-line Cynefin router; Codex loads `AGENTS.md` but not `.agents/rules/*.md`, so Codex does not receive the Clear/Complicated/Complex/Chaotic/Confused routing text inline (claude/cursor/antigravity do get it via their native rule files).
- `fetchTlcSkills` stages the tarball in `os.tmpdir()` and `fs.rename`s across into `.wolven-harness/.agents/skills/`; on Linux where `/tmp` is a separate (tmpfs) filesystem this throws `EXDEV`, so TLC skills silently never install (warning only) — the swap is same-volume-safe on macOS.
- TLC swap swaps `tlc-spec-lean` then `tlc-spec-driven` individually, so a mid-loop rename failure leaves the first skill already replaced while reporting `installed: []` ("previous skills left in place" is then inaccurate) — no half-extracted directory is ever produced, so row 26's literal "no half-extracted" holds.
- Antigravity's allow path emits exit 0 + `{"decision":"continue","reason":"allowed"}`; the plan/note pin only the deny protojson, so the allow value is unverified (Antigravity fails open on an unrecognized shape, which is safe for an allow).
- `layout: home` full installs are preserved correctly (probe: no `.wolven-harness/` created, `layout` stays `home`, root `.agents/skills/` written), but the full-install path uses legacy `wireRuntimes` and so does not receive the 0.6 3-layer hooks or a marked `AGENTS.md` block — consistent with "existing installations retain their layouts", though the plan does not spell out that `home` installs keep the old wiring.
- ADR-009 says "writing `LICENSE` / `NOTICE` alongside the installed TLC skills", but `tlc.ts` writes only `LICENSE`; plan criterion 12 requires only "root `LICENSE`", so this is informational.
- The plan's cited binding sources `docs/specs/harness-06/harness-06-spec.md` and `docs/specs/harness-06/harness-06-plan.md` do not exist in the repo (only `.specs/features/harness-06/plan.md` does).
- `setup` with broken `AGENTS.md` markers still applies the other Phase 1 files (`.wolven-harness/`, config, hooks) before refusing `AGENTS.md` (exit 1, `AGENTS.md` byte-identical); `AGENTS.md` is refused as required, but Phase 1 as a whole is not atomic.
- Unpaired/reversed/duplicated markers, the two-phase `--offline` split (Phase 2 never throws), the secret-path guard (`Property.key`/`item.key` allowed; `server.key`/`a.key`/`*.key`/`git show HEAD:.key` blocked; Antigravity exit 0 + camelCase protojson deny), and the frozen legacy skill manifest (incl. `code-loop`, `orchestrate` in `known-forms.json`) all verified correct.
