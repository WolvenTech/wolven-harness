---
name: docs-for-humans
description: "Writes and revises docs a person reads: README files, PR descriptions and the diagrams inside them. Use when drafting or editing any of these. For agent docs (AGENTS.md, skills, rules, harness config) and mixed docs (PRDs, specs, plans, ADRs, notes, deferrals, maps), use docs-for-agents."
---

# Docs for humans

Writes docs for people who skim for their next action. Pick the tone first,
build the structure, write, then scrub.

**Sibling:** `docs-for-agents` covers agent docs and mixed docs.
**Scrub list:** the [plain-speech list](references/plain-speech.md), run last.

Adapted from `writing-for-humans` in `timharris707/skills` (MIT, Copyright (c)
2026 Tim Harris), which builds on Matt Pocock's work in `mattpocock/skills`
(MIT, Copyright (c) 2026 Matt Pocock). The term "process bleed" comes from
`forint573/human-copywrite` (Apache-2.0).

## Scope of the rules

- **Language:** use the language `AGENTS.md` states. If none is stated, match
  existing docs of the same kind. Use English when there are none. Commands,
  paths and identifiers stay as they are, in code formatting.
- **Required structure wins:** a heading, field or table that a template or a
  check requires stays as it is, and these writing rules apply only to the text
  inside it.
- **New and edited text only:** untouched text stays.

## Tone

Each doc class has one tone level. Pick it before drafting.

- **Warm:** README. First person and real opinions; state at least one limit
  of the thing described.
- **Neutral:** PR descriptions. Plain statements, no opinions, no personality.
- **Flat:** diagrams. Labels and captions only, no personality.

## Writing rules

Apply these to every doc class.

- Use sentence case for headings you write.
- Address the reader as "you". Use active voice and present tense.
- Write "must" for requirements and "we recommend" for suggestions.
- Write out Latin abbreviations: "for example", "that is".
- Use numbered lists for sequences. Start each step with an imperative verb,
  put the condition before the instruction, and mark optional steps as optional.
- Write link text that names the target; "click here" tells the reader nothing.
- Give examples meaningful names, such as `b2b-order` or `dev-vm`; skip foo and bar.
- Make every claim checkable: a link, a sourced number, or a behavior the
  reader can try.
- Never invent a user, fact or metric. Leave a visible placeholder such as
  `[TODO: source for the number]` and say so in your report.
- Teach each insider term at its first use.
- Avoid numbers that will rot, or cite their source and date.

## README

Order the README so the reader can stop early and still act.

1. Hook first: what it is and who it is for.
2. Quickest start second: the shortest path to a working result.
3. Full reference last.

Put a paragraph after every heading, before any list. Skip the table of
contents. End every section with a visible next action.

## PR descriptions

A PR description keeps its template's headings and limits; the README order,
paragraph and next-action rules do not apply to it. Say what changed and why,
then how to verify it.

## Diagrams

Draw diagrams in Mermaid. Add short alt text or a caption that states what
the diagram shows.

## Failure modes

Check the draft for each of these by name before the scrub.

- **Agent-register bleed:** compressed agent style (fragments, arrows, tables
  of rules) in copy a person reads. Rewrite as full sentences.
- **Process bleed:** narrating how the doc or code got built. Keep what the
  reader needs now.
- **Clean nothing:** tidy copy with no opinion, limit or choice. Applies only
  at the warm level; add the missing opinion or limit.

## Workflow

Run the steps in order.

1. Classify the doc: class and tone level.
2. Check every fact against the repo and code.
3. Draft the structure: the template's headings for a PR description; hook,
   quickest start and reference for a README.
4. Write, applying the writing rules and the failure-mode checks.
5. Run the plain-speech scrub last, from
   [the list](references/plain-speech.md). Redraft whole sentences.
6. Verify every link resolves, then check that
   `grep -n "$(printf '\342\200\224')" <file>` shows no line you wrote or edited.

## Done when

- [ ] Tone matches the level for the doc class
- [ ] A README has the hook first, the quickest start second and the reference last
- [ ] Every README heading is followed by a paragraph, and every README section ends with a next action
- [ ] A PR description keeps its template's headings and limits
- [ ] Every claim has a link, a sourced number, or a behavior to try
- [ ] No invented user, fact or metric; gaps carry a visible placeholder
- [ ] Agent-register bleed, process bleed and clean nothing checked by name
- [ ] Plain-speech scrub ran as the last writing pass
- [ ] Every link resolves
- [ ] The text you wrote or edited has no em dash (U+2014)
