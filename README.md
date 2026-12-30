# wolven-harness *(@wolven-tech/harness)*

<img width="128" alt="Wolven" src="assets/wolven-logo-black.png#gh-light-mode-only">
<img width="128" alt="Wolven" src="assets/wolven-logo-white.png#gh-dark-mode-only">

[![npm version](https://img.shields.io/npm/v/@wolven-tech/harness.svg)](https://www.npmjs.com/package/@wolven-tech/harness)
[![node](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

CLI tool that installs and maintains a set of tools for AI agents to find instructions, use recorded decisions, plan and implement, then check their work and keep to the patterns you decide.

Docs: [wolventech.github.io/wolven-harness](https://wolventech.github.io/wolven-harness/). See also [Commands](https://wolventech.github.io/wolven-harness/commands).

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

At your repo root, setup does a quiet install: the harness lives in `.wolven-harness/`, with `.wolven-harness.json` and a few untracked symlinks to wire up the harness. Your git sees only what you pick. 

Open your coding agent in that folder and use `wolven-guide` for help with wiring, repairs, or cleanup. To have git track the whole harness, see [Files and validation](https://wolventech.github.io/wolven-harness/layout).

Running `npx @wolven-tech/harness setup` works without a global install, but setup then recommends the global install so you can use other commands like `doctor` and `validate`.

## Setup

`setup` generates the harness scaffold, with skills, rules and hooks. It never creates or edits your `AGENTS.md`, and it never commits to your repo. It also:

- in a full install, connects each coding agent you select (the CLI calls them runtimes) to the skills, and to the rules where that agent reads them directly; a quiet install copies the skills and rules into `.wolven-harness/`;
- in a full install, adds missing `harness:validate` and `harness:comments` scripts to an existing `package.json`, and writes a starter `.harness-score.json`;
- a quiet install adds neither and keeps its score config in `.wolven-harness/`;
- rewrites `.wolven-harness.json` on every run, with your setup choices and `packageVersion`.

In an interactive terminal, `setup` asks for your Git host, runtimes, and optional skill sets. In scripts or CI, pass `--git-host`, `--runtimes`, and any optional flags; see [Commands](https://wolventech.github.io/wolven-harness/commands) for all options and detection rules.

| Set | Installed | Skills |
| --- | --- | --- |
| `core` | Always | `wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `qmd`, `pragmatic-guard`, `prototype`, `the-fool`, `the-jury`, `handoff` |
| `ship` | Default (`--skills ship`) | `wolven-loop` |
| `discovery` | Optional (`--skills discovery`) | `create-prd`, `journey-map`, `research` |

Use `--skills ship,discovery` to pick sets, or `--skills none` for core only. Re-runs never remove an installed set.

## Work with the harness

- Use `wolven-grilling` to settle open choices and `wolven-wizard` to work through a complex decision.
- Use `wolven-swarm` for parallel implementation with disjoint files and an independent evaluator.
- Use `wolven-adr` to record durable architecture decisions.
- Use `wolven-pr` to commit or open a pull request and `wolven-review` to review it. Use the optional `wolven-loop` to ask for the full workflow.

## Install QMD

Install QMD and build the local search index for your repository docs.

```sh
npm install -g @tobilu/qmd
qmd update
qmd embed
```

Then run the check:

```sh
wolven-harness doctor
```

It lists what needs attention and exits 1 when an error remains. Run before these steps, it reports errors you can expect, so wait until they are done. If something is still wrong, ask your agent to run the `wolven-guide` skill, which explains each finding and repairs it with your approval. See [Search](https://wolventech.github.io/wolven-harness/search).

## Remove the harness

```sh
wolven-harness uninstall
```

It lists what it will remove, asks before removing anything, and keeps your docs. See [Uninstall](https://wolventech.github.io/wolven-harness/install#uninstall-a-quiet-install).

## License

MIT © WolvenTech. See [LICENSE](./LICENSE). 

To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md).
