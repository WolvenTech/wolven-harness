import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { discoverPrefix, fetchTlcSkills } from '../src/setup/tlc.js';
import { makeRepo } from './helpers/fixture.js';

const PREFIX = 'agent-skills-main';

test('tlc-discover-prefix: finds the prefix from the two SKILL.md files and root LICENSE', () => {
  const entries = [
    `${PREFIX}/README.md`,
    `${PREFIX}/tlc-spec-lean/SKILL.md`,
    `${PREFIX}/tlc-spec-driven/SKILL.md`,
    `${PREFIX}/LICENSE`,
    `${PREFIX}/tlc-spec-lean/scripts/validate_plan.py`,
  ];
  assert.equal(discoverPrefix(entries), PREFIX);
});

test('tlc-discover-prefix: a missing driven SKILL.md or LICENSE leaves the prefix unknown', () => {
  assert.equal(discoverPrefix([`${PREFIX}/tlc-spec-lean/SKILL.md`]), undefined);
  assert.equal(discoverPrefix([`${PREFIX}/tlc-spec-lean/SKILL.md`, `${PREFIX}/tlc-spec-driven/SKILL.md`]), undefined);
});

type Exec = (
  cmd: string,
  args: string[],
  opts: { cwd?: string; maxBuffer?: number },
) => Promise<{ stdout: string; stderr: string }>;

function mockTarExec(listing: string): Exec {
  return async (cmd, args) => {
    if (cmd === 'python3') return { stdout: 'Python 3.12.0\n', stderr: '' };
    if (cmd === 'tar' && args[0] === '--version') return { stdout: 'tar (GNU tar) 1.34\n', stderr: '' };
    if (cmd === 'tar' && args[0] === '-tzf') return { stdout: listing, stderr: '' };
    if (cmd === 'tar' && args[0] === '-xzf') {
      const stage = args[args.indexOf('-C') + 1];
      const members = args.slice(args.indexOf('-C') + 2);
      for (const member of members) {
        const full = path.join(stage, member);
        if (member.endsWith('LICENSE')) {
          await mkdir(path.dirname(full), { recursive: true });
          await writeFile(full, 'CC-BY-4.0 license text\n');
        } else {
          await mkdir(full, { recursive: true });
          await writeFile(
            path.join(full, 'SKILL.md'),
            `---\nname: ${member.split('/').at(-1)}\ndescription: x\n---\nbody\n`,
          );
        }
      }
      return { stdout: '', stderr: '' };
    }
    throw new Error(`unexpected exec: ${cmd} ${args.join(' ')}`);
  };
}

const LISTING = `${PREFIX}/tlc-spec-lean/SKILL.md\n${PREFIX}/tlc-spec-lean/scripts/validate_plan.py\n${PREFIX}/tlc-spec-driven/SKILL.md\n${PREFIX}/LICENSE\n`;

test('tlc-fetch: extracts the two full skills plus LICENSE and swaps atomically', async () => {
  const root = await makeRepo({});
  const skillsDir = path.join(root, '.wolven-harness', '.agents', 'skills');

  const result = await fetchTlcSkills(skillsDir, {
    fetchImpl: (async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) })) as typeof fetch,
    execFileImpl: mockTarExec(LISTING),
  });

  assert.equal(result.ok, true, result.warnings.join('; '));
  assert.deepEqual(result.installed, ['tlc-spec-lean', 'tlc-spec-driven', 'LICENSE']);
  for (const skill of ['tlc-spec-lean', 'tlc-spec-driven']) {
    assert.ok((await readFile(path.join(skillsDir, skill, 'SKILL.md'), 'utf8')).includes(skill));
  }
  assert.equal(await readFile(path.join(skillsDir, 'LICENSE'), 'utf8'), 'CC-BY-4.0 license text\n');
  assert.deepEqual(result.warnings, [], 'no missing-tool warnings');
});

test('tlc-fetch: a missing tar warns and leaves the skills dir alone', async () => {
  const root = await makeRepo({ 'existing-skill/SKILL.md': 'keep\n' });
  const skillsDir = path.join(root, '.wolven-harness', '.agents', 'skills');
  await mkdir(path.join(skillsDir, 'existing-skill'), { recursive: true });
  await writeFile(path.join(skillsDir, 'existing-skill', 'SKILL.md'), 'keep\n');

  const result = await fetchTlcSkills(skillsDir, {
    execFileImpl: async () => {
      throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    },
  });

  assert.equal(result.ok, false);
  assert.ok(
    result.warnings.some((w) => w.includes('tar')),
    result.warnings.join('; '),
  );
  assert.deepEqual(result.installed, []);
  assert.equal(await readFile(path.join(skillsDir, 'existing-skill', 'SKILL.md'), 'utf8'), 'keep\n');
});

test('tlc-fetch: an old python3 warns but does not block the fetch', async () => {
  const root = await makeRepo({});
  const skillsDir = path.join(root, '.wolven-harness', '.agents', 'skills');

  const result = await fetchTlcSkills(skillsDir, {
    fetchImpl: (async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) })) as typeof fetch,
    execFileImpl: (async (cmd, args) => {
      if (cmd === 'python3') return { stdout: 'Python 2.7.0\n', stderr: '' };
      return mockTarExec(LISTING)(cmd, args, {});
    }) as Exec,
  });

  assert.equal(result.ok, true);
  assert.ok(
    result.warnings.some((w) => w.includes('python3')),
    result.warnings.join('; '),
  );
});
