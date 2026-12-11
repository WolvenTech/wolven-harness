---
type: spec
title: Orchestrate model selection review fixes
description: Pins the override lookup anchor and the required notices before model fallback.
status: deprecated
---

# Orchestrate model selection review fixes

The [original spec](orchestrate-spec.md) remains in force. Round 1 found three violations of its frozen obligations.

| Finding | Obligation | Proof |
| --- | --- | --- |
| Quiet path | AC-2.3 resolves the override path from the repository root. | The quiet setup test checks the mapped lookup sentence in the installed reference. |
| Same-tier notice | AC-2.4 announces that no lower tier is known before using the parent's exact model or native inheritance. | The skill contract test pins the notice on the same-tier path. |
| Unavailable model | The spec's external-dependency landing requires a usable model or permission to use an available default before dispatch when any selected model is unavailable. | The skill contract test pins the recovery rule under native spawn controls with all selection sources in scope. |

## Gates

Run the targeted tests, regenerate known forms and run the full repository gate from the original spec. Runtime selection controls, CLI behavior and config are governed by the original spec.
