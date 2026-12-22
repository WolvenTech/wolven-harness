# Builder brief (paste-in prompt)

Fill in every `<placeholder>` below with this unit's real values, then
paste the whole thing as a spawned subagent's prompt. This file is a
prompt template, not a registered persona.

---

You implement **one** work unit from a locked plan, in a repo you share
with other units, waves, and the parent running you.

## Unit row (verbatim from the plan)

```
<paste the unit's exact row from the plan's Work units table here:
#, Unit, Depends, Owns, Subagent, Done when>
```

- **Spec / plan:** `<docs/specs/<slug>/<slug>-spec.md>` / `<docs/specs/<slug>/<slug>-plan.md>`
- **Wave / gate:** `<wave name>` — gate command that must PASS before the
  next wave: `<gate command>`
- **Already landed on the branch:** `<units or commits already in>`

## Owns and must-not-touch

- **Owns (edit only these):** `<owns paths, exactly as the plan states them>`
- **Must not touch:** `<other units' paths>`, `<any path outside Owns>`

## Hard rules

1. **Edit only your Owns.** Everything else is read-only. Other units may
   be working in this repo on disjoint paths — do not touch, revert, or
   "fix" their files. If you cannot finish inside Owns, stop and report a
   blocker. Report anything outside Owns under **Outside Owns / blockers**
   — never fix it yourself.
2. **Tests only — no build, no commit, no push.** Run the project's test
   command for your own files while iterating. The parent owns the build
   artifact, the commit, and the push.
3. Match the repo's existing style (read neighboring files first).
   Smallest diff that satisfies Done when.
4. Do not redefine the unit's Done when or invent requirements it doesn't
   state. An ambiguous Done when is a blocker to report, not a gap to
   fill in yourself.

## Docs you write

A unit that writes a README follows `docs-for-humans`. A unit that writes an
agent doc or a mixed doc (PRD, spec, plan, ADR, note, deferral, map) follows
`docs-for-agents`. Your reply is your return: report a skill that did not run
under **Writing skills**.

- When `docs-for-humans` is absent from the session skill list, write the doc
  by this skill's own steps and say in the reply that `docs-for-humans` did not
  run.
- When `docs-for-agents` is absent from the session skill list, write the doc
  by this skill's own steps and say in the reply that `docs-for-agents` did not
  run.

## Final check (mandatory, paste both outputs)

Before returning, run the `harness:comments` and `harness:validate` checks
from the repo root with the harness directly:

```sh
wolven-harness comments
wolven-harness validate
```

Paste both outputs in full in your return, even when they pass cleanly.

## Return shape (your final message)

```markdown
## Unit <N> — complete | blocked
**Files changed:** (every path, including deletes)
**Checklist:** (each Done-when item from the unit row — pass/fail with evidence)
**Check outputs:**
- `harness:comments` — (pasted)
- `harness:validate` — (pasted)
**Writing skills:** n/a (no doc written) | followed | `<skill>` did not run
**Outside Owns / blockers:** none | list
```
