---
type: adr
title: Named skill agents
description: Give Idea Council, Jury, and The Fool skill-owned agents with a shared Markdown contract and runtime-specific registration.
status: draft
---

# Named skill agents

## Context

Idea Council, Jury, and The Fool delegate work that needs a focused prompt
and separate conversation context. Their hosts also need to check the same
input and output across runtimes. Runtime agent definitions differ in
format, discovery, and permissions.

ADR-007 distinguishes a full install from the quiet bootstrap and limits
standalone installation to the selected skill folders. Agent definitions
need a distribution path that fits each of those entry points.

## Decision

Ship the role prompts and their Markdown input and output contracts inside
each owning skill. Render native definitions from those prompts. Native
files carry runtime headers or settings and use the same role instructions
and Markdown contract as bundled dispatch. Keep the runtime-specific
rendering and destination in the existing runtime registry.

Use a skill-prefixed agent ID such as `idea-council-operator`. Register
definitions for the skills present in the selected install and only for its
selected runtimes. Descriptions identify the owning workflow and its role.
Hosts explicitly delegate to roles as their workflow requires.

Prefer native dispatch when the host can resolve the packaged definition by
its expected ID in a fresh agent context. Preserve an occupied destination,
including files with a different extension that resolve to the same ID and
client-owned symlink parents. If local or higher-priority configuration
shadows the packaged definition, or the host cannot establish which
definition would run, warn and use the bundled prompt. The host passes that
prompt and the role's Markdown input to a fresh generic delegated agent. If
the runtime has no available isolated delegation capability, report the
blocked role to the user.

Pass each agent only the input its role needs. The host checks input before
dispatch and checks the returned Markdown before using it in the workflow.
Native and generic dispatch use the same checks. Missing or malformed
results stay outside the workflow's accepted output. Separate conversation
contexts limit what the host passes to agents. Tool and workspace access
continue to follow the runtime's permissions and trust model.

### Runtime targets

These are documented project destinations and candidate adapters. Verify
discovery and isolated dispatch on the runtime surface before enabling each
adapter. Use bundled dispatch where the installed version, active policy, or
client cannot load and launch the native definition.

| Harness runtime | Native registration evidence |
| --- | --- |
| Claude Code | `.claude/agents/<id>.md` takes YAML frontmatter and a Markdown prompt. The `name` field determines the ID. Discovery can include managed, CLI, nested project and additional workspace definitions. [Claude Code subagents](https://code.claude.com/docs/en/sub-agents) |
| Codex | `.codex/agents/<id>.toml` takes `name`, `description`, and `developer_instructions` in local clients. The agent inherits parent permissions. [Codex subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents) |
| Cursor | `.cursor/agents/<id>.md` takes YAML frontmatter and a prompt in the editor and legacy CLI. Cursor also discovers compatible Claude definitions. [Cursor 2.4 release](https://cursor.com/changelog/2-4) [Project agent file locations](https://docs.grok.com/build/agents-window/subagents#file-locations) |
| OpenCode | `.opencode/agents/<id>.md` takes frontmatter with `mode: subagent` and a Markdown prompt. The path or `name` sets the ID, and configuration can merge with the file. [OpenCode agents](https://opencode.ai/docs/agents/) |
| Amp | Use the built-in Task subagent with the bundled prompt. Amp's custom subagents are exposed by installed plugins. [Amp models and subagents](https://ampcode.com/docs/models-and-subagents) [Amp plugins](https://ampcode.com/docs/customize/plugins) |
| GitHub Copilot | `.github/agents/<id>.agent.md` is a Copilot CLI project agent profile. User profiles can override the same project ID. [Copilot CLI custom agents](https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli) |
| Gemini CLI | `.gemini/agents/<id>.md` takes YAML frontmatter and a Markdown prompt. Subagents can be disabled per configuration. [Gemini CLI subagents](https://geminicli.com/docs/core/subagents/) |
| Kiro | `.kiro/agents/<id>.md` is a custom agent for the current Kiro IDE and CLI v3 in trusted workspaces. JSON profiles can occupy the same ID. [Kiro custom agents](https://kiro.dev/docs/custom-agents/) [Kiro subagent invocation](https://kiro.dev/docs/chat/subagents/) |
| Antigravity | `.agents/agents/<id>.md` is discovered at the workspace root. The documented `invoke_subagent` tool starts with separate context. [Antigravity custom subagents](https://antigravity.google/docs/subagents/) |

### Installation and repair

- Full repository `setup` creates missing native definitions at the
  selected runtime's project paths. Keep existing paths and shared runtime
  configuration intact. Outside a repository, the existing setup mode
  installs core skills and their skills wiring.
- Quiet `setup` installs bundled assets in the harness home and creates
  the existing bootstrap links. Native registration happens during the
  explicit runtime connection in `harness-init`, under its existing
  approval and machine-local wiring rules.
- Standalone `skills` carries the prompts inside selected skill folders.
  Both project and global standalone installs use bundled dispatch.
- `doctor` reports wiring status without writing files. A preserved
  collision is a warning with the affected path and bundled dispatch
  guidance. `harness-doctor` can restore missing registration or refresh
  recognized stale forms through its existing per-path consent. Preserve
  local edits and use bundled dispatch if they prevent exact resolution.
- Uninstall enumerates individual native entries that the harness can
  positively identify from its installation evidence. An ID, matching
  bytes or a wiring record alone is insufficient. Verify the path and
  its ownership again before removal. Preserve modified, ambiguous or
  client-owned entries and shared runtime folders.

## Consequences

The same role contract applies to an installed native definition and to a
generic delegated worker. Runtime adapters can be added as their discovery
and dispatch behavior is verified. Each adapter needs evidence that the
installed definition launches with separate context and returns output the
host accepts. Installation coverage includes quiet bootstrap and connection,
full setup, standalone copies, same-ID shadowing, reruns, repair, and
preservation of unknown files during uninstall.
