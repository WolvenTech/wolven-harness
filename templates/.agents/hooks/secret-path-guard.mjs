// why: usage is `node .agents/hooks/secret-path-guard.mjs [--runtime antigravity]` with one JSON hook payload on stdin; Claude Code, Cursor, Codex and Antigravity share it.
import process from 'node:process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { commandTouchesSecret, isSecretPath } from './secret-paths.mjs';

const DENY_EXIT = 2;
const STDIN_TIMEOUT_MS = 5000;
const PATH_FIELDS = ['file_path', 'path', 'glob'];

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function denied() {
  return {
    decision: 'deny',
    message:
      'This file may hold secrets, so the harness blocked your agent from opening it. Open it yourself if you need to.',
  };
}

/** True when a payload's path, command or Glob pattern fields name a secret-shaped target. */
function namesSecret(payload) {
  const toolInput = isObject(payload.tool_input) ? payload.tool_input : {};
  for (const source of [payload, toolInput]) {
    for (const field of PATH_FIELDS) {
      if (isSecretPath(source[field])) return true;
    }
    if (commandTouchesSecret(source.command)) return true;
  }
  return payload.tool_name === 'Glob' && isSecretPath(toolInput.pattern);
}

/**
 * Decides one hook payload: `deny` when it names a secret-shaped path or a
 * command touching one, or when it is not a JSON object; `allow` otherwise.
 * invariant: the only outcomes are allow and deny, never a permission prompt.
 */
export function decide(payload) {
  if (!isObject(payload)) {
    return {
      decision: 'deny',
      message: 'secret-path-guard: the hook payload was not a JSON object, so the tool call is denied.',
    };
  }
  return namesSecret(payload) ? denied() : { decision: 'allow' };
}

/**
 * Emits the decision in the runtime's wire format. Antigravity fails open on
 * a non-zero exit, so its deny is exit 0 plus strict camelCase protojson
 * `{"decision":"deny","reason":"..."}`; Claude Code, Cursor and Codex keep
 * exit 2 with the `permission`/`hookSpecificOutput` JSON.
 */
function respond(result, runtime) {
  if (runtime === 'antigravity') {
    if (result.decision === 'allow') {
      process.stdout.write(`${JSON.stringify({ decision: 'continue', reason: 'allowed' })}\n`, () => process.exit(0));
    } else {
      process.stderr.write(`${result.message}\n`);
      process.stdout.write(`${JSON.stringify({ decision: 'deny', reason: result.message })}\n`, () => process.exit(0));
    }
    return;
  }
  if (result.decision === 'allow') {
    // why: with failClosed, Cursor reads empty stdout as a failure; no hookSpecificOutput keeps Claude Code's own prompt.
    process.stdout.write(`${JSON.stringify({ permission: 'allow' })}\n`, () => process.exit(0));
    return;
  }
  const body = JSON.stringify({
    permission: 'deny',
    userMessage: result.message,
    agentMessage: result.message,
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: result.message,
    },
  });
  process.stderr.write(`${result.message}\n`);
  process.stdout.write(`${body}\n`, () => process.exit(DENY_EXIT));
}

/** The runtime selected by a `--runtime <id>` argument, else undefined. */
function runtimeFromArgv(argv) {
  const index = argv.indexOf('--runtime');
  return index !== -1 && index + 1 < argv.length ? argv[index + 1] : undefined;
}

function tryParse(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

function main() {
  // invariant: any unhandled failure exits 2, the code Claude Code treats as a block, never node's default 1.
  const failClosed = (error) => {
    process.stderr.write(`secret-path-guard: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(DENY_EXIT);
  };
  process.on('uncaughtException', failClosed);
  process.on('unhandledRejection', failClosed);
  const stdin = process.stdin;
  let text = '';
  let done = false;
  let timer;
  const runtime = runtimeFromArgv(process.argv.slice(2));
  const finish = (parsed) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    stdin.pause();
    stdin.destroy();
    respond(decide(parsed.ok ? parsed.value : undefined), runtime);
  };

  if (stdin.isTTY) {
    finish({ ok: false });
    return;
  }
  // hazard: a runtime may leave stdin open; without this timer the hook would wait forever.
  timer = setTimeout(() => finish({ ok: false }), STDIN_TIMEOUT_MS);
  stdin.setEncoding('utf8');
  stdin.on('data', (chunk) => {
    text += chunk;
    const parsed = tryParse(text);
    if (parsed.ok) finish(parsed);
  });
  stdin.on('end', () => finish(tryParse(text)));
  stdin.on('close', () => finish(tryParse(text)));
  stdin.on('error', () => finish({ ok: false }));
}

/** True when this file is the entry script, comparing real paths so a symlinked path still runs the guard. */
function isEntry() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

// hazard: a false negative here exits 0 without a decision, which the runtime reads as allow.
if (isEntry()) main();
