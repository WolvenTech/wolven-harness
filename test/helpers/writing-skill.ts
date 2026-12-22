import assert from 'node:assert/strict';
import { flatten } from './prose.js';

/**
 * Fails, naming `file`, unless `body` names `skill` in backticks and carries
 * the sentence that says what to do when that skill is absent.
 */
export function assertWritingSkill(file: string, body: string, skill: 'docs-for-agents' | 'docs-for-humans'): void {
  const flat = flatten(body);
  const fallback = `When \`${skill}\` is absent from the session skill list, write the doc from this skill's own template and say in the reply that \`${skill}\` did not run.`;
  assert.ok(flat.includes(`\`${skill}\``), `${file}: does not name \`${skill}\``);
  assert.ok(flat.includes(fallback), `${file}: missing the sentence "${fallback}"`);
}

/** Fails, listing the line numbers, when `text` from `file` holds an em dash. */
export function assertNoEmDash(file: string, text: string): void {
  const lines = text.split('\n').flatMap((line, i) => (line.includes('\u2014') ? [i + 1] : []));
  assert.equal(lines.length, 0, `${file}: em dash on line(s) ${lines.join(', ')}`);
}
