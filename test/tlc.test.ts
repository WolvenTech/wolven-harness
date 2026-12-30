import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { fetchTlcSkills, parsePythonVersion, TLC_LICENSE, TLC_SKILLS } from '../src/setup/tlc.js';

const execFileAsync = promisify(execFile);

const realExec = async (cmd: string, args: string[]) => {
  const r = await execFileAsync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { stdout: String(r.stdout), stderr: String(r.stderr) };
};

/** Builds a real `.tar.gz` with `rootPrefix` at the top, holding the two skills, a LICENSE, and one unrelated file. */
async function makeTarball(rootPrefix: string): Promise<Buffer> {
  const dir = await mkdtemp(path.join(tmpdir(), 'tlc-src-'));
  const root = path.join(dir, rootPrefix);
  await mkdir(path.join(root, 'tlc-spec-lean'), { recursive: true });
  await mkdir(path.join(root, 'tlc-spec-driven'), { recursive: true });
  await mkdir(path.join(root, 'other'), { recursive: true });
  await writeFile(path.join(root, 'tlc-spec-lean', 'SKILL.md'), '# lean\n');
  await writeFile(path.join(root, 'tlc-spec-driven', 'SKILL.md'), '# driven\n');
  await writeFile(path.join(root, 'LICENSE'), 'CC-BY-4.0\n');
  await writeFile(path.join(root, 'other', 'skip.md'), '# skip\n');

  const out = path.join(dir, 'archive.tar.gz');
  const result = spawnSync('tar', ['-czf', out, '-C', dir, rootPrefix], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const bytes = await readFile(out);
  await rm(dir, { recursive: true, force: true });
  return bytes;
}

async function filesUnder(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (entry.isFile()) out.push(path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
  }
  return out.sort();
}

test('tlc fetch extracts only the two skills and LICENSE regardless of root prefix', async () => {
  for (const prefix of ['agent-skills-main', 'development', 'agent-skills-abc123']) {
    const bytes = await makeTarball(prefix);
    const dest = await mkdtemp(path.join(tmpdir(), 'tlc-dest-'));
    try {
      const outcome = await fetchTlcSkills(dest, {
        fetchBytes: async () => bytes.buffer.slice(0) as ArrayBuffer,
        exec: realExec,
      });
      assert.equal(outcome.failed, false, outcome.warnings.join('; '));
      assert.deepEqual(outcome.extracted.sort(), [`${TLC_LICENSE}`, ...TLC_SKILLS.map((s) => `${s}/SKILL.md`)].sort());
      assert.deepEqual(await filesUnder(dest), [`${TLC_LICENSE}`, ...TLC_SKILLS.map((s) => `${s}/SKILL.md`)].sort());
      assert.match(await readFile(path.join(dest, 'tlc-spec-lean', 'SKILL.md'), 'utf8'), /# lean/);
      assert.match(await readFile(path.join(dest, 'tlc-spec-driven', 'SKILL.md'), 'utf8'), /# driven/);
      assert.match(await readFile(path.join(dest, TLC_LICENSE), 'utf8'), /CC-BY-4.0/);
    } finally {
      await rm(dest, { recursive: true, force: true });
    }
  }
});

test('tlc fetch falls back cleanly offline without touching dest', async () => {
  const dest = await mkdtemp(path.join(tmpdir(), 'tlc-offline-'));
  try {
    await writeFile(path.join(dest, 'keep.md'), 'keep\n');
    const outcome = await fetchTlcSkills(dest, {
      fetchBytes: async () => {
        throw new Error('network down');
      },
      exec: realExec,
    });
    assert.equal(outcome.failed, true);
    assert.deepEqual(outcome.extracted, []);
    assert.match(outcome.warnings[0], /offline|fetch/i);
    assert.deepEqual(await filesUnder(dest), ['keep.md']);
  } finally {
    await rm(dest, { recursive: true, force: true });
  }
});

test('tlc fetch warns non-blockingly when python3 3.8+ is absent', async () => {
  const bytes = await makeTarball('agent-skills-main');
  const dest = await mkdtemp(path.join(tmpdir(), 'tlc-nopy-'));
  const noPython = async (cmd: string, args: string[]) => {
    if (cmd === 'python3') throw new Error('not found');
    return realExec(cmd, args);
  };
  try {
    const outcome = await fetchTlcSkills(dest, {
      fetchBytes: async () => bytes.buffer.slice(0) as ArrayBuffer,
      exec: noPython,
    });
    assert.equal(outcome.failed, false);
    assert.ok(
      outcome.warnings.some((w) => /python3/.test(w)),
      'missing python3 is warned',
    );
    assert.equal((await filesUnder(dest)).length, 3);
  } finally {
    await rm(dest, { recursive: true, force: true });
  }
});

test('tlc parsePythonVersion reads a Python release line', () => {
  assert.deepEqual(parsePythonVersion('Python 3.15.2\n'), [3, 15]);
  assert.deepEqual(parsePythonVersion('Python 3.8.0\n'), [3, 8]);
  assert.equal(parsePythonVersion('not python\n'), undefined);
});
