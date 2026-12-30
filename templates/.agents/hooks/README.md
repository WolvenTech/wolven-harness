# Hooks

Hook scripts that agent runtimes run before a tool call or at session start.
Each needs only Node, with no packages to install. `wolven-harness setup`
wires them under `.wolven-harness/.agents/hooks/` for the four primary
runtimes (Claude Code, Cursor, OpenAI Codex, Antigravity); the paths below
assume the default harness home.

## secret-path-guard.mjs

Runs before a file read or a shell command and refuses the call when it
touches a secret-shaped path: a key or certificate, an SSH key, a `.env`
file other than `.env.example`, `.npmrc`, `.netrc`, or a `.ssh`, `.aws` or
`.config/gcloud` folder. Code/property expressions such as `Property.key` and
`item.key` are not secret files and stay allowed. It reads one payload on
stdin and either allows the call or denies it with a message that names no
path. It never asks for permission; a deny is final, and the agent asks the
Human instead.

Run it as `node .wolven-harness/.agents/hooks/secret-path-guard.mjs` from the
repo root, or with `--runtime antigravity` for Antigravity's exit-0 camelCase
protojson deny (`{"decision":"deny","reason":"..."}`).

### Claude Code — `.claude/settings.json`

`SessionStart` re-injects the reminder (including after `/compact`), and
`PreToolUse` blocks secret paths. The `|| exit 2` makes a guard that fails to
run block the call:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear|compact",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.wolven-harness/.agents/hooks/session-start.mjs\"",
            "source": "compact"
          }
        ]
      }
    ],
    "PreToolUse": [
      {
        "matcher": "Bash|Read|Grep|Glob",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.wolven-harness/.agents/hooks/secret-path-guard.mjs\" || exit 2"
          }
        ]
      }
    ]
  }
}
```

### Cursor — `.cursor/hooks.json`

`sessionStart` re-injects the reminder; `beforeReadFile` and
`beforeShellExecution` fail closed on secret paths:

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "command": "node .wolven-harness/.agents/hooks/session-start.mjs"
      }
    ],
    "beforeReadFile": [
      {
        "command": "node .wolven-harness/.agents/hooks/secret-path-guard.mjs",
        "failClosed": true
      }
    ],
    "beforeShellExecution": [
      {
        "command": "node .wolven-harness/.agents/hooks/secret-path-guard.mjs",
        "failClosed": true
      }
    ]
  }
}
```

### OpenAI Codex — `.codex/hooks.json` + `.codex/config.toml`

`.codex/config.toml` must enable hooks, and Codex asks for one-time `/hooks`
trust:

```toml
[features]
hooks = true
```

```json
{
  "hooks": {
    "SessionStart": [
      {
        "command": "node .wolven-harness/.agents/hooks/session-start.mjs"
      }
    ],
    "PreToolUse": [
      {
        "command": "node .wolven-harness/.agents/hooks/secret-path-guard.mjs",
        "matcher": "Bash|Read|Grep|Glob"
      }
    ]
  }
}
```

### Antigravity — `.agents/hooks.json`

Antigravity fails open on a non-zero exit, so the guard runs with
`--runtime antigravity` and denies with exit 0 plus camelCase protojson:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "command": "node .wolven-harness/.agents/hooks/session-start.mjs"
      }
    ],
    "PreToolUse": [
      {
        "command": "node .wolven-harness/.agents/hooks/secret-path-guard.mjs --runtime antigravity"
      }
    ]
  }
}
```

## session-start.mjs

The shared Layer 2 reminder: it re-injects a short line (QMD first,
pragmatic-guard, Cynefin routing, "Só faz" bypass) at session start and never
blocks, so it always exits 0.

## secret-paths.mjs

The shared pattern list: `isSecretPath` classifies one path and
`commandTouchesSecret` classifies a shell command. Change the list here, and
keep `.agents/rules/secrets.md` in step with it.

## worktree-parity.mjs

Runs when a Claude Code session starts in a quiet install, and warns when
the session's folder lacks `CLAUDE.local.md` or `.claude/rules/`, which a
new worktree can miss. It prints one message naming everything missing, with
the next step. It always exits 0, so it never blocks the session.
