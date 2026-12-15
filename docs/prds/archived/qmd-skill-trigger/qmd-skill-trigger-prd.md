---
type: prd
title: QMD skill trigger and structured query guidance
description: Make the QMD skill description proactive and add an explicit skill-load callout and worked structured query example to the always-applied QMD-first rule so agents use QMD instead of falling back to shell grep.
status: deprecated
---

# QMD skill trigger and structured query guidance

## Problem

- **Who:** AI agents and developers working in this repository and in consumer repositories running the Wolven harness.
- **Pain:** The QMD skill's discovery description currently reads like a generic note-taking utility and waits for an explicit user request ("Use when users ask to find notes, retrieve documents, inspect a wiki, answer from indexed markdown, or set up QMD access"). Meanwhile, the always-applied QMD-first standing rule ends with a bare skill name reference and shows no worked structured query example. As a result, agents skip loading the QMD skill, avoid structured queries, and fall back to repetitive shell `grep`/`cat`/`sed`/`head` commands to search repository documentation.
- **Why now:** Harness consumers rely on QMD as the primary path for finding architecture decisions, PRDs, specs, notes, and deferrals before acting or searching the web. When skill discovery silently misses, every session pays extra tool latency and risks missing settled decisions despite QMD and the standing rule being installed.
- **Evidence:** GitHub Issue #105 reports a consumer session (2026-11-25, harness v0.4.0) where an agent executed ~190 shell commands (~135 `grep`/`cat`/`sed`/`head` calls), only 4 lexical `qmd search` calls, 0 structured `qmd query` calls, and never loaded the `qmd` skill.

grilling did not run.

## Goals

- Trigger proactive loading of the QMD skill whenever an agent searches repository decisions or drafts planning documents — success signal: the QMD skill description frames its scope around repository decisions and documents (ADRs, PRDs, specs, notes, deferrals), specifies structured `qmd query` ADRs-first, and triggers before answering repository questions, before drafting or changing a PRD, spec, ADR, plan, or map, and before using the web.
- Equip the always-applied QMD-first standing rule with an explicit skill-load directive and a worked structured query example — success signal: the standing rule explicitly tells agents to load the QMD skill before their first search in a session and includes one worked structured `qmd query` example (`intent:`, `lex:`, `vec:`, `hyde:`), while preserving index readiness, ADR-first ordering, tool-failure reporting, and quiet-install path portability.
- Enable clean, non-destructive upgrades for existing consumer repositories — success signal: fresh installs receive the updated skill and rule immediately, upgrading installs with unmodified prior copies classify those files as stale (refreshable via the harness doctor workflow), and locally customized copies remain classified as edited so user changes are never silently overwritten.

**Non-goals**

- Chaining standalone workflow skills (such as PRD drafting, spec authoring, and ADR management) to explicitly invoke or load the QMD skill before measuring whether fixing the QMD skill description and always-applied rule resolves the trigger gap.
- Rewriting the QMD skill's workflow body, search procedures, or anti-patterns beyond its discovery description.
- Modifying the upstream QMD CLI, its query expansion model, or local index storage behavior.
- Changing harness setup, quiet-install path mapping, or drift-detection code, since existing mechanisms already handle template updates and drift classification.

## User stories

### US-1: Proactive QMD skill discovery

**As an** AI agent starting work in a harness-managed repository,
**I want** the QMD skill description to clearly state that it searches this repository's decisions and docs using structured queries ADRs-first before answering, drafting planning documents, or searching the web,
**so that** I load the QMD skill proactively instead of waiting for an explicit user search request or falling back to raw shell search.

Traces to goal: Trigger proactive loading of the QMD skill whenever an agent searches repository decisions or drafts planning documents

#### AC-1.1: Proactive trigger phrasing for repository decisions and planning work

**Given** an agent is about to answer a question the repository might already answer, draft or change a PRD, spec, ADR, plan, or map, or consult the web
**When** the agent evaluates available skill descriptions
**Then** the QMD skill description identifies repository decisions and docs (ADRs, PRDs, specs, notes, deferrals), specifies structured `qmd query` ADRs-first, and directs use in those situations without waiting for an explicit user request to search notes.

#### AC-1.2: Skill description stays catalog-safe and consistent across copies

**Given** the updated QMD skill metadata is checked by skill contract validation and listed in the repository's skills summary table
**When** the description is parsed and rendered
**Then** it is non-empty, contains no pipe (`|`) characters that would break Markdown table columns, and matches across the active skill copy, the packaged template copy, and the repository's skills catalog entry.

### US-2: Actionable always-applied QMD-first rule

**As an** AI agent reading the always-applied QMD-first rule at session start,
**I want** an explicit instruction to load the QMD skill before my first search and one worked structured query example right inside the rule,
**so that** I both load the full skill syntax and immediately know how to format a structured query with `intent:`, `lex:`, `vec:`, and `hyde:`.

Traces to goal: Equip the always-applied QMD-first standing rule with an explicit skill-load directive and a worked structured query example

#### AC-2.1: Explicit skill-load callout and worked structured query example

**Given** a session loads the always-applied QMD-first rule
**When** the agent follows the rule before its first repository search
**Then** the rule instructs the agent to load the QMD skill before its first search in a session (explaining that it holds query syntax and anti-patterns) and displays one worked structured `qmd query` example with `intent:`, `lex:`, `vec:`, and `hyde:`, while keeping index readiness checks, ADR-first ordering, and tool-failure reporting intact.

#### AC-2.2: Quiet-install path portability remains unbroken

**Given** a consumer repository uses a quiet install whose harness documents live inside an isolated harness home directory
**When** the updated QMD-first rule is installed and checked for path mapping and drift
**Then** the added example and directive introduce no unmapped repository-root documentation paths and produce zero drift warnings on a clean quiet install.

### US-3: Safe upgrade classification for existing installs

**As a** maintainer upgrading a consumer repository to the new harness release,
**I want** unmodified prior copies of the QMD skill and QMD-first rule to be recognized as stale rather than locally edited,
**so that** the harness doctor workflow can safely refresh them while continuing to protect any local customizations.

Traces to goal: Enable clean, non-destructive upgrades for existing consumer repositories

#### AC-3.1: Unmodified prior templates classify as stale and refresh to clean

**Given** a consumer repository contains unmodified copies of the QMD skill and QMD-first rule from an earlier shipped version
**When** the harness doctor drift check runs after upgrading
**Then** both files are classified as stale (matching a known prior template) rather than locally edited, and refreshing them to the current templates clears all drift warnings.

#### AC-3.2: Locally edited copies remain protected as edited

**Given** a consumer repository contains custom local edits to the QMD skill or QMD-first rule
**When** the harness doctor drift check runs after upgrading
**Then** each customized file is classified as locally edited rather than stale so the upgrade workflow requires human review instead of silently overwriting local edits.

## Scope

**In**

- Rewrite the QMD skill discovery description across the packaged template, repository live copy, and repository skills summary table.
- Update the QMD-first standing rule across the packaged template, repository live copy, and Cursor always-applied rule copy to replace the bare skill pointer with an explicit first-search load directive and add one worked structured `qmd query` example.
- Record the updated template forms alongside all previously shipped forms so upgrade drift detection classifies prior unmodified copies as stale.
- Add automated contract and upgrade-drift tests verifying the new description, rule guidance, quiet-install compatibility, and drift classification.

**Out**

- Chaining `create-prd`, `code-spec`, and `adr` skills to load `qmd` (deliberately refused until post-fix evidence shows a need).
- Editing the QMD skill body beyond its discovery description.
- Changing CLI setup, doctor, or path-mapping implementation logic.
- Modifying upstream QMD tooling or index configuration.

## Open questions

None.

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
