---
description: Install the harness and connect it to your repo with one setup run.
---

# Installation

Install `@wolven-tech/harness` globally, then run `wolven-harness setup` at a Git repository's top level or in a folder outside every repository. At your repo root, setup does a quiet install under `.wolven-harness/`; outside a repository, it installs the core skills and links for the coding agents you selected. Ask your agent to run the `wolven-guide` skill later for updates, diagnostics, removal, skill selection, and ADR audits.

## What happens

`setup` presents one summary — including the exact short marked block it will insert into your root `AGENTS.md` — and asks for a single ok. After that ok it runs in two phases:

1. **Phase 1 (local, atomic):** copies the harness into `.wolven-harness/`, writes or updates one marked block in `AGENTS.md`, and wires the four primary runtimes (Claude Code, Cursor, Codex, Antigravity). The five secondary runtimes keep the `AGENTS.md` fallback. Pass `--offline` to run this phase alone.

   ```markdown
   <!-- wolven-harness:start -->
   ...harness section...
   <!-- wolven-harness:end -->
   ```

   Everything outside those markers is preserved untouched, and re-running `setup` updates the block in place without duplicating it.

2. **Phase 2 (best-effort, network):** fetches the `tlc-spec-lean` and `tlc-spec-driven` skills from their upstream, and checks for `qmd` on `PATH` (running `qmd update` when present, or printing the one-line install command when absent). Failures here warn without corrupting the Phase 1 install.

Existing ADRs stay where they are: `setup` detects common ADR folders and indexes them, and `validate` enforces strict rules only on harness ADRs.

## Check the setup

```sh
wolven-harness validate
```

A full install also has `setup` add the `harness:validate`, `harness:comments` and `harness:score` package scripts when they are missing; `harness:validate` runs the same check, whatever package manager the install recorded. A quiet install adds no scripts. Existing scripts are preserved.

Migration is complete when validation exits 0 with no legacy warnings left and no `adr-status-mismatch`. A superseded ADR is never kept `stable`: it gets a successor and is deprecated. References to decision records must resolve to a stable record in `docs/adrs/`; legacy records get migration warnings during the transition.

## Uninstall a quiet install

::: warning Version 0.4.0 and earlier
These versions delete everything in the harness folder except `docs/`, including your project's own files and skills or rules you added or edited. Check with `wolven-harness --version` and update before you run `uninstall`.
:::

Run it from the repository root:

```sh
wolven-harness uninstall
```

It lists what it will remove and asks before removing anything. The list can include skills in your home folder, such as under `~/.claude/skills/`. A skill counts as the harness's when its `name` and `description` match the shipped skill, and its whole folder goes, even if you edited the rest of it. Skills with another name or description stay. Copy any skill in your home folder that you changed before you confirm.

In the harness folder, it removes only files whose content it recognises as the harness's own. It keeps your project's files, skills and rules you added, and harness files you edited, and it names each one in the list. It also keeps the harness folder's `docs/`, where your decision records (ADRs), specs and notes live.

It never edits files you share with the harness, such as `AGENTS.md`, so in a terminal it then offers to install the `wolven-guide` skill. Ask your agent to run that skill to clean up what is left. See [`uninstall`](./commands#uninstall) for the options.

### Remove it by hand

Use these steps to check each file yourself, or to switch to a full install. Work in this order, so nothing you edited is lost. They delete the whole harness folder, so if your project keeps its own files there, see [If your project shares the harness folder](#if-your-project-shares-the-harness-folder) instead.

1. Find the harness folder: open `.wolven-harness.json` and read `harnessHome`. It names the folder that holds the harness, `.wolven-harness/` by default. If it names another folder, read that folder wherever the steps below say `.wolven-harness/`.
2. List what setup and `wolven-guide` created: `.wolven-harness/`, `.wolven-harness.json`, and the symlinks that point into `.wolven-harness/`, such as `CLAUDE.local.md`, `.claude/skills/<name>`, `.claude/rules/<name>`, `.qmd` and `wolven-guide` in your coding agents' skills folders. Also look for the ignore lines `wolven-guide` added to `.gitignore` or `.git/info/exclude`, the `.claude/settings.local.json` and `.worktreeinclude` entries, a `.wolven-harness/` line in `.dockerignore`, and the harness block in `AGENTS.md` or `CLAUDE.md`.
3. Keep a copy of any skill or rule you added or edited, such as a skill folder under `.wolven-harness/.agents/skills/` or a file under `.wolven-harness/.agents/rules/`.
4. Move the harness docs you want to keep out of `.wolven-harness/docs/`, such as decision records (ADRs), specs and notes. Folders you left unticked in `wolven-guide` exist only on this machine, so nothing else holds a copy.
5. Remove the rest: the symlinks, `.wolven-harness/`, `.wolven-harness.json`, the ignore lines and the harness block. To switch to a full install, keep `.wolven-harness.json` instead; [Full install](#full-install) says how.
6. To go back to a quiet harness, run `wolven-harness setup` at the repository root again.

### If your project shares the harness folder

This is the case when `harnessHome` names a folder your project already used, or when your project keeps its own files in the harness folder, even deep inside `.agents/`.

Run `wolven-harness uninstall` instead of deleting the folder. It leaves your project's files in place and lists each one under "Kept" before you confirm. Harness files you edited are in the same list, so delete the ones you no longer need yourself.

## Full install

Want git to track the whole harness? Follow the uninstall steps, but keep `.wolven-harness.json`. In that file, set `layout` to `home` and remove `harnessHome`, then run `wolven-harness setup`.

Next, try the [Development workflow](./cycle) example.
