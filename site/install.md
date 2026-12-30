---
description: Install the harness with one two-phase setup command, then review with wolven-guide.
---

# Installation

Install `@wolven-tech/harness` globally, then run `wolven-harness setup` at a Git repository's top level or in a folder outside every repository. `setup` is one command and asks for one ok: it shows a single summary, including the exact block it will add to your `AGENTS.md`, then finishes the install in two phases. There is no separate follow-up command to run; when it finishes, ask your agent to run the `wolven-guide` skill to review the wiring and choose any follow-up work.

## What happens

`setup` runs in two phases. `--offline` skips Phase 2 cleanly.

1. **Phase 1 — local write.** `setup` installs the harness into `.wolven-harness/`, writes or updates one short marked block in your root `AGENTS.md`, and wires the four primary runtimes (`claude`, `cursor`, `codex`, `antigravity`) with three layers: a Layer 1 inline Cynefin router, a Layer 2 `SessionStart` reminder, and a Layer 3 security-only `PreToolUse` guard that blocks your agent from opening secret files. The block sits between markers, so a later run refreshes it instead of folding in a second one:

   ```markdown
   <!-- wolven-harness:start -->
   ...harness section...
   <!-- wolven-harness:end -->
   ```

   All text outside the markers is preserved untouched. `setup` only creates missing paths; it never overwrites existing files, installs dependencies, or commits.

2. **Phase 2 — best-effort network.** Unless `--offline`, `setup` fetches the `tlc-spec-lean` and `tlc-spec-driven` skills from upstream, and, when `qmd` is on your `PATH`, runs `qmd update`. If either step fails, the Phase 1 install stays intact.

After setup, `wolven-guide` reviews the wiring, explains any `doctor` findings, and guides cleanup, one approved change at a time. It also offers a safety audit: the harness never reads your passwords, keys or `.env` files, and the guard blocks your agent from opening them where a hook is wired. The audit checks that protection is in place and reports file names, never values.

## Check the setup

```sh
wolven-harness validate
```

A full install also has `setup` add the `harness:validate` and `harness:comments` package scripts when they are missing; `harness:validate` runs the same check, whatever package manager the install recorded. A quiet install adds no scripts. Existing scripts are preserved.

Validation exits 0 when there are no error-level findings. A superseded ADR is never kept `stable`: it gets a successor and is deprecated. References to decision records must resolve to a stable record in `docs/adrs/`; legacy records get migration warnings during the transition.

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
2. List what setup created: `.wolven-harness/`, `.wolven-harness.json`, and the wiring files that point into `.wolven-harness/`, such as `CLAUDE.local.md`, `.claude/rules/wolven-router.md`, `.claude/settings.json`, `.cursor/rules/wolven-router.mdc`, `.cursor/hooks.json`, `.codex/hooks.json`, `.codex/config.toml`, `.agents/rules/wolven-router.md`, `.agents/skills.json`, and `.agents/hooks.json`, plus one `wolven-guide` link in each coding agent's skills folder. Also look for the harness block in `AGENTS.md`.
3. Keep a copy of any skill or rule you added or edited, such as a skill folder under `.wolven-harness/.agents/skills/` or a file under `.wolven-harness/.agents/rules/`.
4. Move the harness docs you want to keep out of `.wolven-harness/docs/`, such as decision records (ADRs), specs and notes.
5. Remove the rest: the wiring files, `.wolven-harness/`, `.wolven-harness.json`, and the harness block. To switch to a full install, keep `.wolven-harness.json` instead; [Full install](#full-install) says how.
6. To go back to a quiet harness, run `wolven-harness setup` at the repository root again.

### If your project shares the harness folder

This is the case when `harnessHome` names a folder your project already used, or when your project keeps its own files in the harness folder, even deep inside `.agents/`.

Run `wolven-harness uninstall` instead of deleting the folder. It leaves your project's files in place and lists each one under "Kept" before you confirm. Harness files you edited are in the same list, so delete the ones you no longer need yourself.

## Full install

Want git to track the whole harness? Follow the uninstall steps, but keep `.wolven-harness.json`. In that file, set `layout` to `home` and remove `harnessHome`, then run `wolven-harness setup`.

Next, try the [Development workflow](./cycle) example.
