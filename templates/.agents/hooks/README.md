# Hooks

Hook scripts that agent runtimes run before a tool call or at session start.
Each needs only Node, with no packages to install.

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

Add the guard to the `beforeReadFile` and `beforeShellExecution` lists,
keeping any hooks already there. `failClosed` makes Cursor block the call
when the guard fails to run:

```json
{
  "version": 1,
  "hooks": {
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

Add one entry to `hooks.PreToolUse`, keeping any settings already there.
The `|| exit 2` makes a guard that fails to run block the call.
If the script is missing, the command exits 2 and writes a reason to stderr.
Restore `.agents/hooks/` from the main checkout in a full install, or
`.wolven-harness/` in a quiet install, before retrying:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash|Read|Grep|Glob",
        "hooks": [
          {
            "type": "command",
            "command": "f=\"$CLAUDE_PROJECT_DIR/.agents/hooks/secret-path-guard.mjs\"; if [ ! -f \"$f\" ]; then printf '%s\\n' 'The secret guard is missing from .agents/hooks/. Restore .agents/hooks/ from your main checkout before retrying.' >&2; exit 2; fi; node \"$f\" || exit 2"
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
`SessionStart` when it sets up a quiet install. The command checks that the
script exists first: a worktree tool that copies `.claude/settings.local.json`
without `.wolven-harness/` gets one `systemMessage` naming the missing home
and exits 0.
