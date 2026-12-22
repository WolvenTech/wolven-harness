import assert from 'node:assert/strict';
import { flatten } from './prose.js';

/**
 * Fails, naming `file`, unless `body` tells the agent to follow `skill` and
 * carries the sentence that says what to do when that skill is absent.
 */
export function assertWritingSkill(file: string, body: string, skill: 'docs-for-agents' | 'docs-for-humans'): void {
  const flat = flatten(body);
  const fallback = `When \`${skill}\` is absent from the session skill list, write the doc by this skill's own steps and say in the reply that \`${skill}\` did not run.`;
  const follows = [`includes \`${skill}\`, follow it while`, `follows \`${skill}\``];
  assert.ok(
    follows.some((wording) => flat.includes(wording)),
    `${file}: missing the instruction to follow \`${skill}\``,
  );
  assert.ok(flat.includes(fallback), `${file}: missing the sentence "${fallback}"`);
}

/** Fails, listing the line numbers, when `text` from `file` holds an em dash. */
export function assertNoEmDash(file: string, text: string): void {
  const lines = text.split('\n').flatMap((line, i) => (line.includes('\u2014') ? [i + 1] : []));
  assert.equal(lines.length, 0, `${file}: em dash on line(s) ${lines.join(', ')}`);
}
