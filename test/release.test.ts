import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function readJson(rel: string): Promise<Record<string, any>> {
  return JSON.parse(await readFile(path.join(repoRoot, rel), 'utf8'));
}

async function readWorkflow(): Promise<Record<string, any>> {
  return parseYaml(await readFile(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8'));
}

test('package-name: publishes publicly to npmjs as @wolven-tech/harness from the WolvenTech repository', async () => {
  const pkg = await readJson('package.json');
  const releaseConfig = await readJson('release-please-config.json');

  assert.equal(pkg.name, '@wolven-tech/harness');
  assert.equal(pkg.bin['wolven-harness'], 'dist/cli.js');
  assert.deepEqual(pkg.publishConfig, { access: 'public' });
  assert.equal(pkg.repository?.url, 'https://github.com/WolvenTech/wolven-harness.git');
  assert.equal(releaseConfig.packages['.']['package-name'], pkg.name);
});

test('package-manifest: the tarball ships dist, templates and known forms beside the default files', async () => {
  const pkg = await readJson('package.json');

  assert.deepEqual(pkg.files, ['dist', 'templates', 'known-forms.json']);
});

test('release-workflow: a push to main only opens the release PR; a manual run creates the release', async () => {
  const workflow = await readWorkflow();

  assert.deepEqual(workflow.on.push, { branches: ['main'] });
  assert.equal(workflow.on.workflow_dispatch?.inputs?.tag?.required, false);
  assert.equal(workflow.on.workflow_dispatch?.inputs?.tag?.default, '');

  const job = workflow.jobs['release-please'];
  assert.match(String(job.if), /github\.event_name == 'push'/);
  assert.match(String(job.if), /github\.event_name == 'workflow_dispatch' && inputs\.tag == ''/);
  const release = job.steps.find((s: Record<string, any>) =>
    String(s.uses ?? '').startsWith('googleapis/release-please-action@'),
  );
  assert.ok(release, 'release-please step present');
  assert.equal(release.id, 'release');
  assert.equal(release.with['config-file'], 'release-please-config.json');
  assert.equal(release.with['manifest-file'], '.release-please-manifest.json');
  assert.equal(release.with['skip-github-release'], "${{ github.event_name == 'push' }}");

  const releaseDoc = await readFile(path.join(repoRoot, 'site/release.md'), 'utf8');
  assert.match(releaseDoc, /push to `main` does not create the GitHub Release and does not publish/);
  assert.match(releaseDoc, /Run the `release` workflow by hand with the tag left empty/);
  assert.doesNotMatch(releaseDoc, /Merging the release PR tags/);
});

test('release-oidc: only the publish job can mint an OIDC token; release-please alone writes to the repo', async () => {
  const workflow = await readWorkflow();

  assert.deepEqual(workflow.permissions, { contents: 'read' });
  assert.deepEqual(workflow.jobs['release-please'].permissions, { contents: 'write', 'pull-requests': 'write' });
  assert.equal(workflow.jobs.build.permissions, undefined, 'build keeps the read-only default');
  assert.deepEqual(workflow.jobs.publish.permissions, { contents: 'read', 'id-token': 'write' });
});

test('release-oidc: build installs, builds and tests the release tag, then hands dist to publish', async () => {
  const workflow = await readWorkflow();
  const build = workflow.jobs.build;

  assert.match(String(build.if), /needs\.release-please\.outputs\.release_created == 'true'/);
  const runs = build.steps
    .filter((s: Record<string, any>) => s.run && s.name !== 'Verify manual retry targets a published release')
    .map((s: Record<string, any>) => String(s.run));
  assert.deepEqual(runs, [
    'node -e \'if (`v${require("./package.json").version}` !== process.env.RELEASE_TAG) process.exit(1)\'',
    'pnpm install --frozen-lockfile',
    'pnpm build',
    'pnpm test',
  ]);

  const upload = build.steps.find((s: Record<string, any>) =>
    String(s.uses ?? '').startsWith('actions/upload-artifact@'),
  );
  assert.equal(upload?.with?.path, 'dist');
});

test('release-oidc: publish runs no project install and publishes with the npm CLI', async () => {
  const workflow = await readWorkflow();
  const publish = workflow.jobs.publish;

  assert.deepEqual(publish.needs, ['release-please', 'build']);
  assert.match(String(publish.if), /needs\.build\.result == 'success'/);

  const runs = publish.steps.filter((s: Record<string, any>) => s.run).map((s: Record<string, any>) => String(s.run));
  assert.deepEqual(runs, ['npm install -g npm@11.20.0', 'npm publish --access public --ignore-scripts']);
  assert.ok(
    !publish.steps.some((s: Record<string, any>) => String(s.uses ?? '').startsWith('pnpm/action-setup@')),
    'no package manager for project dependencies in the publish job',
  );

  const setupNode = publish.steps.find((s: Record<string, any>) =>
    String(s.uses ?? '').startsWith('actions/setup-node@'),
  );
  assert.equal(setupNode?.with?.['registry-url'], undefined);
  assert.equal(setupNode?.with?.scope, undefined);
  for (const step of publish.steps) {
    assert.equal(step.env?.NODE_AUTH_TOKEN, undefined);
  }
});

test('release-oidc: a failed publish can be re-run by hand for an existing tag', async () => {
  const workflow = await readWorkflow();

  assert.equal(workflow.on.workflow_dispatch?.inputs?.tag?.required, false);
  assert.match(String(workflow.jobs.build.if), /github\.event_name == 'workflow_dispatch'/);
  const verifyRelease = workflow.jobs.build.steps.find(
    (s: Record<string, any>) => s.name === 'Verify manual retry targets a published release',
  );
  assert.match(String(verifyRelease.if), /github\.event_name == 'workflow_dispatch'/);
  assert.match(String(verifyRelease.if), /startsWith\(inputs\.tag, 'v'\)/);
  assert.equal(verifyRelease.env.GH_REPO, '${{ github.repository }}');
  assert.equal(verifyRelease.env.RELEASE_TAG, '${{ inputs.tag }}');
  assert.match(String(verifyRelease.run), /gh release view "\$RELEASE_TAG" --json tagName,isDraft/);
  assert.match(String(verifyRelease.run), /test "\$actual" = "\$RELEASE_TAG"/);
  const verifyVersion = workflow.jobs.build.steps.find(
    (s: Record<string, any>) => s.name === 'Verify release tag matches package version',
  );
  assert.equal(verifyVersion.env.RELEASE_TAG, '${{ needs.release-please.outputs.tag_name || inputs.tag }}');
  for (const job of ['build', 'publish']) {
    const checkout = workflow.jobs[job].steps.find((s: Record<string, any>) =>
      String(s.uses ?? '').startsWith('actions/checkout@'),
    );
    assert.match(String(checkout?.with?.ref), /inputs\.tag/);
  }
});

test('release-oidc: the workflow stores no secret', async () => {
  const raw = await readFile(path.join(repoRoot, '.github/workflows/release.yml'), 'utf8');

  assert.doesNotMatch(raw, /secrets\./);
});

test('release-oidc: the npm pin is at least 11.5.1, the minimum for OIDC trusted publishing', async () => {
  const workflow = await readWorkflow();
  const run = String(
    workflow.jobs.publish.steps.find((s: Record<string, any>) => /npm install -g npm@/.test(String(s.run ?? '')))?.run,
  );

  const version = run.match(/npm@(\d+\.\d+\.\d+)$/)?.[1];
  assert.ok(version, 'the pin is an exact version');
  assert.ok(version.localeCompare('11.5.1', undefined, { numeric: true }) >= 0, `npm@${version} must be >= 11.5.1`);
});

test('release-oidc: the PR gate and the release use the same pnpm and npm pins', async () => {
  const release = await readWorkflow();
  const ci = parseYaml(await readFile(path.join(repoRoot, '.github/workflows/ci.yml'), 'utf8'));

  const pnpmPin = (steps: Record<string, any>[]) =>
    steps.find((s) => String(s.uses ?? '').startsWith('pnpm/action-setup@'))?.with?.version;
  const npmPin = (steps: Record<string, any>[]) =>
    steps.find((s) => /npm install -g npm@/.test(String(s.run ?? '')))?.run;

  assert.equal(pnpmPin(release.jobs.build.steps), pnpmPin(ci.jobs.package.steps));
  assert.equal(npmPin(release.jobs.publish.steps), npmPin(ci.jobs.package.steps));
});

test('release-workflow: below 1.0 a feat bumps the patch and a breaking change bumps the minor', async () => {
  const config = await readJson('release-please-config.json');
  const manifest = await readJson('.release-please-manifest.json');

  assert.equal(config['release-type'], 'node');
  assert.equal(config['bump-minor-pre-major'], true);
  // why: without this flag a feat still bumps the minor before 1.0, and the assertion above would stay green.
  assert.equal(config['bump-patch-for-minor-pre-major'], true);
  assert.equal(config['include-component-in-tag'], false);
  // why: main requires the release pull request to be current.
  assert.equal(config['always-update'], true);
  // why: release-please applies package release-as before any bump and never clears it.
  // hazard: leaving release-as set pins every later release to that version.
  assert.equal(config.packages['.']['release-as'], undefined);
  assert.equal(config.packages?.['.']?.['package-name'], '@wolven-tech/harness');
  assert.equal(config.packages['.']['initial-version'], undefined);
  // why: release-please rewrites the manifest on every release, so only its shape is stable.
  assert.deepEqual(Object.keys(manifest), ['.']);
  assert.match(manifest['.'], /^\d+\.\d+\.\d+$/);
});

test('release-workflow: every job sets explicit timeout-minutes to prevent stale hanging runs', async () => {
  const workflow = await readWorkflow();

  for (const [id, job] of Object.entries<Record<string, any>>(workflow.jobs)) {
    assert.ok(typeof job['timeout-minutes'] === 'number', `${id} defines timeout-minutes`);
    assert.ok(job['timeout-minutes'] <= 15, `${id} timeout is at most 15 minutes`);
  }
});

test('pages-deploy: the guide publishes from the latest release, never from a push to main', async () => {
  const pages = parseYaml(await readFile(path.join(repoRoot, '.github/workflows/pages.yml'), 'utf8'));
  const release = await readWorkflow();

  assert.deepEqual(Object.keys(pages.on).sort(), ['workflow_dispatch', 'workflow_run']);
  assert.deepEqual(pages.on.workflow_run, { workflows: [release.name], types: ['completed'], branches: ['main'] });

  const { build, deploy } = pages.jobs;
  // why: a push also completes a Release run, so the build must tell the two apart.
  assert.match(String(build.if), /workflow_run\.event == 'workflow_dispatch'/);
  assert.match(String(build.if), /workflow_run\.conclusion == 'success'/);
  const find = build.steps.find((s: Record<string, any>) => s.id === 'release');
  assert.match(String(find?.run), /gh release view --json tagName/);
  // invariant: a Release that npm does not serve yet never reaches the guide, by either trigger.
  assert.match(String(find?.run), /npm view @wolven-tech\/harness dist-tags\.latest/);
  assert.equal(find?.if, undefined);

  // invariant: the lock covers picking the release, and only runs that publish share it.
  assert.equal(pages.concurrency['cancel-in-progress'], false);
  const publishes = String(build.if).replace(/^\$\{\{ | \}\}$/g, '');
  assert.equal(
    pages.concurrency.group,
    `\${{ (${publishes}) && 'pages' || format('pages-skipped-{0}', github.run_id) }}`,
  );
  const checkout = build.steps.find((s: Record<string, any>) => String(s.uses ?? '').startsWith('actions/checkout@'));
  assert.equal(
    checkout?.with?.ref,
    "${{ inputs.source == 'main' && 'refs/heads/main' || format('refs/tags/{0}', steps.release.outputs.tag) }}",
  );

  // invariant: main builds the guide only by hand, and only while nothing that ships changed since the release.
  assert.deepEqual(pages.on.workflow_dispatch.inputs.source.options, ['release', 'main']);
  assert.equal(pages.on.workflow_dispatch.inputs.source.default, 'release');
  const guard = build.steps.find((s: Record<string, any>) => /changed only the guide/.test(String(s.name)));
  assert.equal(guard?.if, "${{ inputs.source == 'main' }}");
  assert.equal(guard?.env?.TAG, '${{ steps.release.outputs.tag }}');
  assert.match(String(guard?.run), /git diff --name-only "\$TAG" HEAD \| grep -vE '\^\(site\|\\\.github\)\/'/);
  assert.match(String(guard?.run), /exit 1/);
  assert.ok(build.steps.indexOf(guard) === build.steps.indexOf(checkout) + 1, 'the guard runs before any install');

  // invariant: the job that installs dependencies can never mint an OIDC token.
  assert.deepEqual(pages.permissions, { contents: 'read' });
  assert.equal(build.permissions, undefined);
  assert.equal(deploy.needs, 'build');
  assert.deepEqual(deploy.permissions, { pages: 'write', 'id-token': 'write' });
  assert.ok(!deploy.steps.some((s: Record<string, any>) => String(s.uses).startsWith('actions/checkout@')));

  // invariant: a retried deploy reuses the old artifact, so its version is checked again first.
  assert.equal(build.outputs.tag, '${{ steps.release.outputs.tag }}');
  const [check, ...others] = deploy.steps as Array<Record<string, any>>;
  assert.equal(check?.env?.TAG, '${{ needs.build.outputs.tag }}');
  assert.match(String(check?.run), /npm view @wolven-tech\/harness dist-tags\.latest/);
  assert.ok(!others.some((s) => s.run), 'the deploy job runs no project code');
});
