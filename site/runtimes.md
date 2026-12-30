---
description: How setup connects each supported coding agent.
---

# Agent runtimes

A runtime is a coding agent the harness can connect to. `setup` knows nine. Pass any comma-separated list like `--runtimes claude,codex`, or select them when interactive `setup` asks. Only macOS and Linux are supported; the symlinked rows need filesystem symlinks.

The four primary runtimes — `claude`, `cursor`, `codex`, and `antigravity` — get the full three-layer wiring: a Layer 1 inline Cynefin router, a Layer 2 `SessionStart` reminder, and a Layer 3 security-only `PreToolUse` guard that blocks secret files. The five secondary runtimes — `opencode`, `amp`, `copilot`, `gemini`, and `kiro` — keep the marked `AGENTS.md` fallback (`<!-- wolven-harness:start -->` … `<!-- wolven-harness:end -->`) and get no per-runtime rule files.

| Agent | id | Wiring |
| --- | --- | --- |
| Claude Code | `claude` | `.claude/rules/wolven-router.md` (inline router), `CLAUDE.local.md`, `.claude/settings.json` |
| Codex | `codex` | compact marked `AGENTS.md` block, `.codex/hooks.json`, `.codex/config.toml` |
| Cursor | `cursor` | `.cursor/rules/wolven-router.mdc` (`alwaysApply: true`), `.cursor/hooks.json` |
| Antigravity | `antigravity` | `.agents/rules/wolven-router.md` (`trigger: always_on`), `.agents/skills.json`, `.agents/hooks.json` |
| OpenCode | `opencode` | marked `AGENTS.md` fallback |
| Amp | `amp` | marked `AGENTS.md` fallback |
| GitHub Copilot | `copilot` | marked `AGENTS.md` fallback |
| Gemini CLI | `gemini` | marked `AGENTS.md` fallback |
| Kiro | `kiro` | marked `AGENTS.md` fallback |

Skills live under the harness `.agents/skills/`. Each selected runtime gets a `wolven-guide` entry link into that tree; `wolven-guide` connects the rest after you approve each change. `setup` creates only paths that are missing. An existing generated rule file or hook config is left byte-identical, or merged when it is a JSON hook config; a file it cannot merge is reported so `wolven-guide` can add the rules by hand.

## Claude Code

Setup writes `.claude/rules/wolven-router.md` with the inline router, `CLAUDE.local.md` that imports `AGENTS.md` so an existing `CLAUDE.md` cannot shadow it, and `.claude/settings.json` with the `SessionStart` reminder and the `PreToolUse` secret-path guard. It also creates a `wolven-guide` link under `.claude/skills/`. Existing paths are left in place. Docs: [Claude Code](https://code.claude.com/docs/en/skills).

## Codex

Codex reads `.agents/skills/` natively, so setup adds no Codex-specific skills link. Its rules reach it through the compact marked `AGENTS.md` block, kept well under Codex's project-doc cap. Setup writes `.codex/hooks.json` and `.codex/config.toml` with `[features] hooks = true`, and prints a one-line hint to run `/hooks` once to trust the hook config. Docs: [Codex](https://learn.chatgpt.com/docs/build-skills).

## Cursor

Cursor reads `.agents/skills/` natively. Setup writes `.cursor/rules/wolven-router.mdc` with `alwaysApply: true`, so the router applies without globs, and `.cursor/hooks.json` with the `sessionStart` reminder and the fail-closed `beforeReadFile` and `beforeShellExecution` secret-path guard. Docs: [Cursor](https://cursor.com/docs/context/skills).

## Antigravity

Antigravity reads `.agents/skills/` natively and the router from `.agents/rules/wolven-router.md` (`trigger: always_on`). Setup writes `.agents/skills.json` pointing into the harness skills and `.agents/hooks.json` with the `SessionStart` reminder and the `PreToolUse` secret-path guard, which answers with exit `0` and a deny decision. Docs: [Antigravity rules](https://www.antigravity.google/docs/rules?tab=ide).

## Secondary runtimes

OpenCode, Amp, GitHub Copilot, Gemini CLI, and Kiro read `.agents/skills/` natively and reach the standing rules through the marked `AGENTS.md` block. In a quiet install, setup writes no per-runtime rule files for them; when you need native wiring, `wolven-guide` points each one at `AGENTS.md` by hand.
