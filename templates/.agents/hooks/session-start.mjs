// why: usage is `node .agents/hooks/session-start.mjs` as a SessionStart hook; it re-injects a short reminder and never blocks, so it always exits 0.
import process from 'node:process';

const REMINDER = [
  'Wolven harness: search QMD first (ADRs before the web), apply pragmatic-guard, route by Cynefin, and "Só faz" bypasses routing.',
];

// invariant: a failed reminder never blocks the session, so every failure path exits 0.
try {
  process.stdout.write(`${REMINDER.join('\n')}\n`);
} catch {
  // why: a closed stdout is not a reason to fail the session.
}
process.exit(0);
