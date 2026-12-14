---
type: note
title: Model selection for orchestrate subagents
description: Records which model identifiers and selection controls the supported runtimes expose.
status: draft
---

# Model selection for orchestrate subagents

## Question

Which identifiers implement the four ladder rows, and where can the parent select a subagent's model?

## Findings

- Claude Code accepts `opus` and `sonnet` as aliases in the Agent tool's invocation field. The alias resolves through the installed runtime and provider settings. A custom subagent definition accepts a full model ID as well. [Subagent model selection](https://code.claude.com/docs/en/sub-agents#choose-a-model), [Model aliases](https://code.claude.com/docs/en/model-config#model-aliases)
- Codex documents `gpt-6.2-sol` and `gpt-6-luna`, with model selection by explicit request or agent configuration. Use the call's model selector when exposed. [Codex model choice](https://learn.chatgpt.com/docs/agent-configuration/subagents#model-choice)
- Cursor's Grok Build documentation identifies `grok-4.7` as a model ID and documents `composer-2.5` as an exact model ID accepted by an Agents Window subagent definition. Local `cursor-agent --list-models` on version 2026.12.04-3564be9 also listed `composer-2.5` and Grok effort variants such as `grok-4.7-high`. [Grok Build agent config](https://docs.grok.com/build/agents-window/agent-sdk/reference/agent-config), [Agents Window model configuration](https://cursor.com/docs/context/subagents#model-configuration)
- Google documents Gemini 4 Neon and Gemini 4 Hydrogen as the planner and executor defaults in its built-in Orchestrator. Local `agy models` on version 1.5.26 returned the documented `gemini-4-neon-medium` and `gemini-4-hydrogen-medium` IDs. The documented custom subagent `model` field accepts `inherit`, `flash` or `pro`. [Antigravity model selection](https://antigravity.google/docs/models/), [Antigravity CLI model IDs](https://antigravity.google/docs/cli/headless/), [Custom subagents](https://antigravity.google/docs/subagents/#frontmatter-configuration-yaml)

## Sources

| Source | Type | Used for |
| --- | --- | --- |
| Claude Code documentation | Official docs | Runtime aliases and per-call selection |
| ChatGPT Learn | Official docs | Codex model IDs and selection |
| Grok Build documentation | Official docs | Cursor model IDs and custom agents |
| Antigravity documentation | Official docs | Gemini IDs and model controls |

## Open questions

The Antigravity guide does not show that `invoke_subagent` accepts a specific Neon or Hydrogen ID. Cursor's documented custom-agent field does not establish that all Task tool versions expose a per-call selector. Inspect the current tool and any available configured agents before dispatch.
