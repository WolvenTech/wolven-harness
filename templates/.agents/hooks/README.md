# Hooks

Hook scripts that agent runtimes run before a tool call or at session start.
Each needs only Node, with no packages to install.

## session-reminder.mjs

Prints a two-line context reminder at session start: QMD first, then
`pragmatic-guard` before the Cynefin router picks the smallest workflow,
with the "Só faz" bypass and the push-consent rule. It always exits 0, so it
never blocks the session. Claude Code also re-injects it after `/compact`,
when loaded skill bodies are gone.

## secret-path-guard.mjs

Runs before a file read or a shell command and refuses the call when it
touches a secret-shaped path: a key or certificate, an SSH key, a `.env`
file other than `.env.example`, `.npmrc`, `.netrc`, or a `.ssh`, `.aws` or
`.config/gcloud` folder. It reads one payload on stdin and either allows the
call or denies it with a message that names no path. It never
asks for permission; a deny is final, and the agent asks the Human instead.

Run it as `node .agents/hooks/secret-path-guard.mjs` from the repo root.

In a full install, `wolven-harness setup` wires it for Cursor and Claude Code
when it selects them and the runtime's hook config file does not exist yet.
In a quiet install, the `harness-init` skill wires the hooks. When that file
already exists, leave it untouched and add the entry below by hand.

### Cursor — `.cursor/hooks.json`

Add the `sessionStart` reminder plus the guard to the `beforeReadFile` and
`beforeShellExecution` lists, keeping any hooks already there. `failClosed`
makes Cursor block the call when the guard fails to run:

```json
{
  "version": 1,
  "hooks": {
    "sessionStart": [
      {
        "command": "node .agents/hooks/session-reminder.mjs"
      }
    ],
    "beforeReadFile": [
      {
        "command": "node .agents/hooks/secret-path-guard.mjs",
        "failClosed": true
      }
    ],
    "beforeShellExecution": [
      {
        "command": "node .agents/hooks/secret-path-guard.mjs",
        "failClosed": true
      }
    ]
  }
}
```

### Claude Code — `.claude/settings.json`

Add the `SessionStart` reminder (including `source: "compact"`) and one
entry to `hooks.PreToolUse`, keeping any settings already there.
The `|| exit 2` makes a guard that fails to run block the call:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.agents/hooks/session-reminder.mjs\""
          }
        ]
      },
      {
        "source": "compact",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.agents/hooks/session-reminder.mjs\""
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
            "command": "node \"$CLAUDE_PROJECT_DIR/.agents/hooks/secret-path-guard.mjs\" || exit 2"
          }
        ]
      }
    ]
  }
}
```

Other runtimes have no hook wired yet and rely on the
`.agents/rules/secrets.md` standing rule.

## secret-paths.mjs

The shared pattern list: `isSecretPath` classifies one path and
`commandTouchesSecret` classifies a shell command. Change the list here, and
keep `.agents/rules/secrets.md` in step with it.

## worktree-parity.mjs

Runs when a Claude Code session starts in a quiet install, and warns when
the session's folder lacks `CLAUDE.local.md` or `.claude/rules/`, which a
new worktree can miss. It prints one message naming everything missing, with
the next step. It always exits 0, so it never blocks the session.

`wolven-harness setup` copies it into every install but wires it nowhere.
The `harness-init` skill adds it to `.claude/settings.local.json` under
`SessionStart` when it sets up a quiet install.
