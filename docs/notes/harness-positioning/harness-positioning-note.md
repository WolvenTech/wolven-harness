---
type: note
title: Positioning the harness against Anthropic's agent guidance and the ICM paper
description: Anthropic's posts and the ICM paper agree that agents work best with plain files, context loaded only when needed, and staged checks rather than frameworks; each principle matches a harness feature, which the one-pager pitch is built on.
status: draft
---

# Positioning the harness against Anthropic's agent guidance and the ICM paper

## Question

What do Anthropic's published engineering posts and the ICM paper ("Interpretable Context Methodology") say about structuring agent work? Which of those claims can the harness honestly point to as the basis for its pitch? What must the pitch avoid claiming?

## Findings

### Anthropic: start simple, avoid frameworks

- Anthropic recommends "finding the simplest solution possible, and only increasing complexity when needed. This might mean not building agentic systems at all." ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))
- The same post says frameworks "often create extra layers of abstraction that can obscure the underlying prompts and responses", and advises starting "by using LLM APIs directly". ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))
- It separates workflows, "orchestrated through predefined code paths", from agents, which "dynamically direct their own processes and tool usage". ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))
- Its three principles are simplicity, transparency ("explicitly showing the agent's planning steps"), and a carefully built agent-computer interface. ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))
- The post dates from Dec 2024, and a banner on it now says much of the tooling it describes has changed. ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))

### Anthropic: context is finite, so load it just in time

- Context "must be treated as a finite resource with diminishing marginal returns". The goal is "the smallest possible set of high-signal tokens". ([Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents))
- "Folder hierarchies, naming conventions, and timestamps all provide important signals". Agents keep lightweight identifiers such as file paths and load the data behind them at runtime. ([Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents))
- Structured note-taking means the agent writes notes "persisted to memory outside of the context window". ([Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents))
- The same post reports that a multi-agent research system "showed a substantial improvement over single-agent systems on complex research tasks". Anthropic is not against agents or sub-agents. ([Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents))

### Anthropic: skills are folders loaded progressively

- Skills are "organized folders of instructions, scripts, and resources that agents can discover and load dynamically". Each one is a directory holding a `SKILL.md` that has `name` and `description` frontmatter. ([Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills))
- Progressive disclosure is "the core design principle" of skills, in three levels:
  - Only the name and description load up front.
  - The body loads when the skill is relevant.
  - Linked files load only when needed.

  ([Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills))
- Agent Skills became an open standard on Dec 18, 2025. ([Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills))

### The ICM paper and repo

- The paper's title is "Interpretable Context Methodology: Folder Structure as Agentic Architecture", by Van Clief and McDermott (Mar 2026). Its abstract names the method "Model Workspace Protocol". ([arXiv 2603.16021](https://arxiv.org/abs/2603.16021))
- The paper says the method "replaces framework-level orchestration with filesystem structure". "Numbered folders represent stages", and multi-agent frameworks add "engineering overhead that the problem does not require" for sequential, human-reviewed work. ([arXiv 2603.16021](https://arxiv.org/abs/2603.16021))
- The abstract reports no benchmark or evaluation. ([arXiv 2603.16021](https://arxiv.org/abs/2603.16021))
- The repo's skill sets fixed rules for each workspace:
  - A root `AGENTS.md` that only routes.
  - A `CONTEXT.md` contract in each working folder.
  - Status kept on disk.
  - A check at the end of every step, where a failed check stops the run.
  - A "walk test": an agent with no memory must be able to orient from the files alone.

  ([icm-architect](https://github.com/RinDig/icm-architect))
- The repo names its own weak spots: real-time multi-agent collaboration, high-concurrency multi-user serving, and automated branching mid-pipeline. ([icm-architect SKILL.md](https://github.com/RinDig/icm-architect))
- Neither the ICM repo's README and SKILL.md nor the paper's abstract mentions Anthropic. ([icm-architect](https://github.com/RinDig/icm-architect), [arXiv 2603.16021](https://arxiv.org/abs/2603.16021))

### How each principle maps to the harness

- **No framework.** The harness is a CLI that writes plain markdown, and its only runtime dependencies are `yaml` and `@clack/prompts` (`AGENTS.md`, Rules). It connects the same skills to several coding agents (`src/setup/runtimes.ts`).
- **Context loaded only when needed.**
  - `AGENTS.md` routes the agent to skills and docs.
  - Skills use the standard `SKILL.md` format (`templates/.agents/skills/`).
  - The `qmd-first` rule searches local docs, ADRs first, before the web (`.agents/rules/qmd-first.md`).
- **Memory on disk.** Decisions, requirements, specs, notes and deferrals each live in a fixed folder layout (`docs/WRITING-PROFILE.md`).
- **Stages with checks.**
  - Work moves through stages: spec, plan, execute, then commit (`README.md`, Harness Init).
  - `validate` enforces the writing profile and architecture claims (`src/validate/`).
  - `comments` judges added comment lines (`src/comments/`).
  - `harness-score` rates the repo from L0 to L4 (`src/setup/harness-score.ts`).
- **Upkeep, which ICM lacks.** ICM scaffolds a workspace once. The harness also maintains its install:
  - `doctor` detects drift after an upgrade (`src/doctor/drift.ts`).
  - `setup` creates only missing paths and never edits a consumer's `AGENTS.md` (`AGENTS.md`, Rules).

### What the pitch must not claim

- Anthropic does not endorse the harness. The safe wording is "follows Anthropic's published guidance". ([Building effective agents](https://www.anthropic.com/engineering/building-effective-agents))
- Anthropic does not say agents are bad. The pitch says "simple first", not "anti-agent". ([Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents))
- The ICM paper is cited for the idea, not as proof, because its abstract reports no results. ([arXiv 2603.16021](https://arxiv.org/abs/2603.16021))

## Sources

| Source | Type | Used for |
|--------|------|----------|
| https://www.anthropic.com/engineering/building-effective-agents | official docs | Start simple, framework warning, workflows vs agents, three principles |
| https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents | official docs | Context as a finite resource, filesystem signals, notes on disk, multi-agent result |
| https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | official docs | Skills as folders, progressive disclosure, open standard |
| https://arxiv.org/abs/2603.16021 | paper (abstract only) | ICM claims, title, lack of reported results |
| https://github.com/RinDig/icm-architect | source code | ICM invariants and its stated limits |
| `README.md`, `AGENTS.md`, `src/`, `templates/.agents/skills/` | source code | Harness features in the mapping |

## Open questions

- Only the paper's abstract was read, so whether its body has results or mentions Anthropic is unknown.
- The pitch has no evidence of its own yet. A before/after `harness-score` on a real repo would be the strongest proof point.
