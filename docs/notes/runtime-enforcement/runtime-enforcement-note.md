---
type: note
title: Runtime instruction loading and deterministic enforcement across primary runtimes
description: Primary-source comparison of always-loaded instructions, skill discovery, pitfalls, and lifecycle hooks across Claude Code, Cursor, OpenAI Codex, and Antigravity, with a three-layer enforcement model for wolven-harness.
status: stable
---

# Runtime instruction loading and deterministic enforcement across primary runtimes

## Question

How can `wolven-harness` 0.6 be installed and wired across its four primary runtimes (Claude Code, Cursor, OpenAI Codex, Antigravity) so that its rules, skills, and workflow are reliably loaded and deterministically enforced rather than silently ignored?

## Findings

All four primary runtimes support native deterministic lifecycle hooks (context injection on session/turn start, deterministic blocking on `PreToolUse`, and end-of-turn `Stop` checks), whereas text rules (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules/*.mdc`, `.agents/rules/*.md`) remain probabilistic and advisory ([Claude Code best practices](https://code.claude.com/docs/en/best-practices#deterministic-and-non-deterministic-instructions), [Cursor hooks](https://docs.grok.com/build/agents-window/hooks), [Codex hooks](https://developers.openai.com/codex/hooks), `agy-customizations/docs/hooks.md`).

### Runtime comparison

| Capability | Claude Code | Cursor | OpenAI Codex | Antigravity |
| --- | --- | --- | --- | --- |
| Always-loaded instructions | `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`, `.claude/rules/*.md` (without `paths:`) ([Memory](https://code.claude.com/docs/en/memory#instructions-seem-lost-after-compact)) | `.cursor/rules/*.mdc` (`alwaysApply: true`), `AGENTS.md`, root `CLAUDE.md` ([Rules](https://docs.grok.com/build/agents-window/rules), [Rules help](https://docs.grok.com/build/agents-window/help/customization/rules)) | `AGENTS.override.md` → `AGENTS.md` → `project_doc_fallback_filenames`, root to CWD ([AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)) | `AGENTS.md` / `GEMINI.md` (CWD to git root), `.agents/rules/*.md` (`trigger: always_on`) (`agy-customizations/docs/rules.md`, `agy-customizations/SKILL.md`) |
| Import / include resolution | `@path` up to 4 hops ([Import additional files](https://code.claude.com/docs/en/memory#import-additional-files)) | `@file` references are NOT inlined in rules ([Rules](https://docs.grok.com/build/agents-window/rules)) | None documented ([AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)) | `@[label](path)` up to 24,000 bytes/file in 20,000-token `defaultRulesBudget` (`agy-customizations/docs/rules.md`) |
| Native skills path | `.claude/skills/<name>/SKILL.md` (supports directory symlinks, deduplicates targets) ([Skills](https://code.claude.com/docs/en/skills#choose-where-skills-load)) | `.agents/skills/` and `.cursor/skills/` ([Skills](https://docs.grok.com/build/agents-window/skills)) | `.agents/skills/` in CWD, parents, repo root, `~/.agents/skills` ([Skills](https://developers.openai.com/codex/skills)) | `.agents/skills/*/SKILL.md` and `.agents/skills.json` `entries` (`agy-customizations/docs/json_configs.md`) |
| Hook config path | `.claude/settings.json` / `.claude/settings.local.json` ([Settings](https://code.claude.com/docs/en/settings#keep-personal-settings-out-of-a-repository)) | `.cursor/hooks.json` (`"version": 1`) ([Hooks](https://docs.grok.com/build/agents-window/hooks)) | `.codex/hooks.json` (`[features] hooks = true`) ([Hooks](https://developers.openai.com/codex/hooks)) | `.agents/hooks.json` or `.agents/plugins.json` (`agy-customizations/docs/hooks.md`) |
| Turn / session context injection | `SessionStart` (including `source: "compact"`), `UserPromptSubmit` via `stdout` or `hookSpecificOutput.additionalContext` ([Hooks](https://code.claude.com/docs/en/hooks#sessionstart-decision-control), [UserPromptSubmit](https://code.claude.com/docs/en/hooks#userpromptsubmit-decision-control)) | `sessionStart` via `additional_context` and `env` ([Hooks](https://docs.grok.com/build/agents-window/hooks)) | `SessionStart` via `stdout` / `additionalContext` ([Hooks](https://developers.openai.com/codex/hooks), [docs/hooks.md](https://github.com/openai/codex/blob/main/docs/hooks.md)) | `SessionStart`, `PreInvocation` (`invocationNum == 0`) via `injectSteps` (`agy-customizations/docs/hooks.md`) |
| Deterministic `PreToolUse` block | Exit code `2` or `permissionDecision: "deny"` ([PreToolUse](https://code.claude.com/docs/en/hooks#pretooluse-decision-control)) | Exit code `2` or `{"permission": "deny"}` (`"failClosed": true` supported) ([Hooks](https://docs.grok.com/build/agents-window/hooks)) | Exit code `2` ([Hooks](https://developers.openai.com/codex/hooks), [docs/hooks.md](https://github.com/openai/codex/blob/main/docs/hooks.md)) | Exit code `0` + strict camelCase protojson `{"decision": "deny", "reason": "..."}` (`agy-customizations/docs/hooks.md`) |

### Claude Code

- **Always-loaded instructions:** `CLAUDE.md`, `.claude/CLAUDE.md`, `CLAUDE.local.md`, and `.claude/rules/*.md` (without `paths:` frontmatter) load at launch; root `CLAUDE.md` survives `/compact` ([Memory](https://code.claude.com/docs/en/memory#instructions-seem-lost-after-compact)). `@path` imports expand up to 4 hops ([Import additional files](https://code.claude.com/docs/en/memory#import-additional-files)).
- **Pitfall:** Claude Code reads `AGENTS.md` natively (v2.1.277+) **only when** no `CLAUDE.md`, `.claude/CLAUDE.md`, or `CLAUDE.local.md` exists in CWD or above — unless configured or imported via `@AGENTS.md` ([AGENTS.md](https://code.claude.com/docs/en/memory#agents-md)). Additionally, `CLAUDE.local.md` is NOT auto-gitignored, whereas `.claude/settings.local.json` is auto-gitignored when created by Claude Code ([Settings](https://code.claude.com/docs/en/settings#keep-personal-settings-out-of-a-repository)).
- **Hooks (`.claude/settings.json` / `.claude/settings.local.json`):** `SessionStart` (including `source: "compact"` after `/compact`) and `UserPromptSubmit` inject `stdout` or `hookSpecificOutput.additionalContext` ([Hooks](https://code.claude.com/docs/en/hooks#sessionstart-decision-control), [UserPromptSubmit](https://code.claude.com/docs/en/hooks#userpromptsubmit-decision-control)). `PreToolUse` deterministically blocks via exit code `2` or `permissionDecision: "deny"` ([PreToolUse](https://code.claude.com/docs/en/hooks#pretooluse-decision-control)). `Stop` exits `2` to enforce completion checks ([Best practices](https://code.claude.com/docs/en/best-practices#enforce-the-check-with-a-stop-hook)).
- **Skills:** `.claude/skills/<name>/SKILL.md` supports directory symlinks and deduplicates targets ([Skills](https://code.claude.com/docs/en/skills#choose-where-skills-load)). The skill listing budget is 1% of the context window, with a max of 1,536 characters per description, and loaded skill bodies do not survive `/compact` ([Skills](https://code.claude.com/docs/en/skills#skill-descriptions-are-cut-short), [Claude stops following a skill](https://code.claude.com/docs/en/skills#claude-stops-following-a-skill)).
- **Official guidance:** Keep `CLAUDE.md` short; text rules are non-deterministic, and zero-exception rules belong in `command`, `http`, or `mcp_tool` hooks ([Best practices](https://code.claude.com/docs/en/best-practices#deterministic-and-non-deterministic-instructions)).

### Cursor

*(Note: as of Dec 2026, `cursor.com/docs/*` and `docs.cursor.com/*` HTTP-308 redirect to `docs.grok.com/build/agents-window/*`.)*

- **Always-loaded instructions:** `.cursor/rules/*.mdc` with `alwaysApply: true`, plus native `AGENTS.md` (root and nested subdirectories; deeper wins) and root `CLAUDE.md` ([Rules](https://docs.grok.com/build/agents-window/rules), [Rules help](https://docs.grok.com/build/agents-window/help/customization/rules)).
- **Pitfalls:** Plain `.md` files in `.cursor/rules/` are ignored in Agents Window (must be `.mdc` with frontmatter); **`@file` references inside rules are NOT inlined** — must-have rules must be written directly in the rule body ([Rules](https://docs.grok.com/build/agents-window/rules)); Terminal UI skips `.gitignore`d rule files ([Terminal UI project-rules](https://docs.grok.com/build/features/project-rules)); rules do not apply to Tab or Bugbot ([Rules help](https://docs.grok.com/build/agents-window/help/customization/rules)).
- **Hooks (`.cursor/hooks.json`, `"version": 1`):** `sessionStart` injects `additional_context` and `env`; `beforeSubmitPrompt` can block (`continue: false`) but does not document `additional_context`; `preToolUse`, `beforeShellExecution`, `beforeMCPExecution`, `beforeReadFile`, and `beforeTabFileRead` deterministically block via exit code `2` or `{"permission": "deny"}` (supports `"failClosed": true`); `stop` supports `{"followup_message": "..."}` ([Hooks](https://docs.grok.com/build/agents-window/hooks)).
- **Skills:** `.agents/skills/` and `.cursor/skills/` are both discovered natively at project level ([Skills](https://docs.grok.com/build/agents-window/skills)).

### OpenAI Codex

- **Always-loaded instructions:** Walks from project root (`.git` / `project_root_markers`) down to CWD, loading at most one file per directory in order `AGENTS.override.md` → `AGENTS.md` → `project_doc_fallback_filenames`, concatenated root-first ([AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md), [Config reference](https://developers.openai.com/codex/config-reference)).
- **Pitfalls:** Cumulative `project_doc_max_bytes` defaults to **32 KiB** (`32768` bytes) and silently truncates/skips overflow ([AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)); project `.codex/config.toml` and `.codex/hooks.json` require workspace trust ([Config basic](https://developers.openai.com/codex/config-basic), [Hooks](https://developers.openai.com/codex/hooks)); directory symlinks work for `.agents/skills/`, while file symlinks for `SKILL.md` have known loader issues ([openai/codex](https://github.com/openai/codex)).
- **Hooks (`.codex/hooks.json`, `[features] hooks = true`):** Supports `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse`, `Stop`, `SubagentStart`, `SubagentStop`, `PreCompact`, `PostCompact`, and related events; `SessionStart` injects `stdout` / `additionalContext`; `PreToolUse` blocks via exit code `2` ([Hooks](https://developers.openai.com/codex/hooks), [docs/hooks.md](https://github.com/openai/codex/blob/main/docs/hooks.md)).
- **Skills:** `.agents/skills/` is discovered in CWD, parents, repo root, and `~/.agents/skills` ([Skills](https://developers.openai.com/codex/skills)).

### Antigravity

- **Always-loaded instructions:** `AGENTS.md` / `GEMINI.md` walking up from CWD to git root (`agy-customizations/docs/rules.md`), plus `.agents/rules/*.md` with `trigger: always_on` (`agy-customizations/SKILL.md`). Supports `@[label](path)` includes up to 24,000 bytes/file within a 20,000-token `defaultRulesBudget` (`agy-customizations/docs/rules.md`).
- **Pitfalls:** Rules lacking valid `trigger` frontmatter (such as Cursor's `alwaysApply: true`) are silently discarded (`docs/notes/runtime-instruction-loading/runtime-instruction-loading-note.md`); workspace `hooks.json` hooks **fail open** on non-zero exit, timeout, or invalid JSON — blocking requires **exit `0`** with strict camelCase protojson `{"decision": "deny", "reason": "..."}` (`agy-customizations/docs/hooks.md`); upward discovery stops at `.git` boundaries (`agy-customizations/docs/json_configs.md`).
- **Hooks (`.agents/hooks.json` or plugin via `.agents/plugins.json`):** Supports `SessionStart`, `PreToolUse`, `PostToolUse`, `PreInvocation` (use `invocationNum == 0` for turn-start injection via `injectSteps`), `PostInvocation`, and `Stop` (`{"decision": "continue", "reason": "..."}` guarded by `continuationActive`) (`agy-customizations/docs/hooks.md`).
- **Skills:** `.agents/skills/*/SKILL.md` AND `.agents/skills.json` (`entries: [{path: ".wolven-harness/.agents/skills"}]`) pointing directly into `.wolven-harness/` without symlinks (`agy-customizations/docs/json_configs.md`).
- **Local repo gap:** `src/setup/runtimes.ts` currently wires no Antigravity hook (`docs/notes/quiet-install-runtimes/quiet-install-runtimes-note.md`).

### Proposed 3-layer enforcement architecture for 0.6

1. **Layer 1 — Always-on inline rule (~10–15 lines, no `@file` indirection for critical text):**
   - **Claude Code:** `.claude/rules/wolven-router.md` + `CLAUDE.local.md` ([Memory](https://code.claude.com/docs/en/memory#instructions-seem-lost-after-compact)).
   - **Cursor:** `.cursor/rules/wolven-router.mdc` with `alwaysApply: true` and an inline body ([Rules](https://docs.grok.com/build/agents-window/rules)).
   - **OpenAI Codex:** Marked short block in `AGENTS.md`, well under the 32 KiB `project_doc_max_bytes` cap ([AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)).
   - **Antigravity:** `.agents/rules/wolven-router.md` with `trigger: always_on` and an inline body, plus `.agents/skills.json` pointing to `.wolven-harness/.agents/skills` (`agy-customizations/SKILL.md`, `agy-customizations/docs/json_configs.md`).
2. **Layer 2 — Deterministic session/turn re-injection hook:**
   - One shared Node hook script under `.wolven-harness/.agents/hooks/` wired via each runtime's native hook config (`SessionStart` / `UserPromptSubmit` / `PreInvocation` with `invocationNum == 0`) to inject a 2–3 line reminder (QMD first, pragmatic-guard, Cynefin routing, "Só faz" bypass) at session start, turn start, and after `/compact` ([Hooks](https://code.claude.com/docs/en/hooks#sessionstart-decision-control), [Cursor hooks](https://docs.grok.com/build/agents-window/hooks), [Codex hooks](https://developers.openai.com/codex/hooks), `agy-customizations/docs/hooks.md`).
3. **Layer 3 — Deterministic `PreToolUse` hard guards:**
   - Security and hard invariants (secret-path guard, optional default-branch / unconfirmed push guard) enforced deterministically via `PreToolUse` across all four runtimes using a thin output adapter: exit code `2` or JSON `deny` for Claude Code, Cursor, and Codex; exit code `0` + camelCase protojson `{"decision": "deny", "reason": "..."}` for Antigravity ([PreToolUse](https://code.claude.com/docs/en/hooks#pretooluse-decision-control), [Cursor hooks](https://docs.grok.com/build/agents-window/hooks), [Codex hooks](https://developers.openai.com/codex/hooks), `agy-customizations/docs/hooks.md`).

## Sources

| Source | Type | Used for |
| --- | --- | --- |
| [Claude Code memory](https://code.claude.com/docs/en/memory) | official docs | `CLAUDE.md`, `.claude/rules/`, `@path` hops, native `AGENTS.md` precedence, `/compact` |
| [Claude Code settings](https://code.claude.com/docs/en/settings) | official docs | `CLAUDE.local.md` vs `.claude/settings.local.json` gitignore behavior |
| [Claude Code hooks](https://code.claude.com/docs/en/hooks) | official docs | `SessionStart`, `UserPromptSubmit`, `PreToolUse` exit `2` / `permissionDecision: "deny"` |
| [Claude Code skills](https://code.claude.com/docs/en/skills) | official docs | `.claude/skills/`, directory symlinks, 1% / 1,536-char budget, `/compact` loss |
| [Claude Code best practices](https://code.claude.com/docs/en/best-practices) | official docs | Short `CLAUDE.md`, `Stop` hook exit `2`, deterministic hooks vs advisory text |
| [Cursor rules](https://docs.grok.com/build/agents-window/rules) | official docs | `.cursor/rules/*.mdc`, `alwaysApply: true`, non-inlined `@file` references |
| [Cursor rules help](https://docs.grok.com/build/agents-window/help/customization/rules) | official docs | `AGENTS.md`, root `CLAUDE.md`, Tab/Bugbot exclusion |
| [Cursor Terminal UI project-rules](https://docs.grok.com/build/features/project-rules) | official docs | Terminal UI skipping `.gitignore`d rule files |
| [Cursor hooks](https://docs.grok.com/build/agents-window/hooks) | official docs | `.cursor/hooks.json` v1, `sessionStart`, `beforeSubmitPrompt`, `preToolUse`, `stop` |
| [Cursor skills](https://docs.grok.com/build/agents-window/skills) | official docs | `.agents/skills/` and `.cursor/skills/` discovery |
| [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md) | official docs | Root-to-CWD walk, `AGENTS.override.md` precedence, 32 KiB `project_doc_max_bytes` |
| [Codex config reference](https://developers.openai.com/codex/config-reference) | official docs | `project_root_markers`, `project_doc_fallback_filenames` |
| [Codex config basic](https://developers.openai.com/codex/config-basic) | official docs | Workspace trust requirement for `.codex/config.toml` |
| [Codex hooks](https://developers.openai.com/codex/hooks) | official docs | `.codex/hooks.json`, `[features] hooks = true`, trust requirement, events |
| [Codex docs/hooks.md](https://github.com/openai/codex/blob/main/docs/hooks.md) | source code / docs | `SessionStart` injection and `PreToolUse` exit code `2` |
| [Codex skills](https://developers.openai.com/codex/skills) | official docs | `.agents/skills/` discovery across CWD, parents, repo root, `~/.agents/skills` |
| [openai/codex](https://github.com/openai/codex) | source code | Directory symlinks vs `SKILL.md` file symlink loader issues |
| `agy-customizations/SKILL.md` | builtin skill | Antigravity `.agents/rules/*.md` `trigger: always_on` |
| `agy-customizations/docs/rules.md` | builtin skill docs | `AGENTS.md` / `GEMINI.md` walk, `@[label](path)` 24,000-byte cap, 20,000-token `defaultRulesBudget` |
| `agy-customizations/docs/hooks.md` | builtin skill docs | `.agents/hooks.json`, fail-open behavior, exit `0` + protojson `{"decision": "deny"}`, `PreInvocation` |
| `agy-customizations/docs/json_configs.md` | builtin skill docs | `.agents/skills.json`, `.agents/plugins.json`, `.git` boundary stop |
| `docs/notes/runtime-instruction-loading/runtime-instruction-loading-note.md` | repository | Silent discard of rules lacking valid `trigger` frontmatter |
| `docs/notes/quiet-install-runtimes/quiet-install-runtimes-note.md`, `src/setup/runtimes.ts` | repository | Current Antigravity hook gap in `RUNTIME_REGISTRY` |
| `docs/notes/quiet-install-proof/quiet-install-proof-note.md` | repository | `U-runtimes-ignored-load` open verification item |

## Open questions

- **Cursor Agents Window `.gitignore` behavior:** Whether Cursor Agents Window skips `.gitignore`d `.cursor/rules/*.mdc` or `AGENTS.md` (Terminal UI skips `.gitignore`d files; Agents Window behavior is undocumented and needs live verification).
- **Cursor skill symlinks:** Whether Cursor `.cursor/skills/` or `.agents/skills/` follows symlinks into `.wolven-harness/`.
- **Codex `.codex/hooks.json` schema and worktrees:** Exact root vs `"hooks"` wrapper schema precedence in Codex `.codex/hooks.json` and whether `.codex/hooks.json` loads reliably inside git worktrees (where `.git` is a file).
- **Codex `.gitignore`d `AGENTS.md`:** Whether Codex `project_doc` walking reads a `.gitignore`d `AGENTS.md` (gitignored `AGENTS.override.md` is documented as copied to worktrees; plain `AGENTS.md` is unverified).
- **Antigravity gitignored config/rules:** Live test of gitignored `.agents/hooks.json` and `.agents/rules/wolven-router.md` in Antigravity (`U-runtimes-ignored-load` in `docs/notes/quiet-install-proof/quiet-install-proof-note.md`).
