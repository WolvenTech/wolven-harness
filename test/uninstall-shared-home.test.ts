import assert from 'node:assert/strict';
import { appendFile, mkdir, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { pathExists } from '../src/path-exists.js';
import type { Io } from '../src/setup/types.js';
import { discoverLandscape } from '../src/uninstall/discover.js';
import { makeRepo, run } from './helpers/fixture.js';

const SETUP = ['setup', '--git-host', 'gh', '--runtimes', 'claude', '--skills', 'none', '--offline'];

/** A repo whose config points the quiet harness home at `home`, after a real `setup`. */
async function setUp(home: string, files: Record<string, string> = {}): Promise<string> {
  const config = { version: 1, gitHost: 'gh', runtimes: ['claude'], layout: 'linked', harnessHome: home };
  const root = await makeRepo({ '.wolven-harness.json': JSON.stringify(config), ...files }, { git: true });
  const result = await run(SETUP, { cwd: root });
  assert.equal(result.code, 0, result.stderr);
  return root;
}

/** Every file under `dir`, `/`-joined and sorted. */
async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => !entry.isDirectory())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
}

test('proof-uninstall-shared-home: project files in a shared harness folder are named and survive', async () => {
  const project = {
    '.config/tool.conf': 'tool\n',
    '.config/AGENTS.md': '# Project notes\n',
    '.config/nested/deep/app.json': '{}\n',
    '.config/.agents/skills/my-local-skill/SKILL.md': '# mine\n',
    '.config/.agents/skills/wolven-adr/extra.md': '# my notes beside a harness skill\n',
    '.config/.agents/rules/mine.md': '# my rule\n',
  };
  const root = await setUp('.config', project);
  try {
    const edited = '.config/.agents/rules/comments.md';
    await appendFile(path.join(root, edited), '\nMy edit.\n');
    const expected = [...Object.keys(project), edited].sort();

    const result = await run(['uninstall', '--yes'], { cwd: root });

    assert.equal(result.code, 0, result.stderr);
    const [manifest = ''] = result.stdout.split('Uninstall complete');
    const deletions = manifest.split('Artifacts slated for deletion:')[1]?.split('\nKept, because')[0] ?? '';
    const kept = manifest.split('\nKept, because')[1]?.split('\nPreserved documentation')[0] ?? '';
    for (const file of expected) {
      assert.ok(kept.includes(`✔ ${path.join(root, file)}\n`), `${file} is not named as kept`);
      // invariant: neither a kept file nor any folder around it may be slated for deletion.
      for (let at = file; at !== '.'; at = path.dirname(at)) {
        assert.ok(!deletions.includes(`- ${path.join(root, at)}\n`), `${at} is slated for deletion`);
      }
    }

    const left = (await filesUnder(path.join(root, '.config'))).filter((file) => !file.startsWith('docs/'));
    assert.deepEqual(
      left.map((file) => `.config/${file}`),
      expected,
    );
    for (const [file, content] of Object.entries(project)) {
      assert.equal(await readFile(path.join(root, file), 'utf8'), content);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('proof-uninstall-shared-home-clean: an untouched install is removed whole and lists folders, not files', async () => {
  const root = await setUp('.wolven-harness');
  try {
    const home = path.join(root, '.wolven-harness');
    await writeFile(
      path.join(home, 'wiring.json'),
      JSON.stringify({ entries: [{ path: '.claude/skills/wolven-guide', outcome: 'linked' }] }),
    );
    await appendFile(path.join(home, '.qmd/index.yml'), 'models:\n  embed: some-model\n');
    await writeFile(path.join(home, '.qmd/index.sqlite'), 'db');
    await writeFile(path.join(home, '.agents/.DS_Store'), 'finder');

    const [install] = await discoverLandscape(root);
    assert.deepEqual(install?.keptFiles, []);
    assert.ok(install.wholeFolders.includes(path.join(home, '.agents')));
    assert.ok(install.wholeFolders.includes(path.join(home, '.qmd')));

    const result = await run(['uninstall', '--yes'], { cwd: root });
    assert.equal(result.code, 0, result.stderr);
    assert.doesNotMatch(result.stdout, /Kept, because/);
    assert.match(result.stdout, /\.wolven-harness\/\.agents\/ \(\d+ files\)\n/);
    assert.doesNotMatch(result.stdout, /\.wolven-harness\/\.agents\/skills/);
    assert.deepEqual(await readdir(home), ['docs']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("proof-uninstall-shared-home-qmd: a project's own search index and wiring.json are kept", async () => {
  const root = await setUp('.config', {
    '.config/.qmd/index.yml': 'collections: {}\n',
    '.config/.qmd/index.sqlite': 'project db',
    '.config/wiring.json': '{"pins": []}\n',
  });
  try {
    const result = await run(['uninstall', '--yes'], { cwd: root });
    assert.equal(result.code, 0, result.stderr);
    for (const file of ['.qmd/index.yml', '.qmd/index.sqlite', 'wiring.json']) {
      assert.equal(await pathExists(path.join(root, '.config', file)), true, file);
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('proof-uninstall-shared-home-linked: project rules and hooks in a harness home outside the repo survive', async () => {
  const workspace = await makeRepo({
    'app/.wolven-harness.json': JSON.stringify({
      version: 1,
      gitHost: 'gh',
      runtimes: ['claude'],
      layout: 'linked',
      harnessHome: '../hub',
    }),
    'hub/.wolven-harness.json': JSON.stringify({ version: 1, gitHost: 'gh', runtimes: ['claude'], layout: 'home' }),
    'hub/.agents/rules/mine.md': '# my rule\n',
    'hub/.agents/hooks/mine.sh': 'exit 0\n',
  });
  try {
    const rule = 'comments.md';
    const template = path.resolve(import.meta.dirname, '..', 'templates/.agents/rules', rule);
    await mkdir(path.join(workspace, 'hub/.agents/rules'), { recursive: true });
    await writeFile(path.join(workspace, 'hub/.agents/rules', rule), await readFile(template));

    const result = await run(['uninstall', '--yes'], { cwd: path.join(workspace, 'app') });

    assert.equal(result.code, 0, result.stderr);
    assert.deepEqual(await filesUnder(path.join(workspace, 'hub')), ['.agents/hooks/mine.sh', '.agents/rules/mine.md']);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});

test('proof-uninstall-shared-home-wiring: a record is removed only when a link it names leads to harness content', async () => {
  const entry = { path: '.claude/skills/wolven-guide', outcome: 'linked' };
  const cases: Array<[unknown, boolean]> = [
    [{ entries: [entry, { path: 'CLAUDE.md', outcome: 'unwired' }] }, false],
    [{ entries: [{ path: 'src/worker.ts', outcome: 'linked' }] }, true],
    [{ entries: [{ path: 'worker.conf', outcome: 'linked' }] }, true],
    [{ entries: [{ path: 'self.json', outcome: 'linked' }] }, true],
    [{ entries: [{ path: 'src/worker.ts', outcome: 'built' }, entry] }, true],
    [{ entries: [{ ...entry, outcome: 'skipped' }] }, true],
    [{ entries: [entry], version: 1 }, true],
    [{ entries: [{ ...entry, note: 'mine' }] }, true],
    [{ entries: [] }, true],
  ];
  for (const home of ['.wolven-harness', '.config', '.configs/.wolven-harness']) {
    const root = await setUp(home, { 'src/worker.ts': 'export {};\n', [`${home}/worker.conf`]: 'mine\n' });
    try {
      await symlink(path.join(home, 'worker.conf'), path.join(root, 'worker.conf'));
      await symlink(path.join(home, 'wiring.json'), path.join(root, 'self.json'));
      const file = path.join(root, home, 'wiring.json');
      for (const [record, kept] of cases) {
        await writeFile(file, JSON.stringify(record));
        const [install] = await discoverLandscape(root);
        assert.equal(install?.keptFiles.includes(file), kept, `${home} ${JSON.stringify(record)}`);
        assert.equal(install?.artifacts.includes(file), !kept, `${home} ${JSON.stringify(record)}`);
      }
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});

test("proof-uninstall-shared-home-runtime: a project's files in a runtime folder used as the home survive", async () => {
  for (const [home, file] of [
    ['.claude', '.claude/skills/wolven-guide/SKILL.md'],
    ['.cursor', '.cursor/rules/wolven-style.mdc'],
    ['.config', '.claude/skills/wolven-guide/SKILL.md'],
  ] as const) {
    const root = await setUp(home, { [file]: '# mine\n' });
    try {
      const result = await run(['uninstall', '--yes'], { cwd: root });
      assert.equal(result.code, 0, result.stderr);
      assert.equal(await readFile(path.join(root, file), 'utf8'), '# mine\n', `${home} ${file}`);
      const deletions = result.stdout.split('Artifacts slated for deletion:')[1]?.split('\nPreserved')[0] ?? '';
      assert.ok(!deletions.includes(`- ${path.dirname(path.join(root, file))}\n`), `${home} ${file}`);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});

test('proof-uninstall-shared-home-router: a router edited between its markers is kept', async () => {
  const root = await setUp('.wolven-harness');
  try {
    const file = path.join(root, '.wolven-harness/AGENTS.md');
    const end = '<!-- wolven-harness:end -->';
    const edited = (await readFile(file, 'utf8')).replace(end, `Always run the linter.\n${end}`);
    await writeFile(file, edited);

    const result = await run(['uninstall', '--yes'], { cwd: root });

    assert.equal(result.code, 0, result.stderr);
    assert.equal(await readFile(file, 'utf8'), edited);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('proof-uninstall-shared-home-late-change: what changes while the prompt is open survives and is named', async () => {
  const root = await setUp('.config');
  try {
    const at = (rel: string) => path.join(root, '.config', rel);
    const prompts = {
      confirm: async ({ message }: { message: string }) => {
        if (!message.startsWith('Proceed with removal')) return false;
        await writeFile(at('.agents/added.md'), '# mine\n');
        await appendFile(at('AGENTS.md'), '\nMy edit.\n');
        await rm(at('.agents/rules/comments.md'));
        await mkdir(at('.agents/rules/comments.md'));
        await writeFile(at('.agents/rules/comments.md/inside.md'), '# mine\n');
        return true;
      },
    } as unknown as Io['prompts'];

    const result = await run(['uninstall'], { cwd: root, isTTY: true, prompts });

    assert.equal(result.code, 0, result.stderr);
    const left = (await filesUnder(path.join(root, '.config'))).filter((file) => !file.startsWith('docs/'));
    assert.deepEqual(left, ['.agents/added.md', '.agents/rules/comments.md/inside.md', 'AGENTS.md']);
    const report = result.stdout.split('Uninstall complete')[1] ?? '';
    assert.ok(report.includes(`✔ ${at('AGENTS.md')}\n`));
    assert.ok(report.includes(`✔ ${at('.agents/rules/comments.md/inside.md')}\n`));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("proof-uninstall-full-wolven-md: a project's own WOLVEN.md is kept and the one setup wrote is removed", async () => {
  for (const own of [true, false]) {
    const config = { version: 1, gitHost: 'gh', runtimes: ['claude'], layout: 'home' };
    const root = await makeRepo(
      { '.wolven-harness.json': JSON.stringify(config), ...(own ? { 'WOLVEN.md': '# Our notes\n' } : {}) },
      { git: true },
    );
    try {
      const installed = await run(SETUP, { cwd: root });
      assert.equal(installed.code, 0, installed.stderr);

      const result = await run(['uninstall', '--yes'], { cwd: root });

      assert.equal(result.code, 0, result.stderr);
      assert.equal(await pathExists(path.join(root, 'WOLVEN.md')), own);
      assert.equal(result.stdout.includes(`✔ ${path.join(root, 'WOLVEN.md')}\n`), own);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});
