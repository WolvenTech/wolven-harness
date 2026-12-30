import { execFile } from 'node:child_process';
import type { Dirent } from 'node:fs';
import { lstat, readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { classifyFrontmatter, parseFrontmatter, skillIdentity } from '../frontmatter.js';
import { runtimeRow } from '../setup/runtimes.js';
import type { RepoContext } from './repo.js';
import { buildRepoContext } from './repo.js';
import type { Finding } from './report.js';

const RULE_CITATION_RE = /\.agents\/rules\/[A-Za-z0-9._-]+\.md/g;
const CITING_FILES = ['WOLVEN.md', 'AGENTS.md'];
const HARNESS_START_MARKER = '<!-- wolven-harness:start -->';

const claude = runtimeRow('claude');
if (claude.entryFile === undefined) throw new Error('The registered runtime must name its entry file');
/** Harness paths every clone needs; `harness-ignored` checks the ones present on disk. */
const HARNESS_PATHS = [
  '.agents/skills',
  '.agents/rules',
  '.agents/hooks',
  '.qmd',
  'docs',
  claude.skills.path,
  'AGENTS.md',
  claude.entryFile.path,
  '.wolven-harness.json',
];

/**
 * True when following `p` reaches an inode. A missing path or a dangling
 * symlink is ENOENT, and a file used as a directory along the path is
 * ENOTDIR; both are absent.
 */
async function followedPathExists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') return false;
    throw err;
  }
}

/** Reads `p` as utf8, or `undefined` when it can't be read (missing, not a file, ...). */
async function readOptional(p: string): Promise<string | undefined> {
  try {
    return await readFile(p, 'utf8');
  } catch {
    return undefined;
  }
}

/**
 * Walks every directory directly under `.agents/skills/` once and applies
 * two rules to each `SKILL.md`. A missing skills dir yields no findings.
 *
 * - `skill-frontmatter` (error): the `SKILL.md` must exist, and its
 *   frontmatter must parse and carry non-empty string `name` and
 *   `description`.
 * - `skill-stub-open` (warning, exit 0): frontmatter carrying
 *   `metadata.wolven-harness: stub` is an open stub; the finding names the
 *   file and tells the reader to define the skill and then remove the
 *   marker. Any other `metadata` value, or none, raises nothing. It fires
 *   whenever the frontmatter parses, independent of `skill-frontmatter`.
 */
async function checkSkills(root: string): Promise<{ frontmatter: Finding[]; stubs: Finding[] }> {
  const skillsDir = path.join(root, '.agents', 'skills');

  let entries: Dirent[];
  try {
    entries = await readdir(skillsDir, { withFileTypes: true });
  } catch {
    return { frontmatter: [], stubs: [] };
  }

  const findings: Finding[] = [];
  const stubs: Finding[] = [];
  const dirs = entries
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  for (const dir of dirs) {
    const relFile = `.agents/skills/${dir}/SKILL.md`;
    const raw = await readOptional(path.join(skillsDir, dir, 'SKILL.md'));

    if (raw === undefined) {
      findings.push({ level: 'error', rule: 'skill-frontmatter', file: relFile, message: 'missing SKILL.md' });
      continue;
    }

    const classified = classifyFrontmatter(raw);
    if (classified.kind === 'missing') {
      findings.push({ level: 'error', rule: 'skill-frontmatter', file: relFile, message: 'missing frontmatter' });
      continue;
    }
    if (classified.kind === 'unparseable') {
      findings.push({
        level: 'error',
        rule: 'skill-frontmatter',
        file: relFile,
        message: 'unparseable frontmatter',
      });
      continue;
    }

    const { name, description } = skillIdentity(classified.value);

    const missing: string[] = [];
    if (!name) missing.push('name');
    if (!description) missing.push('description');

    if (missing.length > 0) {
      findings.push({
        level: 'error',
        rule: 'skill-frontmatter',
        file: relFile,
        message: `missing or empty frontmatter field(s): ${missing.join(', ')}`,
      });
    }

    const metadata = classified.value.metadata;
    const isOpenStub =
      typeof metadata === 'object' &&
      metadata !== null &&
      (metadata as Record<string, unknown>)['wolven-harness'] === 'stub';

    if (isOpenStub) {
      stubs.push({
        level: 'warn',
        rule: 'skill-stub-open',
        file: relFile,
        message: 'open stub: define the skill, then remove the wolven-harness: stub marker',
      });
    }
  }

  return { frontmatter: findings, stubs };
}

/**
 * Rule `rule-missing`: every `.agents/rules/<name>.md` cited in
 * `WOLVEN.md` or `AGENTS.md` must exist. One finding per missing cited
 * path, per citing line.
 */
async function checkRuleCitations(root: string): Promise<Finding[]> {
  const findings: Finding[] = [];

  for (const relFile of CITING_FILES) {
    const content = await readOptional(path.join(root, relFile));
    if (content === undefined) continue;

    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const cited = lines[i].match(RULE_CITATION_RE) ?? [];
      for (const citedPath of cited) {
        const exists = await followedPathExists(path.join(root, citedPath));
        if (!exists) {
          findings.push({
            level: 'error',
            rule: 'rule-missing',
            file: relFile,
            line: i + 1,
            message: `cited rule not found: ${citedPath}`,
          });
        }
      }
    }
  }

  return findings;
}

/**
 * Rule `step0-pending`: while `WOLVEN.md` exists and `AGENTS.md` lacks the
 * harness section start marker, warn (exit 0) rather than fail. A plain-text
 * mention of `WOLVEN.md` does not count as having run step 0.
 */
async function checkStep0Pending(root: string): Promise<Finding[]> {
  const wolvenExists = await followedPathExists(path.join(root, 'WOLVEN.md'));
  if (!wolvenExists) return [];

  const agentsContent = await readOptional(path.join(root, 'AGENTS.md'));
  const hasHarnessSection = agentsContent?.includes(HARNESS_START_MARKER) ?? false;
  if (hasHarnessSection) return [];

  return [
    {
      level: 'warn',
      rule: 'step0-pending',
      file: 'WOLVEN.md',
      message: 'WOLVEN.md exists, but AGENTS.md lacks the wolven-harness block',
    },
  ];
}

/**
 * Runs `git check-ignore --stdin -z -v -n` over `paths` and returns its raw
 * NUL-separated output: four fields per path (source, line, pattern, path),
 * empty fields when no rule matched.
 */
function gitCheckIgnore(root: string, paths: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      'git',
      ['check-ignore', '--stdin', '-z', '-v', '-n'],
      { cwd: root, maxBuffer: 1024 * 1024 },
      (error, stdout) => {
        // invariant: exit 1 only means no path matched; any other failure surfaces.
        if (error && (error as { code?: unknown }).code !== 1) reject(error);
        else resolve(stdout);
      },
    );
    child.stdin?.end(paths.map((p) => `${p}\0`).join(''));
  });
}

/**
 * Rule `harness-ignored`: every harness path present on disk must be able
 * to reach other clones. A path excluded by an ignore rule (`.gitignore`,
 * `.git/info/exclude`, or the global excludes file) is an error naming the
 * rule. A path whose last matching rule is a `!` re-include is fine, and
 * tracked files are never reported, since git applies ignore rules only to
 * untracked ones.
 */
async function checkHarnessIgnored(ctx: RepoContext): Promise<Finding[]> {
  const { root } = ctx;
  let candidates = HARNESS_PATHS;
  if (ctx.homePrefix) {
    const nestedIgnore = await readOptional(path.join(root, '.gitignore'));
    const included = (nestedIgnore ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('!'))
      .map((line) =>
        line
          .slice(1)
          .replace(/^\//, '')
          .replace(/\/\*\*$/, '')
          .replace(/\/$/, ''),
      )
      .filter((rel) => rel !== '' && !/[*?[\]{}]/.test(rel));
    candidates = [...new Set(included)].filter((rel) => !included.some((other) => other.startsWith(`${rel}/`)));
  }
  const present: string[] = [];
  for (const rel of candidates) {
    try {
      await lstat(path.join(root, rel));
      present.push(rel);
    } catch {
      // why: an absent path has nothing to share, so it is not checked.
    }
  }
  if (present.length === 0) return [];

  const fields = (await gitCheckIgnore(root, present)).split('\0');
  const findings: Finding[] = [];
  for (let i = 0; i + 3 < fields.length; i += 4) {
    const [source, line, pattern, rel] = fields.slice(i, i + 4);
    if (pattern === '' || pattern.startsWith('!')) continue;
    findings.push({
      level: 'error',
      rule: 'harness-ignored',
      file: rel,
      message: ctx.homePrefix
        ? `excluded by ignore rule "${pattern}" (${source}:${line}), so other clones and CI never get it. Update that rule to let the versioned harness paths through.`
        : `excluded by ignore rule "${pattern}" (${source}:${line}), so other clones and CI never get it; add re-include rules after that line`,
    });
  }
  return findings;
}

/** Warns about profile documents outside the quiet-install home without validating client content. */
async function checkHarnessMisplaced(ctx: RepoContext): Promise<Finding[]> {
  if (!ctx.homePrefix || !ctx.gitRoot) return [];
  const client = await buildRepoContext(ctx.gitRoot, { ignoreEntries: [] });
  const folders: Record<string, string> = {
    adr: 'adrs',
    prd: 'prds',
    spec: 'specs',
    note: 'notes',
    deferral: 'deferrals',
    map: 'maps',
  };
  const findings: Finding[] = [];
  // why: a document lands here by habit or from a prior full install, only under the root docs folders; no other client file is opened.
  const strayFolder = new RegExp(`^docs/(${Object.values(folders).join('|')})/.+\\.md$`);
  for (const rel of client.files) {
    if (rel.startsWith(`${ctx.homePrefix}/`) || !strayFolder.test(rel)) continue;
    let content: string;
    try {
      content = await client.read(rel);
    } catch {
      continue;
    }
    const type = parseFrontmatter(content)?.type;
    if (typeof type !== 'string' || !Object.hasOwn(folders, type)) continue;
    findings.push({
      level: 'warn',
      rule: 'harness-misplaced',
      file: rel,
      message: `harness document belongs under ${ctx.homePrefix}/docs/${folders[type]}/. Move it there to include it in harness validation.`,
    });
  }
  return findings;
}

/**
 * Checks the harness spine: skill frontmatter, open skill stubs,
 * cited-rule existence, harness paths excluded by ignore rules, and the
 * step-0-pending warning. Reads the working
 * tree directly via `node:fs/promises` against `ctx.root`, not `ctx.files`
 * — `WOLVEN.md` and `.agents/**` stay untracked until someone commits them,
 * and these checks must still see them.
 */
export async function checkSpine(ctx: RepoContext): Promise<Finding[]> {
  const [skills, ruleFindings, ignoredFindings, step0Findings, misplacedFindings] = await Promise.all([
    checkSkills(ctx.root),
    checkRuleCitations(ctx.root),
    checkHarnessIgnored(ctx),
    checkStep0Pending(ctx.root),
    checkHarnessMisplaced(ctx),
  ]);

  return [
    ...skills.frontmatter,
    ...skills.stubs,
    ...ruleFindings,
    ...ignoredFindings,
    ...step0Findings,
    ...misplacedFindings,
  ];
}
