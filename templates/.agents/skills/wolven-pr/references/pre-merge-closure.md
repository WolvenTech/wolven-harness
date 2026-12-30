# Pre-merge closure

Use this checklist when the Human asks for an initiative PR to be ready for merge. Complete it after implementation, review and CI converge on the current head.

1. Check the approved artifacts and current branch. Keep root `.specs/` artifacts in their TLC-managed layout and follow the active spec skill's closeout. For completed legacy PRDs or specs subject to a repository archive convention, archive only the agreed scope and update affected links.
2. Confirm any in-force ADR status through `wolven-adr`. Preserve drafts and unresolved decisions. Run repository validation and the required gates.
3. Use `wolven-pr` for any needed commit and separately confirmed push. Recheck the resulting head, unresolved blockers and required checks through `wolven-review`. Tick closure only with evidence for that head. Leave merge to the Human.
