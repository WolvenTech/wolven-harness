import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isQuietMapped } from '../src/setup/apply.ts';
import { mapQuietInstallPaths } from '../src/setup/path-map.ts';
import { parseSkillFrontmatter, renderQmdIndex, renderRouter } from '../src/setup/render-wolven.ts';
import { SKILL_SETS, skillFolders } from '../src/setup/skill-sets.ts';

/** Release tags whose templates `setup` once copied into consumer repos. */
export const TAGS = ['v0.1.0', 'v0.1.1', 'v0.2.0', 'v0.3.0', 'v0.3.1', 'v0.3.2', 'v0.4.0', 'v0.4.1'];

/** The release tags whose `setup` could write a quiet install. */
const QUIET_TAGS = new Set(['v0.4.0', 'v0.4.1']);

/** Where the table lives; it ships through `"files"` in `package.json`. */
export const TABLE_PATH = 'known-forms.json';

/** Template files `setup` installs under a different name, as `INSTALLED_AS` in `src/setup/apply.ts` maps them. */
const INSTALLED_AS = {
  '.qmd/gitignore': '.qmd/.gitignore',
  '.wolven-harness/gitignore': '.gitignore',
  'docs/maps/gitignore': 'docs/maps/.gitignore',
};

/** The one template whose installed bytes depend on the skill-set choice. */
const QMD_INDEX = '.qmd/index.yml';

/** The router template, whose installed bytes depend on the skill-set choice and the layout. */
const ROUTER = 'WOLVEN.md';

const here = path.dirname(fileURLToPath(import.meta.url));
const defaultRoot = path.resolve(here, '..');

/** sha-256 hex of the given bytes. */
export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

/** Every subset of the optional skill sets, since each choice renders `.qmd/index.yml` differently. */
function setChoices() {
  return Array.from({ length: 2 ** SKILL_SETS.length }, (_, mask) => SKILL_SETS.filter((_set, i) => (mask >> i) & 1));
}

/**
 * Adds the installed-path forms of one template file to `forms`.
 * why: only templates a quiet install could come from (`quiet`) get the quiet
 * forms and the per-set `.qmd/index.yml` renders.
 */
function addTemplate(forms, template, bytes, quiet) {
  const installed = INSTALLED_AS[template] ?? template;
  if (installed === ROUTER) return;
  const text = bytes.toString('utf8');
  let variants = [bytes];
  if (installed === QMD_INDEX && quiet) {
    variants = setChoices().flatMap((sets) => [renderQmdIndex(text, sets), renderQmdIndex(text, sets, true)]);
  } else if (installed !== QMD_INDEX && quiet && isQuietMapped(installed)) {
    variants = [bytes, mapQuietInstallPaths(text)];
  }
  for (const variant of variants) addForm(forms, installed, variant);
}

/** Adds one installed form, given as bytes or text. */
function addForm(forms, installed, content) {
  if (!forms.has(installed)) forms.set(installed, new Set());
  forms.get(installed).add(sha256(typeof content === 'string' ? Buffer.from(content, 'utf8') : content));
}

/**
 * Adds every form of a whole template tree, given as `[template path, bytes]` pairs.
 * The router becomes `WOLVEN.md` in a full install and `AGENTS.md` in a quiet one.
 */
function addTemplates(forms, files, quiet) {
  const skills = [];
  for (const [template, bytes] of files) {
    addTemplate(forms, template, bytes, quiet);
    const folder = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/.exec(template)?.[1];
    const skill = folder === undefined ? undefined : parseSkillFrontmatter(bytes.toString('utf8'));
    if (skill !== undefined) skills.push({ folder, ...skill });
  }
  const router = files.find(([template]) => template === ROUTER)?.[1].toString('utf8');
  if (router === undefined) return;
  for (const sets of setChoices()) {
    const chosen = skills.filter(({ folder }) => skillFolders(sets).includes(folder));
    const full = renderRouter(router, chosen, sets);
    addForm(forms, ROUTER, full);
    // why: releases before the quiet install could head the skills table this way.
    if (!quiet) addForm(forms, ROUTER, full.replace('| Skill | Description |', '| Skill | Use when |'));
    if (quiet) addForm(forms, 'AGENTS.md', renderRouter(router, chosen, sets, true));
  }
}

/** True when `tag` resolves in the repository at `root`. */
function hasTag(root, tag) {
  try {
    execFileSync('git', ['rev-parse', '--verify', '--quiet', `refs/tags/${tag}`], { cwd: root, stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

/** Template paths under `templates/` at `tag`, read from git without a checkout. */
function tagTemplates(root, tag) {
  const out = execFileSync('git', ['ls-tree', '-r', '--name-only', tag, '--', 'templates/'], {
    cwd: root,
    encoding: 'utf8',
  });
  return out.split('\n').filter((line) => line !== '');
}

/** Regular files under `dir`, `/`-joined and sorted. */
function walk(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .sort();
}

/** The forms the working tree's `templates/` writes now, as `{ installed path: [sha-256] }`. */
export function currentForms(root = defaultRoot) {
  const forms = new Map();
  const dir = path.join(root, 'templates');
  addTemplates(
    forms,
    walk(dir).map((template) => [template, readFileSync(path.join(dir, template))]),
    true,
  );
  return toTable(forms);
}

/** Reads the committed table, or an empty one when it does not exist yet. */
export function readTable(root = defaultRoot) {
  const file = path.join(root, TABLE_PATH);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { forms: {} };
}

function toTable(forms) {
  const sorted = {};
  for (const installed of [...forms.keys()].sort()) sorted[installed] = [...forms.get(installed)].sort();
  return { forms: sorted };
}

/**
 * The table the generator would write: the committed forms, every form each
 * release tag present in the repository wrote, and the working tree's.
 * invariant: a form already in the table is never dropped, so the table only grows.
 */
export function build(root = defaultRoot) {
  const forms = new Map();
  const add = (table) => {
    for (const [installed, shas] of Object.entries(table.forms)) {
      if (!forms.has(installed)) forms.set(installed, new Set());
      for (const sha of shas) forms.get(installed).add(sha);
    }
  };
  add(readTable(root));
  add(currentForms(root));
  for (const tag of TAGS) {
    if (!hasTag(root, tag)) continue;
    const tagForms = new Map();
    const files = tagTemplates(root, tag).map((file) => [
      file.slice('templates/'.length),
      execFileSync('git', ['show', `${tag}:${file}`], { cwd: root, maxBuffer: 64 * 1024 * 1024 }),
    ]);
    addTemplates(tagForms, files, QUIET_TAGS.has(tag));
    add(toTable(tagForms));
  }
  return toTable(forms);
}

/** The table as committed text. */
export function serialize(table) {
  return `${JSON.stringify(table, null, 2)}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const table = build();
  writeFileSync(path.join(defaultRoot, TABLE_PATH), serialize(table));
  const paths = Object.keys(table.forms);
  console.log(`wrote ${TABLE_PATH}: ${paths.length} paths, ${paths.reduce((n, p) => n + table.forms[p].length, 0)} forms`);
}
