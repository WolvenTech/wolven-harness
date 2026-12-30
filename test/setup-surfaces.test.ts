import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parse } from 'yaml';
import { renderWolven } from '../src/setup/render-wolven.js';
import type { Context } from '../src/setup/types.js';
import { makeRepo, run } from './helpers/fixture.js';
import { makeIo } from './helpers/io.js';
import { walkFiles } from './helpers/walk.js';

const execFileAsync = promisify(execFile);

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const repoTemplatesDir = path.join(repoRoot, 'templates');

/** Every skill file the real `templates/.agents/skills/*` manifest carries, prefixed for the consumer root. */
async function templateSkillFiles(): Promise<string[]> {
  const skillsDir = path.join(repoTemplatesDir, '.agents', 'skills');
  const files = await walkFiles(skillsDir);
  return files.map((rel) => `.agents/skills/${rel}`);
}

function templateSkillNames(): string[] {
  const skillsDir = path.join(repoTemplatesDir, '.agents', 'skills');
  let entries;
  try {
    entries = readdirSync(skillsDir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.filter((e) => e.isDirectory()).map((e) => e.name);
}

test('setup-surfaces: creates exactly the expected paths', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });

  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex', '--skills', 'ship,discovery'], {
    cwd: dir,
  });
  assert.equal(result.code, 0, result.stderr);

  const nonSkillFiles = [
    'WOLVEN.md',
    '.agents/rules/comments.md',
    '.agents/rules/project-skill-precedence.md',
    '.agents/rules/qmd-first.md',
    '.agents/rules/router.md',
    '.agents/rules/secrets.md',
    '.agents/rules/yagni-strict.md',
    '.agents/hooks/README.md',
    '.agents/hooks/secret-path-guard.mjs',
    '.agents/hooks/secret-paths.mjs',
    '.agents/hooks/worktree-parity.mjs',
    'docs/WRITING-PROFILE.md',
    'docs/adrs/adr-000-record-architecture-decisions.md',
    'docs/prds/.gitkeep',
    'docs/specs/.gitkeep',
    'docs/notes/.gitkeep',
    'docs/deferrals/.gitkeep',
    'docs/maps/.gitkeep',
    'docs/maps/.gitignore',
    '.qmd/index.yml',
    '.qmd/.gitignore',
    '.wolven-harness.json',
    '.harness-score.json',
  ];

  const expected = [...nonSkillFiles, ...(await templateSkillFiles())].sort();
  const actual = (await walkFiles(dir)).sort();

  assert.deepEqual(actual, expected);
});

test('proof-secret-path-guard-inline-rules-list: a codex install lists secrets.md with the other standing rules', async () => {
  const dir = await makeRepo({}, { git: true, layout: 'home' });
  const result = await run(['setup', '--git-host', 'gh', '--runtimes', 'codex'], { cwd: dir });
  assert.equal(result.code, 0, result.stderr);

  const wolven = await readFile(path.join(dir, 'WOLVEN.md'), 'utf8');
  const standingRules = wolven.split('## Standing rules')[1].split('\n## ')[0];
  for (const rule of await readdir(path.join(dir, '.agents', 'rules'))) {
    if (rule === 'router.md') continue; // why: the router rule is always-loaded wiring, not a standing rule with a description.
    assert.ok(standingRules.includes(`\`.agents/rules/${rule}\``), `standing rules list ${rule}`);
  }
  assert.ok(standingRules.includes('`.agents/rules/secrets.md`'));
});

test('wolven-template: first line points to wolven-guide step 0', async () => {
  const raw = await readFile(path.join(repoTemplatesDir, 'WOLVEN.md'), 'utf8');
  const firstLine = raw.split('\n')[0];

  assert.match(firstLine, /wolven-guide/);
  assert.match(firstLine, /step 0/);
});

test('wolven-template: has router, QMD-first, standing rules, claim rule, validate command', async () => {
  const ctx: Context = { root: '/unused', templatesDir: repoTemplatesDir, io: makeIo('/unused') };
  const rendered = await renderWolven(ctx);

  for (const surface of [
    '.agents/skills',
    '.agents/rules',
    '.agents/hooks',
    'docs/adrs',
    'docs/specs',
    'docs/notes',
    'docs/deferrals',
    'docs/WRITING-PROFILE.md',
  ]) {
    assert.ok(rendered.includes(surface), `router mentions ${surface}`);
  }

  assert.match(rendered, /before you answer from memory/i);
  assert.match(rendered, /qmd query -c adrs/);

  assert.ok(rendered.includes('.agents/rules/qmd-first.md'));
  assert.ok(rendered.includes('.agents/rules/yagni-strict.md'));

  assert.match(rendered, /ADR-NNN/);
  assert.match(rendered, /adr-NNN-<slug>/);
  assert.match(rendered, /docs\/adrs\//);
  assert.match(rendered, /stable/);
  assert.match(rendered, /wolven-guide/);

  assert.ok(rendered.includes('wolven-harness validate'));
  assert.ok(!rendered.includes('pnpm harness:validate'));
});

test('wolven-template: skills table lists every template skill', async () => {
  const ctx: Context = { root: '/unused', templatesDir: repoTemplatesDir, io: makeIo('/unused') };
  const rendered = await renderWolven(ctx);

  assert.match(rendered, /\| Skill \| Description \|/);

  for (const name of templateSkillNames()) {
    const skillMd = readFileSync(path.join(repoTemplatesDir, '.agents', 'skills', name, 'SKILL.md'), 'utf8');
    const frontmatter = skillMd.match(/^---\n([\s\S]*?)\n---/)![1];
    const parsed = parse(frontmatter) as { name: string; description: string };

    assert.ok(rendered.includes(parsed.name), `skills table lists ${parsed.name}`);
    assert.ok(rendered.includes(parsed.description), `skills table lists ${parsed.name}'s description`);
  }
});

test('wolven-template: a malformed skill is skipped', async () => {
  const tempTemplatesDir = await makeRepo({
    'WOLVEN.md': 'intro\n\n{{skills_table}}\n\nend\n',
    '.agents/skills/broken-skill/SKILL.md': '---\nname: "unterminated\n---\n\nbody\n',
    '.agents/skills/kept-skill/SKILL.md': '---\nname: kept-skill\ndescription: Still listed.\n---\n\nbody\n',
  });

  const ctx: Context = { root: '/unused', templatesDir: tempTemplatesDir, io: makeIo('/unused') };
  const rendered = await renderWolven(ctx);

  assert.equal(rendered.includes('broken-skill'), false);
  assert.ok(rendered.includes('kept-skill'));
  assert.ok(rendered.includes('Still listed.'));
});

test('wolven-template: new skill folder appears without code change', async () => {
  const tempTemplatesDir = await makeRepo({
    'WOLVEN.md': 'intro\n\n{{skills_table}}\n\nend\n',
    '.agents/skills/existing-skill/SKILL.md':
      '---\nname: existing-skill\ndescription: An existing skill.\n---\n\nbody\n',
    '.agents/skills/brand-new-skill/SKILL.md':
      '---\nname: brand-new-skill\ndescription: A skill added only as a template folder.\n---\n\nbody\n',
  });

  const ctx: Context = { root: '/unused', templatesDir: tempTemplatesDir, io: makeIo('/unused') };
  const rendered = await renderWolven(ctx);

  assert.ok(rendered.includes('brand-new-skill'));
  assert.ok(rendered.includes('A skill added only as a template folder.'));
  assert.ok(rendered.includes('existing-skill'));

  assert.ok(rendered.indexOf('brand-new-skill') < rendered.indexOf('existing-skill'));
});

test('setup-surfaces: adr-000 is a stable profile ADR', () => {
  const raw = readFileSync(
    path.join(repoTemplatesDir, 'docs', 'adrs', 'adr-000-record-architecture-decisions.md'),
    'utf8',
  );
  const frontmatter = raw.match(/^---\n([\s\S]*?)\n---/)![1];
  const parsed = parse(frontmatter) as Record<string, unknown>;

  assert.equal(parsed.type, 'adr');
  assert.equal(parsed.status, 'stable');
  assert.ok(typeof parsed.title === 'string' && parsed.title.length > 0);
  assert.ok(typeof parsed.description === 'string' && parsed.description.length > 0);
});

test('setup-surfaces: a fresh install passes validate once committed', async () => {
  const dir = await makeRepo(
    { 'package.json': '{ "name": "consumer", "version": "1.0.0" }\n' },
    { git: true, layout: 'home' },
  );
  const init = await run(['setup', '--git-host', 'gh', '--runtimes', 'claude'], { cwd: dir });
  assert.equal(init.code, 0, init.stderr);

  // why: the claim gate scans tracked files only, so shipped examples are judged once a consumer commits them.
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: 't',
    GIT_AUTHOR_EMAIL: 't@example.com',
    GIT_COMMITTER_NAME: 't',
    GIT_COMMITTER_EMAIL: 't@example.com',
  };
  await execFileAsync('git', ['add', '-A'], { cwd: dir, env });
  await execFileAsync('git', ['commit', '-q', '-m', 'install'], { cwd: dir, env });

  const result = await run(['validate'], { cwd: dir });
  assert.doesNotMatch(result.stdout, /claim-/, result.stdout);
  assert.match(result.stdout, /claims: \d+ ok, 0 legacy-warn, 0 fail/);
});
