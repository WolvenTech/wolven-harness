---
name: wolven-adr
description: "Creates, promotes, and supersedes architecture decision records (ADRs) in the repository’s existing ADR directory, repointing claims when one supersedes another. Create proactively when a durable choice about architecture, a dependency, or a convention needs a record, a draft ADR is confirmed, or a decision replaces an earlier one."
---

An ADR records one durable architecture decision. Search the existing ADRs
before creating a record. Use `qmd` when available and inspect the actual
decision files. Keep ADRs where the repository already records them.
`wolven-guide` can audit existing ADRs on request.

## Profile ADR numbering and shape

- Path: `docs/adrs/adr-NNN-<slug>.md` — flat, no folder per decision; `<slug>` is a short kebab-case name taken from the title.
- `NNN` is the next free three-digit number: one more than the highest number among the `docs/adrs/adr-NNN-<slug>.md` files and every legacy ADR in the repo. A legacy ADR is any `adr-NNN….md` or `adrNNN….md` file outside `docs/adrs/`, archived ones included; `harness:validate` names the live ones as `legacy ADR-NNN (<path>)`. A migrated legacy ADR keeps its number, and a profile ADR sharing a legacy number makes that number's claims fail. Never reuse or renumber, even when an old decision was later deprecated.
- Frontmatter: `type: adr`, `title`, `description`, `status` (`draft`, `stable`, or `deprecated`), and `superseded_by` (the superseding ADR's filename without `.md`, required only once `status` is `deprecated`).

## Create

1. Find the repository’s existing ADR directory and imitate the neighboring
   ADRs’ format and status vocabulary. If there is no ADR directory, use
   [`references/adr-template.md`](references/adr-template.md) under `docs/adrs/`.
2. Choose the filename and next number using the local convention.
3. Record a Human-settled tradeoff as in force (`stable` in profile ADRs).
   When you identify a durable tradeoff the Human has yet to settle, record
   the proposed decision as `draft` and ask for confirmation before it can
   govern implementation. Skip the record for routine implementation choices.
4. Run `harness:validate`.

A `draft` ADR is not citable: a claim against it fails `harness:validate`. Reference its `ADR-NNN` or `adr-NNN-<slug>` nowhere else until it is promoted.

## Promote

1. Wait until the Human confirms the decision as written — never promote on your own judgment.
2. Mark the ADR in force using the local status vocabulary (`stable` in profile ADRs), keeping the confirmed decision as written.
3. Run `harness:validate`.

## Supersede

A newer decision replaces an older one. Do it in one pass; never leave the tree inconsistent between sessions:

1. Create the new ADR (Create, above) and promote it to `stable` once the Human confirms it (Promote, above).
2. Repoint every `ADR-<old-NNN>` and `adr-<old-NNN>-<old-slug>` claim outside `docs/adrs/` to the new ADR's number and slug.
3. Set the old ADR's `status` to `deprecated` and add `superseded_by: <new-adr-filename-without-.md>`.
4. Run `harness:validate`. A claim left on the deprecated ADR, or moved to a new ADR that is still `draft`, fails it.

## Anti-patterns

- Promoting an ADR without the Human's explicit confirmation.
- Citing a new ADR's `ADR-NNN` anywhere before it is `stable`.
- Deprecating the old ADR before every claim against it is repointed, or repointing claims to a new ADR that is still `draft`.
- Skipping `harness:validate` after create, promote, or supersede.
- Reusing a number, or renumbering an existing ADR.
