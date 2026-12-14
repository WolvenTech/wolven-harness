---
description: Configure local document search and find the decision record behind an answer.
---

# Search

The harness includes a `qmd-first` rule that directs your agent to search the repository's records before answering questions about its architecture. QMD is the local search tool behind it. For the search to work, install QMD with `npm install -g @tobilu/qmd` and build the local index configured by `.qmd/index.yml`; `wolven-harness setup` installs the configuration but not QMD itself.

Ask your agent a question you would otherwise have to investigate by hand:

> Why do we publish this package publicly on npm instead of GitHub Packages?

For this repository, the answer is recorded in [ADR-002](https://github.com/WolvenTech/wolven-harness/blob/main/docs/adrs/adr-002-public-npm-oidc.md). The decision explains that public npm avoids per-consumer registry credentials and uses OIDC trusted publishing for releases.

That answer is specific to the harness repository. In your repository, the source of truth is your own decision record, also called an ADR (architecture decision record).

## Search order

The rule asks the agent to:

1. Search the `adrs` collection first with `qmd query -c adrs "<question>"`.
2. Widen the search with `qmd query "<question>"` if no decision answers it.
3. Read the full matching record before relying on it and identify the source file in its answer.

ADRs are settled decisions. Specs and PRDs (product requirement documents) describe active or proposed work; notes may be dated and can become stale.

## Structured queries

QMD supports four fields for a more focused query:

| Field | What to include |
| --- | --- |
| `intent` | What to find and what to exclude. |
| `lex` | Exact names or terms likely to appear in the record. |
| `vec` | The question written in natural language. |
| `hyde` | A hypothetical passage that helps locate a match; it is a search hint, not evidence. |

For example, search for the npm publishing decision, exclude release troubleshooting, and include terms such as npmjs, GitHub Packages, registry, and token.

## Index lifecycle

The `.qmd/index.yml` file defines the local collections. QMD builds and updates the actual index on your machine; on a fresh `setup` run that creates `.qmd/.gitignore`, it keeps the QMD local index out of Git (`.qmd/index.sqlite*` is not shared across clones or worktrees), along with the SQLite lock files QMD 2.9.0 writes while it updates the config and embeds (`.qmd/index.yml.lock.sqlite*` and `.qmd/.qmd-embed.lock.sqlite*`). Existing installs keep their current `.qmd/.gitignore` and can add `index.yml.lock.sqlite*` and `.qmd-embed.lock.sqlite*` manually. `.qmd/index.yml` itself stays tracked. Setup does not install QMD or build the index: install QMD yourself, then run `qmd update` and `qmd embed`, including in any cloud agent environment that should search the repository.

A fresh **git worktree** starts with an empty local index even when the main checkout already built one. Run `qmd status` and check Documents → Total; when it shows `0 files indexed`, run `qmd update` before searching. Agents following the `qmd-first` rule perform the same self-repair automatically, with lexical search only: they skip `qmd embed` for this bootstrap.

The harness is tested against QMD 2.9.0. With that version, the agent still searches the `adrs` collection first, and reads the live file behind a hit before relying on it, because `qmd get` returns the stored index body rather than the file.
