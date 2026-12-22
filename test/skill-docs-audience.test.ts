import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CORE_SKILLS, skillFolders } from '../src/setup/skill-sets.js';
import { makeRepo, run } from './helpers/fixture.js';
import { flatten } from './helpers/prose.js';
import { readSkill } from './helpers/skill-contract.js';
import { assertNoEmDash, assertWritingSkill } from './helpers/writing-skill.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = ['docs-for-agents', 'docs-for-humans'] as const;
const LIST = 'docs-for-humans/references/plain-speech.md';
const SETUP = ['setup', '--git-host', 'gh', '--runtimes', 'codex', '--skills', 'none'];

/** Every markdown file of both template skills, keyed by `<skill>/<file>`. */
async function writingFiles(): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const name of SKILLS) {
    const skill = await readSkill(name);
    for (const rel of skill.files) out.set(`${name}/${rel}`, await skill.read(rel));
  }
  return out;
}

async function body(name: (typeof SKILLS)[number]): Promise<string> {
  return flatten((await readSkill(name)).body);
}

test('proof-daf-core-install: setup --skills none installs both skills and the shared list', async () => {
  for (const name of SKILLS) assert.ok(skillFolders([]).includes(name), name);
  const dir = await makeRepo({}, { git: true, layout: 'home' });

  const result = await run(SETUP, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  for (const rel of [...SKILLS.map((name) => `${name}/SKILL.md`), LIST])
    assert.ok(existsSync(path.join(dir, '.agents/skills', rel)), rel);
});

test('proof-daf-links-resolve: both skills link the shared list and every relative link resolves', async () => {
  const skillsDir = path.join(ROOT, 'templates', '.agents', 'skills');
  const linked = new Set<string>();
  for (const [rel, content] of await writingFiles()) {
    for (const [, url] of content.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      if (/^([a-z][a-z0-9+.-]*:|#)/i.test(url)) continue;
      const target = path.resolve(skillsDir, path.dirname(rel), url.split('#')[0]);
      assert.ok(existsSync(target), `${rel}: link "${url}" does not resolve`);
      if (target === path.join(skillsDir, LIST)) linked.add(rel);
    }
  }
  for (const name of SKILLS) assert.ok(linked.has(`${name}/SKILL.md`), `${name} does not link the list`);
});

test('proof-daf-existing-copy-kept: setup keeps the bytes of a repo copy of either skill', async () => {
  const custom = Object.fromEntries(
    SKILLS.map((name) => [`.agents/skills/${name}/SKILL.md`, `---\nname: ${name}\ndescription: Ours.\n---\nours\n`]),
  );
  const dir = await makeRepo(custom, { git: true, layout: 'home' });

  const result = await run(SETUP, { cwd: dir });

  assert.equal(result.code, 0, result.stderr);
  for (const [rel, content] of Object.entries(custom))
    assert.equal(await readFile(path.join(dir, rel), 'utf8'), content, rel);
});

test('proof-daf-language-rule: both skills state the language order', async () => {
  for (const name of SKILLS) {
    assert.match(
      await body(name),
      /use the language `AGENTS\.md` states\. If none is stated, match existing docs of the same kind\. Use English when there are none\. Commands, paths and identifiers stay as they are/,
      name,
    );
  }
});

test('proof-daf-no-repo-residue: neither skill nor the list names another repo', async () => {
  for (const [rel, content] of await writingFiles()) {
    assert.doesNotMatch(content, /linear|design\.md|\.agents\/references\/|english for every|in english\./i, rel);
    assertNoEmDash(rel, content);
  }
});

test('proof-daf-credit: both skills and the list credit their sources', async () => {
  const agents = await body('docs-for-agents');
  const humans = await body('docs-for-humans');
  const list = flatten((await writingFiles()).get(LIST) ?? '');

  assert.ok(
    agents.includes(
      "Adapted from `writing-for-agents` in `timharris707/skills` (MIT, Copyright (c) 2026 Tim Harris), which builds on Matt Pocock's work in `mattpocock/skills` (MIT, Copyright (c) 2026 Matt Pocock).",
    ),
  );
  assert.ok(
    humans.includes(
      'Adapted from `writing-for-humans` in `timharris707/skills` (MIT, Copyright (c) 2026 Tim Harris), which builds on Matt Pocock\'s work in `mattpocock/skills` (MIT, Copyright (c) 2026 Matt Pocock). The term "process bleed" comes from `forint573/human-copywrite` (Apache-2.0).',
    ),
  );
  assert.ok(
    list.includes(
      'Adapted from the plainspoken tell catalog in `timharris707/skills` (MIT, Copyright (c) 2026 Tim Harris), which builds on `blader/humanizer` (MIT, Copyright (c) 2025 Siqi Chen).',
    ),
  );
});

test('proof-daf-listed: the guides list both skills and count thirteen core skills', async () => {
  const [agents, readme, skills, layout] = await Promise.all(
    ['AGENTS.md', 'README.md', 'site/skills.md', 'site/layout.md'].map((rel) => readFile(path.join(ROOT, rel), 'utf8')),
  );
  const coreRow = readme.split('\n').find((line) => line.startsWith('| `core` |')) ?? '';
  const coreList = /thirteen core skills \(([^)]*)\)/.exec(skills)?.[1] ?? '';

  assert.equal(CORE_SKILLS.length, 13);
  for (const name of SKILLS) {
    assert.match(agents, new RegExp(`^\\| ${name} \\| `, 'm'), `AGENTS.md: ${name}`);
    assert.match(skills, new RegExp(`^\\| \`${name}\` \\| `, 'm'), `site/skills.md: ${name}`);
  }
  for (const name of CORE_SKILLS) {
    assert.ok(coreRow.includes(`\`${name}\``), `README.md core row: ${name}`);
    assert.ok(coreList.includes(`\`${name}\``), `site/skills.md core list: ${name}`);
  }
  assert.match(layout, /Thirteen core skills/);
});

test('proof-daf-structure-wins: both skills keep required structure', async () => {
  for (const name of SKILLS) {
    assert.match(
      await body(name),
      /a heading, field or table that a template or a check requires stays as it is, and these writing rules apply only to the text inside it/,
      name,
    );
  }
});

test('proof-daf-in-short-long: a long section opens with an In short block that adds no fact', async () => {
  const agents = await body('docs-for-agents');

  assert.match(
    agents,
    /A `##` section with more than three paragraphs, or with a table of more than ten rows, opens with a `> \*\*In short:\*\*` blockquote/,
  );
  assert.match(agents, /It adds no fact the section lacks\./);
});

test('proof-daf-in-short-short: a shorter section gets no In short block', async () => {
  assert.match(await body('docs-for-agents'), /A shorter section gets none\./);
});

test('writing-skill helper: a body needs both the follow instruction and the fallback sentence', () => {
  const follow = 'When the session skill list includes `docs-for-agents`, follow it while writing.';
  const fallback =
    "When `docs-for-agents` is absent from the session skill list, write the doc by this skill's own steps and\nsay in the reply that `docs-for-agents` did not run.";

  assertWritingSkill('some/SKILL.md', `${follow} ${fallback}`, 'docs-for-agents');
  assertWritingSkill('some/SKILL.md', `A unit follows \`docs-for-agents\`. ${fallback}`, 'docs-for-agents');
  assert.throws(() => assertWritingSkill('some/SKILL.md', follow, 'docs-for-agents'), /some\/SKILL\.md/);
  assert.throws(() => assertWritingSkill('some/SKILL.md', fallback, 'docs-for-agents'), /some\/SKILL\.md/);
  assert.throws(() => assertNoEmDash('some/SKILL.md', 'a\nb \u2014 c'), /line\(s\) 2/);
});
