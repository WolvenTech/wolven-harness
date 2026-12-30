---
alwaysApply: true
---
# Cynefin router
- “Só faz” skips routing. Start the requested work within existing permissions.
- Otherwise search with QMD, starting with ADRs, or read `docs/adrs/` directly if QMD is unavailable. Apply `pragmatic-guard`, then classify the task.
- **Clear** — Do it directly (fix a typo).
- **Complicated** — Use `tlc-spec-lean` for low error cost or `tlc-spec-driven` for high error cost (change an import format).
- **Complex** — Use `wolven-wizard` (explore how teams should hand off work).
- **Chaotic** — Contain and stabilize, then reclassify (pause a failing rollout).
- **Confused** — Use `wolven-grilling` to clarify the goal (the request is “make setup better”).
- Record durable architecture decisions with `wolven-adr` even if summarized in `.specs/STATE.md`.
- Plan approval authorizes local per-slice commits. Get separate Human confirmation before `git push`.
