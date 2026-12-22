import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { section } from './helpers/markdown.js';
import { flatten } from './helpers/prose.js';
import { assertSkillBasics, readSkill } from './helpers/skill-contract.js';
import { assertWritingSkill } from './helpers/writing-skill.js';

test('builder-brief: passes the shared skill contract checks', async () => {
  await assertSkillBasics('code-execute', { requireHarnessValidate: true });
});

test('builder-brief: documents all seven resume fields by name', async () => {
  const skill = await readSkill('code-execute');
  const names = [
    'Unit identifier',
    'Spec/plan paths',
    'Obligation / proof status',
    '`HEAD` commit',
    '`git status` summary',
    'Intended diff scope',
    'Decision on every discrepancy',
  ];
  for (const name of names) {
    assert.ok(skill.body.includes(name), `expected the resume field "${name}" to be named in the skill`);
  }
});

test('builder-brief: documents a pre-start print before mutate', async () => {
  const skill = await readSkill('code-execute');
  assert.ok(
    skill.headings.some((h) => /pre-start print/i.test(h)),
    'expected a pre-start print section',
  );
  assert.match(skill.body, /before (editing files|any mutate)/i);
});

test('builder-brief: validate must pass before a commit is asked for', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /validate before commit/i);
  assert.match(skill.body, /harness:validate/);
});

test('builder-brief: takes an iteration plan as input', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /iteration-<N>-plan\.md/);
});

test('builder-brief: the plan mark lands in the same commit as the work', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /plan('s)? mark[s]? land[s]?[^.\n]*(same|one) commit/i);
});

test('builder-brief: tells the parent to paste the brief and re-run the final check at every wave gate', async () => {
  const skill = await readSkill('code-execute');
  const flat = skill.body.replace(/\s+/g, ' ');
  assert.match(flat, /paste[^.]*(subagent's prompt|filled-in)/i);
  assert.match(flat, /builder-brief\.md/);
  assert.match(flat, /re-runs[^.]*final check[^.]*wave gate/i);
});

test('builder-brief: never auto-chains code-pr, code-review, or code-ci', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /never invoke `code-pr`,\s*`code-review`, or `code-ci` on its own/i);
  assert.match(skill.body, /[Aa]uto-chaining `code-pr`, `code-review`, or `code-ci` after every unit/);
});

test('builder-brief: invokes code-commit only when the resolved opt says to', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /invoke `code-commit` only when the resolved/i);
  assert.match(skill.body, /[Cc]ommit only on cadence/);
});

test('builder-brief.md carries the unit row verbatim placeholder and its Owns / must-not-touch', async () => {
  const skill = await readSkill('code-execute');
  const brief = await skill.read('references/builder-brief.md');

  assert.ok(skill.headings.length > 0);
  assert.match(brief, /Unit row \(verbatim from the plan\)/i);
  assert.match(brief, /Owns and must-not-touch/i);
  assert.match(brief, /Must not touch/i);
});

test('builder-brief.md restricts the subagent to tests only — no build, commit, or push', async () => {
  const skill = await readSkill('code-execute');
  const brief = await skill.read('references/builder-brief.md');
  assert.match(brief, /tests only[^.\n]*no build,? (no )?commit,? (or |no )?push/i);
});

test('builder-brief.md names the final check and requires both outputs pasted', async () => {
  const skill = await readSkill('code-execute');
  const brief = await skill.read('references/builder-brief.md');
  assert.match(brief, /harness:comments/);
  assert.match(brief, /harness:validate/);
  assert.match(brief, /paste both outputs/i);
});

test('builder-brief.md return shape names files, checklist, check outputs, and blockers', async () => {
  const skill = await readSkill('code-execute');
  const brief = await skill.read('references/builder-brief.md');
  assert.match(brief, /\*\*Files changed:\*\*/);
  assert.match(brief, /\*\*Checklist:\*\*/);
  assert.match(brief, /\*\*Check outputs:\*\*/);
  assert.match(brief, /\*\*Outside Owns \/ blockers:\*\*/);
});

test('builder-brief: says the brief is a paste-in prompt, not a registered agent', async () => {
  const skill = await readSkill('code-execute');
  const brief = await skill.read('references/builder-brief.md');
  assert.match(brief, /not a registered persona/i);
  assert.match(skill.body, /not a registered persona file/i);
});

test('builder-brief: reads the consumer opt from one named config path', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /\.agents\/code-commit\.config\.yml/);
});

test('builder-brief: both cadence keys are named with their defaults', async () => {
  const skill = await readSkill('code-execute');
  const flat = skill.body.replace(/\s+/g, ' ');
  assert.match(flat, /key's default: `autocommit: false`, `autocommit-rule: wave`/);
});

test('builder-brief: an unknown cadence value fails closed instead of guessing', async () => {
  const skill = await readSkill('code-execute');
  assert.match(skill.body, /fail-closed/i);
  assert.match(skill.body, /do not\s*\n?\s*guess/i);
  assert.match(skill.body, /name the bad key/i);
});

test('builder-brief: the three-row cadence table covers false, unit, and wave', async () => {
  const skill = await readSkill('code-execute');
  const flat = skill.body.replace(/\s+/g, ' ');
  assert.match(flat, /\| `false` \| ignored \| Skip `code-commit`/);
  assert.match(flat, /\| `true` \| `unit` \|/);
  assert.match(flat, /\| `true` \| `wave` \|/);
});

test('builder-brief: pre-start print states the resolved opt', async () => {
  const skill = await readSkill('code-execute');
  const preStart = skill.body.slice(
    skill.body.indexOf('## Pre-start print'),
    skill.body.indexOf('## Done-when checklist'),
  );
  assert.match(preStart, /[Rr]esolved opt/);
  assert.match(preStart, /`autocommit`/);
  assert.match(preStart, /`autocommit-rule`/);
});

async function executionCopies(): Promise<string[]> {
  return Promise.all(
    ['../.agents/skills/code-execute/SKILL.md', '../templates/.agents/skills/code-execute/SKILL.md'].map((path) =>
      readFile(new URL(path, import.meta.url), 'utf8').then((text) => text.replace(/\s+/g, ' ')),
    ),
  );
}

test('proof-execution-progress-fields', async () => {
  for (const text of await executionCopies()) {
    assert.match(text, /start or resume, on each unit state change, and at gate outcomes/);
    assert.match(text, /plan link when present, wave, unit ID and title, current activity and status, and executor/);
    assert.match(text, /actual dispatched agent name or ID once available; for `inline`, report `inline`/);
    assert.match(text, /Track concurrent units separately/);
    assert.match(text, /observed result and what can proceed/);
  }
});

test('proof-execution-native-tracker', async () => {
  for (const text of await executionCopies()) {
    assert.match(text, /active session exposes a callable native progress tool/);
    assert.match(text, /start or resume, unit state changes, and gate outcomes using its exposed schema/);
    assert.match(text, /Supplement fields it cannot represent in chat/);
    assert.match(
      text,
      /`TaskCreate` and `TaskUpdate` are available.*wave and unit ID.*returned task ID.*`TaskList` when available.*`TodoWrite` is exposed instead/,
    );
    assert.match(
      text,
      /Agent To-dos updater.*wave and unit ID.*merge behavior when available.*preserve unrelated items/,
    );
    assert.match(
      text,
      /`updateTodosToolCall` is a CLI stream key and `cursor\/update_todos` is an ACP client notification.*callable session tool/,
    );
    assert.match(
      text,
      /`update_plan` is exposed and callable.*complete checklist using `step` and `status`.*at most one item `in_progress`/,
    );
    assert.match(text, /parallel work, use one active wave-level entry and show each unit in the chat checkpoint/);
  }
});

test('proof-execution-chat-fallback', async () => {
  for (const text of await executionCopies()) {
    assert.match(
      text,
      /no callable updater is available or an update fails, report progress in chat at the applicable milestones/,
    );
    assert.match(text, /unphased or planless work, show the work and mode using available evidence/);
  }
});

test('proof-execution-progress-failure', async () => {
  for (const text of await executionCopies()) {
    assert.match(text, /blocked work, failed dispatch or checks, and the next action/);
    assert.match(text, /Keep completion pending until the existing proof gate passes/);
    assert.match(text, /tracker projects observed execution state; the plan retains resume authority/);
    assert.match(text, /Verify-before-claim.*fresh command output/);
    assert.match(text, /Honor the unit's `Subagent` value exactly/);
  }
});

test('proof-execution-human-gate', async () => {
  for (const text of await executionCopies()) {
    assert.match(text, /Human gate, post the decision needed, its owner, and the work waiting/);
    assert.match(text, /Resume affected work only after recording the decision/);
  }
});

test('proof-execution-chat-checkpoint', async () => {
  for (const text of await executionCopies()) {
    assert.match(
      text,
      /unit finish, at a gate, and between waves, post a chat checkpoint even with native tracking active/,
    );
    assert.match(text, /Link the real plan when present, give the wave/);
    assert.match(text, /\| Unit \| Executor \| State \| Latest activity or result \|/);
    assert.match(text, /Use equivalent headings in the chat language/);
    assert.match(text, /Unidade \/ Quem executa \/ Estado \/ Última atividade ou resultado/);
    assert.match(text, /Prefix the validated state with ✅ after its proof gate passes/);
    assert.match(text, /observed gate outcome when known and what comes next or stays blocked/);
  }
});

test('proof-daf-execute-routing: the skill and the builder brief route README, agent and mixed docs', async () => {
  const skill = await readSkill('code-execute');
  const files = {
    'code-execute/SKILL.md': skill.body,
    'code-execute/references/builder-brief.md': await skill.read('references/builder-brief.md'),
  };
  for (const [file, body] of Object.entries(files)) {
    assertWritingSkill(file, body, 'docs-for-humans');
    assertWritingSkill(file, body, 'docs-for-agents');
    const flat = body.replace(/\s+/g, ' ');
    assert.match(flat, /writes a README follows `docs-for-humans`/);
    assert.match(
      flat,
      /agent doc or a mixed doc \(PRD, spec, plan, ADR, note, deferral, map\) follows `docs-for-agents`/,
    );
  }
  assert.match(files['code-execute/references/builder-brief.md'], /\*\*Writing skills:\*\*.*did not run/);
});

test('proof-daf-execute-routing: plan edits are routed before step 1, one fallback per writing skill', async () => {
  const { body } = await readSkill('code-execute');
  const writing = flatten(section(body, '## Writing skills'));

  assert.match(writing, /every plan edit you make follows `docs-for-agents`, on a code-only unit too/);
  assert.ok(body.indexOf('## Writing skills') < body.indexOf('### 1. Pull unit'), 'routing comes before step 1');
  assert.match(section(body, '### 1. Pull unit'), /\(#writing-skills\)/);
  for (const skill of ['docs-for-humans', 'docs-for-agents']) {
    const sentence = `say in the reply that \`${skill}\` did not run`;
    assert.equal(flatten(body).split(sentence).length - 1, 1, `${skill}: fallback stated once`);
  }
});
