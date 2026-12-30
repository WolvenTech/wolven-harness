import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { checkPython3, checkQmd, fetchTlcSkills } from '../src/setup/tlc.js';

/** Builds a real gzipped tarball with a root prefix, in the shape fetchTlcSkills expects. */
async function makeTarball(): Promise<{ archive: string; root: string; tarball: Buffer }> {
  const root = await mkdtemp(path.join(tmpdir(), 'tlc-fixture-'));
  const prefix = path.join(root, 'agent-skills-main');
  await mkdir(path.join(prefix, 'tlc-spec-lean'), { recursive: true });
  await mkdir(path.join(prefix, 'tlc-spec-driven'), { recursive: true });
  await writeFile(path.join(prefix, 'tlc-spec-lean', 'SKILL.md'), '# Lean\n');
  await writeFile(path.join(prefix, 'tlc-spec-driven', 'SKILL.md'), '# Driven\n');
  await writeFile(path.join(prefix, 'LICENSE'), 'MIT\n');
  const archive = path.join(root, 'tlc.tar.gz');
  spawnSync('tar', ['-czf', archive, '-C', root, path.basename(prefix)]);
  return { archive, root, tarball: await readFile(archive) };
}

function okResponse(tarball: Buffer): Response {
  return { ok: true, status: 200, arrayBuffer: async () => tarball.buffer as ArrayBuffer } as Response;
}

test('fetchTlcSkills: writes both skills and the LICENSE from the tarball, discovering the root prefix', async () => {
  const fixture = await makeTarball();
  const target = await mkdtemp(path.join(tmpdir(), 'tlc-target-'));
  try {
    const result = await fetchTlcSkills(target, {
      fetchImpl: async () => okResponse(fixture.tarball),
      python3Check: async () => true,
    });

    assert.equal(result.status, 'ok');
    assert.equal(
      await readFile(path.join(target, '.agents', 'skills', 'tlc-spec-lean', 'SKILL.md'), 'utf8'),
      '# Lean\n',
    );
    assert.equal(
      await readFile(path.join(target, '.agents', 'skills', 'tlc-spec-driven', 'SKILL.md'), 'utf8'),
      '# Driven\n',
    );
    assert.equal(await readFile(path.join(target, 'LICENSE'), 'utf8'), 'MIT\n');
    assert.equal(result.written.length, 3);
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
    await rm(target, { recursive: true, force: true });
  }
});

test('fetchTlcSkills: a failed fetch degrades to skipped with a warning and writes nothing', async () => {
  const target = await mkdtemp(path.join(tmpdir(), 'tlc-target-'));
  try {
    const result = await fetchTlcSkills(target, {
      fetchImpl: async () => ({ ok: false, status: 500 }) as Response,
      python3Check: async () => true,
    });

    assert.equal(result.status, 'skipped');
    assert.equal(result.written.length, 0);
    assert.match(result.warning ?? '', /could not fetch the tlc-spec skills/);
    assert.deepEqual(await readdir(target), []);
  } finally {
    await rm(target, { recursive: true, force: true });
  }
});

test('fetchTlcSkills: a missing python3 still fetches but warns', async () => {
  const fixture = await makeTarball();
  const target = await mkdtemp(path.join(tmpdir(), 'tlc-target-'));
  try {
    const result = await fetchTlcSkills(target, {
      fetchImpl: async () => okResponse(fixture.tarball),
      python3Check: async () => false,
    });

    assert.equal(result.status, 'ok');
    assert.match(result.warning ?? '', /python3 \(3\.8\+\) is not on PATH/);
  } finally {
    await rm(fixture.root, { recursive: true, force: true });
    await rm(target, { recursive: true, force: true });
  }
});

test('checkPython3: absent python3 reports false', async () => {
  const empty = await mkdtemp(path.join(tmpdir(), 'no-py-'));
  try {
    assert.equal(await checkPython3({ PATH: empty }), false);
  } finally {
    await rm(empty, { recursive: true, force: true });
  }
});

test('checkQmd: absent qmd returns the one-line install hint', async () => {
  const empty = await mkdtemp(path.join(tmpdir(), 'no-qmd-'));
  const root = await mkdtemp(path.join(tmpdir(), 'qmd-root-'));
  try {
    const hint = await checkQmd(root, { PATH: empty });
    assert.match(hint ?? '', /npm install -g @tobilu\/qmd/);
  } finally {
    await rm(empty, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});
