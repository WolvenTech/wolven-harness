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

At your repo root, setup does a quiet install: the harness lives in `.wolven-harness/`, with `.wolven-harness.json` and a few untracked symlinks to wire up the harness. Your git sees only what you pick. Setup presents one summary — including the exact short marked block it will write into your root `AGENTS.md` — and asks for a single ok, then wires the four primary runtimes and fetches the TLC spec skills. 

Next, open your coding agent in that folder and ask it to run the `wolven-guide` skill for updates, diagnostics, removal, skill selection, and ADR audits. A skill is a set of instructions your agent follows when you ask for it by name. To have git track the whole harness, see [Files and validation](https://wolventech.github.io/wolven-harness/layout).

Running `npx @wolven-tech/harness setup` works without a global install, but setup then recommends the global install so you can use other commands like `doctor` and `validate`.

## Setup

`setup` generates the harness scaffold, with skills, rules and hooks, in two phases after a single ok. It writes or updates one marked block in your `AGENTS.md` and preserves everything outside it, and it never commits to your repo. It also:

- wires the four primary runtimes (Claude Code, Cursor, Codex, Antigravity) to the skills, rules and the `secret-path-guard` hook; a quiet install copies the skills and rules into `.wolven-harness/` and connects a `wolven-guide` link for each agent;
- fetches `tlc-spec-lean` and `tlc-spec-driven` from their upstream, and checks for `qmd` on `PATH` (running `qmd update` when present); Phase 2 failures warn without corrupting the install, and `--offline` skips it;
- in a full install, adds missing `harness:validate`, `harness:comments` and `harness:score` scripts to an existing `package.json`, and writes a starter `.harness-score.json`;
- a quiet install adds neither and keeps its score config in `.wolven-harness/`;
- rewrites `.wolven-harness.json` on every run, with your setup choices and `packageVersion`.

In an interactive terminal, `setup` asks for your Git host, runtimes, and optional skill sets. In scripts or CI, pass `--git-host`, `--runtimes`, and any optional flags; see [Commands](https://wolventech.github.io/wolven-harness/commands) for all options and detection rules.

| Set | Installed | Skills |
| --- | --- | --- |
| `core` | Always | `wolven-guide`, `wolven-grilling`, `wolven-pr`, `wolven-review`, `wolven-adr`, `wolven-wizard`, `wolven-swarm`, `qmd`, `pragmatic-guard`, `prototype`, `the-fool`, `the-jury`, `handoff` |
| `ship` | Default (`--skills ship`) | `wolven-loop` |
| `discovery` | Optional (`--skills discovery`) | `create-prd`, `journey-map`, `research` |

Use `--skills ship,discovery` to pick sets, or `--skills none` for core only. Re-runs never remove an installed set.

## Development workflow

For a small change, ask for `tlc-spec-lean` (or `tlc-spec-driven` when a mistake is expensive). For a one-file change, ask for `wolven-pr` directly. Approving a plan authorizes local per-slice commits; `git push` still needs a separate confirmation.

| Step | Skill | What it does |
| --- | --- | --- |
| Specify and build | `tlc-spec-lean` / `tlc-spec-driven` | Freeze what must be true, then build the change in vertical slices with a gate and a commit each. |
| Commit and open a PR (only when you ask) | `wolven-pr` | Commit in-scope work, push the branch with your confirmation, and open or amend a pull request; never merges. |
| Review (only when you ask) | `wolven-review` | Review an open PR against the refs it cites; never merges. |
| Full loop (only when you ask) | `wolven-loop` | Carry a new ask through the harness flow and review until it is ready, stopping at `TRIED / NEED`. |
| Discovery | `create-prd`, `journey-map`, `research` | Explore problems and decisions (`wolven-harness setup --skills discovery`). |

Every skill is listed on the [skills page](https://wolventech.github.io/wolven-harness/skills).

## Install QMD

`setup` checks for QMD, the local tool that searches your repo's docs. When it is present, `setup` runs `qmd update`; when it is absent, setup prints the one-line install command:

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
