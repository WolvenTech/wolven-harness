---
description: A CLI that installs and maintains tools your AI coding agents use to find instructions, follow recorded decisions, plan and implement changes, and check their work.
---

# wolven-harness

A CLI that installs and maintains tools your AI coding agents use to find instructions, follow recorded decisions, plan and implement changes, and check their work.

## Install

Install the CLI globally using your package manager:

```sh
npm install -g @wolven-tech/harness
```
```sh
yarn global add @wolven-tech/harness
```
```sh
pnpm add -g @wolven-tech/harness
```

You need Node 22 or later, git, and macOS or Linux.

Then run setup from the top level of a Git repository, or from any folder near your repo code:

```sh
wolven-harness setup
```

Setup is one command and asks for one ok. It shows a single summary, then installs the harness under `.wolven-harness/`, writes one marked block into your `AGENTS.md`, and wires the four primary runtimes. A skill is a set of instructions your agent follows when you ask for it by name.

Running `npx @wolven-tech/harness setup` works without a global install, but setup then recommends the global install so you can use other commands like `doctor` and `validate`.

For all commands, flags, configuration, and exit behavior, see the [CLI reference](./commands).

## After setup

When setup finishes, open a fresh agent session in the repo and ask it to run `wolven-guide`. It reviews the wiring, explains any `doctor` findings, and guides cleanup or follow-up work. [Installation](./install) explains the steps.

## Install QMD

`setup` checks for QMD, the local tool that searches your repo's docs, and runs `qmd update` when it is on your `PATH`. When it is not, setup prints the one-line install command. Install QMD and build the index yourself:

```sh
npm install -g @tobilu/qmd
qmd update
qmd embed
```

Then run `wolven-harness doctor`. It lists what needs attention, with a code for each finding, and exits 1 when an error remains. Run before these steps, it reports errors you can expect, so wait until they are done. If something is still wrong, ask your agent to run the `wolven-guide` skill, which explains each finding and guides repairs one approved change at a time. See [Search](./search).

## Try it

Try a small change with the [Development workflow](./cycle) example.

`setup`, `skills`, `doctor`, `validate`, `comments`, and `uninstall` are terminal commands. `wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `tlc-spec-lean`, and `tlc-spec-driven` are skills you ask the agent to run.
