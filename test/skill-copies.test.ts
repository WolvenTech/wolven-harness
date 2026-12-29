import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const INSTALLED = path.join(ROOT, '.agents', 'skills');
const TEMPLATE = path.join(ROOT, 'templates', '.agents', 'skills');

async function skillDirs(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).map((e) => e.name);
}

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile())
    .map((e) => path.relative(dir, path.join(e.parentPath, e.name)))
    .sort();
}

test('proof-harness-06-skill-consolidation: installed and template copies of every shared skill are identical', async () => {
  const templateNames = new Set(await skillDirs(TEMPLATE));
  const shared = (await skillDirs(INSTALLED)).filter((name) => templateNames.has(name)).sort();
  for (const name of ['adr', 'grilling', 'guide', 'pr', 'review', 'swarm', 'wizard']) {
    assert.ok(shared.includes(`wolven-${name}`), `wolven-${name} must exist in both skill trees`);
  }
  assert.ok(templateNames.has('wolven-loop'));
  assert.ok(!(await skillDirs(INSTALLED)).includes('wolven-loop'));
  for (const name of [
    'adr',
    'grilling',
    'code-pr',
    'code-review',
    'code-loop',
    'code-spec',
    'code-plan',
    'code-execute',
    'code-commit',
    'code-ci',
    'harness-init',
    'harness-doctor',
    'harness-remove',
    'wayfinder',
    'orchestrate',
  ]) {
    assert.ok(!(await skillDirs(INSTALLED)).includes(name), `retired installed skill: ${name}`);
    assert.ok(!templateNames.has(name), `retired template skill: ${name}`);
  }

  const differences: string[] = [];
  for (const name of shared) {
    const installed = await filesUnder(path.join(INSTALLED, name));
    const template = await filesUnder(path.join(TEMPLATE, name));
    for (const file of new Set([...installed, ...template])) {
      const rel = path.join(name, file);
      if (!installed.includes(file)) differences.push(`${rel}: missing from .agents/skills/`);
      else if (!template.includes(file)) differences.push(`${rel}: missing from templates/.agents/skills/`);
      else {
        const [a, b] = await Promise.all([readFile(path.join(INSTALLED, rel)), readFile(path.join(TEMPLATE, rel))]);
        if (!a.equals(b)) differences.push(`${rel}: contents differ`);
      }
    }
  }

  assert.deepEqual(differences, [], `skill copies differ:\n${differences.join('\n')}`);
});

test('proof-approval-summary-wiring: create-prd summarizes the draft before asking for approval', async () => {
  const { assertApprovalWorkflow } = await import('./helpers/skill-contract.js');
  for (const tree of [INSTALLED, TEMPLATE]) {
    const file = path.join(tree, 'create-prd', 'SKILL.md');
    const link = 'references/approval-summary.md';
    const body = await readFile(file, 'utf8');
    assertApprovalWorkflow(file, body, link);
    for (const altered of [
      body.replace('Before asking for approval', 'After approval'),
      body.replace('first draft', 'draft'),
      body.replace('material revision', 'revision'),
      body.replace(link, 'missing.md'),
    ]) {
      assert.throws(
        () => assertApprovalWorkflow(file, altered, link),
        (error: Error) => error.message.includes(file),
      );
    }
  }
});
