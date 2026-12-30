import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { upsertAgentsBlock } from '../src/setup/apply.js';
import { makeRepo, run } from './helpers/fixture.js';

const BLOCK = '<!-- wolven-harness:start -->\n\n# Wolven harness\n\nbody\n\n<!-- wolven-harness:end -->';

test('upsertAgentsBlock: appends the block to a file without markers, preserving outside text', () => {
  const out = upsertAgentsBlock('Client instructions.\n', BLOCK);
  assert.ok(out.startsWith('Client instructions.\n\n<!-- wolven-harness:start -->'), out);
  assert.ok(out.endsWith('<!-- wolven-harness:end -->\n'), out);
});

test('upsertAgentsBlock: swaps the block in place, preserving text outside the markers', () => {
  const input = 'Line A\n<!-- wolven-harness:start -->\nold\n<!-- wolven-harness:end -->\nLine B\n';
  const out = upsertAgentsBlock(input, BLOCK);
  assert.equal(
    out,
    'Line A\n<!-- wolven-harness:start -->\n\n# Wolven harness\n\nbody\n\n<!-- wolven-harness:end -->\nLine B\n',
  );
});

test('upsertAgentsBlock: idempotent — a second run is byte-identical', () => {
  const once = upsertAgentsBlock('Client.\n', BLOCK);
  assert.equal(upsertAgentsBlock(once, BLOCK), once);
});

test('upsertAgentsBlock: refuses unpaired, reversed, or duplicated markers without truncating', () => {
  for (const input of [
    'x\n<!-- wolven-harness:start -->\nunclosed\n',
    'x\n<!-- wolven-harness:end -->\n<!-- wolven-harness:start -->\n',
    '<!-- wolven-harness:start -->\na\n<!-- wolven-harness:start -->\nb\n<!-- wolven-harness:end -->\n',
    '<!-- wolven-harness:start -->\n<!-- wolven-harness:end -->\n<!-- wolven-harness:end -->\n',
  ]) {
    assert.throws(() => upsertAgentsBlock(input, BLOCK), /unpaired, reversed, or duplicated/, input);
  }
});

test('marked AGENTS.md: setup refuses bad markers and leaves user text byte-identical', async () => {
  const dir = await makeRepo({ 'AGENTS.md': 'client\n<!-- wolven-harness:start -->\nunclosed\n' }, { git: true });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });

  assert.equal(result.code, 1, result.stderr);
  assert.match(result.stderr, /unpaired, reversed, or duplicated/);
  assert.equal(
    await readFile(path.join(dir, 'AGENTS.md'), 'utf8'),
    'client\n<!-- wolven-harness:start -->\nunclosed\n',
    'user text is untouched',
  );
});

test('marked AGENTS.md: a second setup run leaves the block unchanged', async () => {
  const dir = await makeRepo({ 'AGENTS.md': 'Client.\n' }, { git: true });

  const first = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });
  assert.equal(first.code, 0, first.stderr);
  const afterFirst = await readFile(path.join(dir, 'AGENTS.md'), 'utf8');

  const second = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--offline'], { cwd: dir });
  assert.equal(second.code, 0, second.stderr);
  assert.equal(await readFile(path.join(dir, 'AGENTS.md'), 'utf8'), afterFirst);
  assert.match(second.stdout, /marked AGENTS\.md block already up to date/);
});
