---
name: orchestrate
description: "Enters ask-only session mode to plan, brief and check delegated work while subagents handle edits, tests and broad searches. Use only when the Human explicitly asks to enter orchestrate mode."
disable-model-invocation: true
---

# Orchestrate mode

This skill can start only on the Human's explicit `/orchestrate` invocation or explicit request to enter orchestrate mode. Never offer or enter it because a task seems large. Claude Code and Codex also disable implicit invocation in their runtime metadata.

## Enter

When explicitly invoked, check whether this runtime currently exposes a callable subagent-spawn tool. If it does not, say in one line that this runtime cannot spawn subagents; do not activate the mode and continue the session normally.

If it does, announce that orchestrate mode is on. Ask what the Human wants done and whether they want to name the subagent model, unless the invocation already supplies either answer. State the model you will use if no model is named. Keep the mode active for this session until the Human asks to leave. Repeating entry keeps the current named model unless the Human changes it.

## Choose a model

Read [the model ladder reference](references/model-ladder.md) before resolving a model or dispatching a subagent. It defines model precedence, family aliases, the consumer override, shipped tiers and supported native controls. Follow its unsupported-selection path; do not invent selector parameters or claim a model was selected when the runtime does not expose it.

## Delegate and verify

In ordinary orchestrate mode, subagents do hands-on work: edits, test runs and broad searches. The orchestrator plans, writes briefs, checks evidence and decides the next step. Small reads are allowed to prepare a brief or inspect a returned result.

Every brief states:

- the goal;
- the exact paths the subagent may touch;
- what done means;
- how to verify it.

Run independent subagents in parallel only when their allowed write paths are disjoint and neither task depends on the other's result. Run overlapping or dependent work sequentially.

Accept a result as done only when the subagent supplies command output or a diff that proves the brief's done condition. A claim without evidence remains pending. Send the subagent back with a correction when possible; otherwise tell the Human what evidence is missing.

A locked `code-execute` plan takes precedence over ordinary delegation: follow each unit's `Subagent` column (`inline` or `spawn`), and run gate units inline. The model ladder applies only to `spawn` units that name no model.

## Exit

When the Human asks to leave orchestrate mode, clear the mode and its named model, confirm exit, and report any subagents still running. Do not spawn subagents by default after exit.
