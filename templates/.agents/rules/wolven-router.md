---
description: Route work by Cynefin context before choosing a workflow.
alwaysApply: true
---
# Wolven Router
Search QMD first for applicable decisions. If unavailable, read `docs/adrs/` directly, then apply `pragmatic-guard`.
- **Clear** (fix a typo): do the work and verify it.
- **Complicated** (add a CLI flag): use `tlc-spec-lean` for low error cost and `tlc-spec-driven` for high error cost.
- **Complex** (design an unfamiliar workflow): map and resolve the unknowns with `wolven-wizard`.
- **Chaotic** (a deploy is actively breaking production): stabilize first, then reassess.
- **Confused** (the requested change mixes unrelated outcomes): use `wolven-grilling` to clarify the outcome.
Use `wolven-adr` for durable choices and `.specs/STATE.md` for work progress.
“Só faz” bypasses workflow selection.
Plan approval covers local per-slice commits. `git push` requires separate Human confirmation.
