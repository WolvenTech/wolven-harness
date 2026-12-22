---
name: docs-for-agents
description: "Writes and revises agent docs (AGENTS.md, SKILL.md and skill references, rules, comments and description fields in harness config) and mixed docs (PRDs, specs, plans, ADRs, notes, deferrals, maps). Use when creating or editing any of these. For README files, PR descriptions and the diagrams inside them, use docs-for-humans."
---

# Docs for agents

Every doc an agent loads is a behavior lever. Write it to change what the agent
does next.

**While writing:** apply the
[plain-speech list](../docs-for-humans/references/plain-speech.md).
**Sibling:** `docs-for-humans` owns README files, PR descriptions and the
diagrams inside them.

Adapted from `writing-for-agents` in `timharris707/skills` (MIT, Copyright (c)
2026 Tim Harris), which builds on Matt Pocock's work in `mattpocock/skills`
(MIT, Copyright (c) 2026 Matt Pocock).

## Scope of the rules

- **Language:** use the language `AGENTS.md` states. If none is stated, match
  existing docs of the same kind. Use English when there are none. Commands,
  paths and identifiers stay as they are.
- **Required structure wins:** a heading, field or table that a template or a
  check requires stays as it is, and these writing rules apply only to the text
  inside it.
- **New and edited text only:** untouched text stays.

## Budgets

Each doc spends two budgets:

- **Context load:** every loaded line is paid on every turn.
- **The Human's cognitive load:** the Human reviews and maintains the doc.

A line earns its place only when it changes behavior on at least one budget.

## Agent rules

1. **Trigger first.** In descriptions and pointers, open with when to act. A
   skill `description` is the exception: say in the third person what the skill
   does, then "Use when" and its triggers. Name one trigger per branch. Cut
   identity the body already carries.
2. **Pointer wording decides reach.** If the agent misses material behind a
   pointer, sharpen the pointer's wording before inlining the material.
3. **Information ladder.** Place each piece of content on one rung:
   - in-file step;
   - in-file reference section;
   - disclosed reference file behind a pointer.

   Inline what every branch needs; disclose what only some branches reach.
4. **Co-locate.** Keep a concept's definition, rules and caveats together.
5. **Steps end on a done criterion.** Each step states what done looks like,
   clearly enough to check and firmly enough to demand.
6. **Split a skill only** by sequence across a real context boundary, or by
   invocation path. Otherwise keep one file.
7. **Reuse pretrained terms.** Prefer a word the model already knows over a
   coined one.
8. **Prompt the positive.** State the target behavior. Use a prohibition only
   as a hard guardrail, and pair it with the positive target.
9. **Single source of truth.** A restatement is a cache. Cache only what the
   agent cannot find by looking; otherwise point to the source.
10. **No-op test.** Delete any sentence the model would follow without it.
11. **Remove stale lines.** When behavior changes, delete the lines that
    described the old behavior in the same edit.

## Config comments and descriptions

In harness YAML, JSON and hook scripts, only comments and `description` fields
are in scope.

- **Comments:** follow `.agents/rules/comments.md`.
- **`description` fields:** trigger first, then what to do.

## Mixed docs

PRDs, specs, plans, ADRs, notes, deferrals and maps serve the agent and a
person reading cold.

- A `##` section with more than three paragraphs, or with a table of more than
  ten rows, opens with a `> **In short:**` blockquote.
- The blockquote holds one short paragraph, small table or Mermaid diagram that
  a person can read cold.
- It adds no fact the section lacks.
- A shorter section gets none.
- Write it in the doc's language, in a neutral tone.
- The rest of the section follows the agent rules unchanged.

Frontmatter, status and filename rules live in `docs/WRITING-PROFILE.md`.

## Done when

- [ ] Descriptions and pointers front-load triggers and name each branch.
- [ ] Each piece of content sits on a deliberate rung of the ladder.
- [ ] Every step ends on a done criterion.
- [ ] No meaning lives in two places.
- [ ] Every prohibition is paired with its positive target or is a hard guardrail.
- [ ] The text you wrote or edited has no em dash (U+2014).
- [ ] The no-op test has run on every sentence you wrote or edited.
- [ ] Mixed docs have an In short block on every long `##` section, and none on short ones.
- [ ] `wolven-harness validate` passes.
