import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const template = path.join(repoRoot, 'templates/.agents/skills/code-loop');
const local = path.join(repoRoot, '.agents/skills/code-loop');

async function filesUnder(dir: string, prefix = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(path.join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) out.push(...(await filesUnder(dir, rel)));
    else out.push(rel);
  }
  return out.sort();
}

test('code-loop: explicit ask only, new ask entry, and targeted create-prd bootstrap', async () => {
  await assertSkillBasics('code-loop');
  const skill = await readSkill('code-loop');
  const frontmatter = skill.frontmatter;
  const openai = parseYaml(await skill.read('agents/openai.yaml')) as {
    policy?: { allow_implicit_invocation?: boolean };
  };

  assert.equal(frontmatter['disable-model-invocation'], true);
  assert.equal(openai.policy?.allow_implicit_invocation, false);
  assert.match(skill.body, /Only the Human starts a run/);
  assert.match(skill.body, /existing PRD, spec or plan/);
  assert.match(skill.body, /create-prd/);
  assert.match(skill.body, /configured harness home's `\.agents\/skills\/` directory using its resolved path/);
  assert.match(skill.body, /wolven-harness skills --skills create-prd --runtimes <runtime> --scope project/);
  assert.match(skill.body, /If that installer is unavailable or fails, stop/);
});

test('code-loop: one approval sizes small and large runs and stops on growth', async () => {
  const body = (await readSkill('code-loop')).body;

  assert.match(body, /explicitly approves both the PRD and the proposed size/);
  assert.match(body, /Small:[\s\S]*do not write a spec or plan/);
  assert.match(body, /completed steps and the PRD acceptance/);
  assert.match(body, /Large:[\s\S]*use `code-spec` and `code-plan`/);
  assert.match(body, /every typed Unresolved row/);
  assert.match(body, /stop before expanding it and ask whether to switch to a large run/);
});

test('code-loop: follows installed orchestrate or its documented runtime contract', async () => {
  const body = (await readSkill('code-loop')).body;

  assert.match(body, /installed `orchestrate` skill and its model-ladder reference/);
  assert.doesNotMatch(body, /docs\/prds\/orchestrate\/orchestrate-prd\.md/);
  assert.match(body, /Do not duplicate its model ladder or invent runtime controls/);
  assert.match(body, /locked plan/);
  assert.match(body, /already-approved ask and the explicit named model or resolved default/);
  assert.match(body, /Only a runtime with no spawn tool uses inline build/);
  assert.match(body, /If either is missing, stop before PRD approval or build/);
  assert.match(body, /missing lane skill is a prerequisite error/);
  assert.match(
    body,
    /When the runtime has no spawn tool, announce inline execution and mark the run as not orchestrated/,
  );
  assert.match(body, /installed peer skills' procedures inline under the original code-loop ask/);
  assert.match(body, /Do not independently invoke their ask-only entry gates/);
  assert.match(body, /Apply `code-execute` to the locked plan on a large run/);
  assert.match(body, /With `autocommit: false`, leave changes uncommitted during the build/);
  assert.match(body, /explicit loop ask authorizes the in-scope publication commit required by `code-pr`/);
  assert.match(body, /TRIED/);
  assert.match(body, /before opening or pushing a pull request/);
});

test('code-loop: independent review rounds are fresh, anchored, retry-safe, and capped', async () => {
  const body = (await readSkill('code-loop')).body;
  const hostOperations = await (await readSkill('code-pr')).read('references/host-operations.md');

  assert.match(body, /at most three rounds/);
  assert.match(body, /fresh reviewer with no session context/);
  assert.match(body, /different vendor, then a different model tier, then the builders' model/);
  assert.match(body, /claude` and `codex` on `PATH/);
  assert.match(body, /read-only context/);
  assert.match(body, /leaves out this loop's round summaries on Bitbucket Cloud/);
  assert.match(body, /Rerun the build gates on each such batch before pushing it/);
  assert.match(body, /fresh unresolved-thread read/);
  assert.match(body, /fresh no-conflicts read of the PR/);
  assert.match(body, /decline Nits with a reason and resolve their threads/);
  assert.match(body, /both check runs and commit statuses on the current head/);
  assert.match(body, /no unresolved Blocking thread from any round/);
  assert.match(body, /counts as a Blocking finding of the current round/);
  assert.match(body, /leaves orchestrate mode, clears the run's model choice/);
  assert.match(body, /Wait for pending checks on the post-closure head/);
  assert.match(body, /`layout: linked`, this install lands in visible/);
  assert.match(body, /one in-scope commit and push for each review-round fix and for closure/);
  assert.match(body, /On a `Needs the Human` verdict, post the round record, stop/);
  assert.match(body, /only when the head the reviewer saw is still the current head/);
  assert.match(body, /prove green checks only with the REST `statuses` read/);
  assert.match(body, /list each open Blocking finding with its thread link/);
  assert.match(body, /If none can start a fresh reviewer, stop/);
  assert.match(body, /\.\.\/code-pr\/references\/host-operations\.md/);
  assert.match(body, /anchored \*\*Blocking\*\* or \*\*Nit\*\*/);
  assert.match(body, /ordinary PR conversation comment per completed round/);
  assert.match(body, /host-operations\.md#code-loop-review-payloads/);
  assert.match(hostOperations, /GitHub findings:[\s\S]*`commit_id`[\s\S]*`side`/);
  assert.match(hostOperations, /Bitbucket Cloud findings:[\s\S]*`inline\.path`[\s\S]*`inline\.to`/);
  assert.match(hostOperations, /Round summaries:[\s\S]*`gh pr comment`/);
  assert.match(
    hostOperations,
    /Unresolved threads at closure:\*\* on Bitbucket Cloud, count only\s+non-deleted root comments \(no `parent`\) with no `resolution`/,
  );
  assert.match(hostOperations, /leave out\s+the loop's round summaries, which carry the run ID/);
  assert.match(
    hostOperations,
    /A top-level Human or bot\s+comment that is not a round summary counts until it is resolved/,
  );
  assert.match(body, /Record the expected post-closure head/);
  assert.match(body, /Only closure's own documentation commit may separate it from the reviewed head/);
  assert.match(body, /confirm it still equals the expected post-closure head/);
  assert.match(body, /If the head moved, the new commits have no review: do not claim merge-ready/);
  assert.match(body, /the PR head still equals the expected post-closure head/);
  assert.match(body, /fixed and declined finding counts, reviewer model, and check status/);
  assert.match(body, /detect an existing round summary by its run ID and round number/);
  assert.match(body, /Mark it with the run ID and round number/);
  assert.match(body, /Say explicitly when no different model was available/);
  assert.match(body, /missing, unavailable, or not-configured checks as unavailable, never green/);
  assert.match(body, /If a third round has any Blocking findings/);
  assert.match(body, /Even if follow-up work fixes them, there is no fresh zero-Blocking review proof/);
});

test('code-loop: closure requires final batch and fresh current-head evidence, never merges', async () => {
  const body = (await readSkill('code-loop')).body;

  assert.match(body, /pre-merge closure as the final batch/);
  assert.match(body, /freshly re-read check status against that expected head/);
  assert.match(body, /the reported checks are green on it/);
  assert.match(body, /Never merge or enable auto-merge/);
});

test('code-loop: in-repo skill copy matches the shipped template', async () => {
  const files = await filesUnder(template);
  assert.deepEqual(await filesUnder(local), files);
  for (const rel of files) {
    assert.deepEqual(await readFile(path.join(local, rel)), await readFile(path.join(template, rel)), rel);
  }
});
