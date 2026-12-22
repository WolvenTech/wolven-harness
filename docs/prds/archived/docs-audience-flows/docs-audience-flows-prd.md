---
type: prd
title: Docs written for their reader
description: Ships docs-for-agents and docs-for-humans to every consumer as core skills and routes each doc-writing harness flow through the one that matches the doc's reader, so a doc a flow writes can be read cold.
status: deprecated
---

# Docs written for their reader

## Problem

- **Who:** Anyone who opens a doc a harness flow wrote without having been in the session: the Human who approves or maintains it, and the agent that loads it next.
- **Pain:** The doc is hard to read cold. The flows set where a doc goes and which sections it has, but not how to write it for its reader.
- **Why now:** Two consumer repos, `marketing-site` and `commerce-dev-infra`, already added their own writing skills, `docs-for-agents` and `docs-for-humans`, to fill this gap.
- **Evidence:** No shipped skill mentions a writing standard for its reader. `docs/WRITING-PROFILE.md` covers only layout, frontmatter, status and filenames. The one human version of a PRD, spec or plan is the approval summary, which exists only in chat. "Hard to read cold" is the Human's judgment, confirmed on 2026-12-22, not a measurement.

This PRD uses these terms:

- **Agent doc:** a doc an agent loads to decide what to do: `AGENTS.md`, a `SKILL.md`, a skill reference or a rule.
- **Mixed doc:** a doc written for agents that a person also reads: a PRD, spec, plan, ADR, note, deferral or map.
- **Human doc:** a doc written for a person: a README or a pull request description.
- **In short block:** a `> **In short:**` blockquote that opens a long section of a mixed doc. It holds one short paragraph, small table or Mermaid diagram that a person can read cold.

## Goals

- Every doc a shipped flow writes goes through the writing skill for its reader.
  - Success signal: each shipped skill that writes an agent, mixed or human doc names the matching writing skill at its writing step.
- A person can read a PRD, spec or plan cold, in the file and in chat.
  - Success signal: every long section opens with an In short block, and the approval summary reuses those blocks.
- The writing skills work in any consumer repo as shipped.
  - Success signal: neither skill names a tracker, a language or a path that only one repo has.

**Non-goals**

- Moving `marketing-site` and `commerce-dev-infra` onto the shipped copies.
- Rewriting docs or skills that already exist, beyond the templates the flows copy from.
- A validator that checks writing style.

## User stories

> **In short:** Setup installs both writing skills. Each flow then picks one by who reads the doc.
>
> | Doc | Writing skill |
> | --- | --- |
> | PRD, spec, plan, ADR, note, deferral, map, `AGENTS.md`, skill stub | `docs-for-agents` |
> | README, pull request description | `docs-for-humans` |
>
> Long sections of a PRD, spec or plan open with a plain summary like this one, and the approval summary in chat reuses it.

### US-1: Get the writing skills with the harness

**As a** person setting up the harness,
**I want** both writing skills installed with it,
**so that** my repo has a writing standard without building one.

Traces to goal: The writing skills work in any consumer repo as shipped.

#### AC-1.1: Installed as core

**Given** a repo with no harness
**When** `setup` runs with any choice of optional skill sets, including none
**Then** `docs-for-agents`, `docs-for-humans` and the list of writing tells they share are installed, and every path the two skills point to resolves.

#### AC-1.2: An existing copy is kept

**Given** a repo that already has its own `docs-for-agents` or `docs-for-humans` where `setup` would install one
**When** `setup` runs
**Then** the repo's copy stays unchanged.

#### AC-1.3: The doc follows the repo's language

**Given** a doc to write
**When** a writing skill picks the language
**Then** it uses the language `AGENTS.md` states. If none is stated, it matches existing docs of the same kind, and it uses English when there are none. Commands, paths and identifiers stay as they are.

### US-2: Flows write for the right reader

**As a** Human running a harness flow,
**I want** the flow to use the writing skill for the doc's reader,
**so that** I don't have to ask for a rewrite.

Traces to goal: Every doc a shipped flow writes goes through the writing skill for its reader.

#### AC-2.1: Agent and mixed docs

**Given** both writing skills are installed
**When** a flow writes or edits a PRD, spec, plan, ADR, note, deferral, map, `AGENTS.md` or skill stub
**Then** it follows `docs-for-agents` while writing.

#### AC-2.2: Human docs

**Given** both writing skills are installed
**When** a flow writes or edits a README or a pull request description
**Then** it follows `docs-for-humans`, including the final pass against the list of writing tells.

#### AC-2.3: The writing skill is missing

**Given** a flow's skill was installed on its own, without the writing skills
**When** the flow writes a doc
**Then** it still writes the doc from its own template, and its reply names the writing skill that did not run.

#### AC-2.4: Required structure wins

**Given** a doc whose template or checks require a certain heading, field or table
**When** a writing rule would change that structure
**Then** the structure stays, and the writing rule applies only to the text inside it.

### US-3: Read a PRD, spec or plan cold

**As a** Human approving or revisiting a PRD, spec or plan,
**I want** a plain version of each long section in the file,
**so that** I can follow it without decoding the part written for agents.

Traces to goal: A person can read a PRD, spec or plan cold, in the file and in chat.

#### AC-3.1: Long sections open with an In short block

**Given** a PRD, spec or plan being written
**When** a `##` section has more than three paragraphs or holds a long table
**Then** it opens with an In short block that adds no fact the rest of the section lacks.

#### AC-3.2: Short sections get none

**Given** a `##` section of three paragraphs or fewer and no long table
**When** the doc is written
**Then** the section has no In short block.

#### AC-3.3: The chat summary reuses the blocks

**Given** a draft PRD, spec or plan ready for approval
**When** the flow presents the approval summary
**Then** the summary is built from the file's In short blocks, and still shows everything the approval summary requires today, including the decision requested.

### US-4: Templates follow the rules

**As a** Human reading a new doc,
**I want** the template it came from to follow the writing rules,
**so that** each new doc doesn't start with text the rules reject.

Traces to goal: Every doc a shipped flow writes goes through the writing skill for its reader.

#### AC-4.1: Clean doc templates

**Given** the shipped templates for PRDs, specs, plans, ADRs, notes and pull request bodies
**When** a flow copies one
**Then** the text it copies has no em dash, and its headings and fields are the same as before.

#### AC-4.2: Everything else is left alone

**Given** the docs and skills that exist today
**When** this work ships
**Then** a file changes only if it is one of those templates, a skill that writes docs, or a place that must list or describe the two new skills.

## Scope

**In**

- Both writing skills and their shared list of writing tells, with the Linear parts and the English-only rule removed, and credit to the MIT sources they adapt.
- The writing step of each shipped flow that writes an agent, mixed or human doc.
- The approval summary for PRDs, specs and plans.
- The shipped doc templates named in AC-4.1.
- This repo's own installed copies, its skills list and the public guide's skills page.

**Out**

- `prototype`, `handoff`, `the-fool` and `the-jury`, which stay as they are.
- Review findings, thread replies, round summaries and commit messages, which keep their current formats.
- Lists of writing tells in languages other than English.

## Open questions

None

## Handoff

After approval → `code-spec`. This PRD does not authorize implementation.
