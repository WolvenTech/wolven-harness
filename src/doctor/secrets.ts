import path from 'node:path';
import { quietGeneratedFiles, RUNTIME_REGISTRY } from '../setup/runtimes.js';
import { projectFiles, projectRoot, readSafe, safeFile, walk } from './files.js';
import type { DoctorContext } from './index.js';
import type { DoctorFinding } from './report.js';

/** Instruction files a runtime loads from the open folder. */
export const ENTRY_FILES = [
  'AGENTS.md',
  'CLAUDE.local.md',
  ...RUNTIME_REGISTRY.flatMap((row) => row.entryFile?.path ?? []),
];

const MCP_FILES = RUNTIME_REGISTRY.flatMap((row) => row.mcpConfig ?? []);

/** The router a full install writes beside `AGENTS.md`. */
const ROUTER = 'WOLVEN.md';

const HARNESS_FOLDERS = ['.agents/rules', '.agents/skills', '.agents/hooks'];

/** Well-known credential prefixes with realistic lengths. */
const KEY_PATTERNS: readonly (readonly [kind: string, pattern: RegExp])[] = [
  ['an AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['a GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,})/g],
  ['an Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{40,}/g],
  ['an OpenAI key', /\bsk-(?:(?:proj|svcacct)-[A-Za-z0-9_-]{40,}|[A-Za-z0-9]{40,})/g],
  ['a Slack token', /\bxox[abprs]-\d{8,}-[A-Za-z0-9-]{10,}/g],
  ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}(?![0-9A-Za-z_-])/g],
  ['a Stripe live key', /\b[rs]k_live_[A-Za-z0-9]{24,}/g],
  ['an npm token', /\bnpm_[A-Za-z0-9]{36}\b/g],
  ['a private key', /-----BEGIN [A-Z ]{0,20}PRIVATE KEY-----(?:\\[rn]|\s)+[A-Za-z0-9+/]{40,}/g],
];

/** The documentation form, such as an AWS sample ID; case matters. */
const SAMPLE_SUFFIX = /EXAMPLE(?:KEY)?$/;

const FILLER = /x{8,}|(.)\1{9,}/i;

/** The kinds of credential `text` appears to hold; never the matched text. */
export function keyKinds(text: string): string[] {
  return KEY_PATTERNS.filter(([, pattern]) =>
    [...text.matchAll(pattern)].some(([match]) => !SAMPLE_SUFFIX.test(match) && !FILLER.test(match)),
  ).map(([kind]) => kind);
}

/** True when the file name alone marks an env file that holds real values. */
function isEnvFile(file: string): boolean {
  const base = path.posix.basename(file).toLowerCase();
  if (base !== '.env' && !base.startsWith('.env.')) return false;
  return !/\.(example|sample|template|dist|defaults)$/.test(base);
}

/** A file and what was found in it, relative to the open folder; no kinds means it was too large to check. */
interface KeyHit {
  file: string;
  kinds: string[];
}

export interface SecretScan {
  envFiles: string[];
  mcp: KeyHit[];
  harness: KeyHit[];
}

/** Scans each distinct resolved file once, skipping ones already in `seen`. */
async function scanKeys(ctx: DoctorContext, files: string[], seen: Set<string>): Promise<KeyHit[]> {
  const hits: KeyHit[] = [];
  for (const file of files) {
    const found = await safeFile(file);
    if (found === undefined || seen.has(found.real)) continue;
    seen.add(found.real);
    const kinds = found.oversized ? [] : keyKinds((await readSafe(found.real)) ?? '');
    if (found.oversized || kinds.length > 0) {
      hits.push({ file: path.relative(ctx.root, file).split(path.sep).join('/'), kinds });
    }
  }
  return hits;
}

/** The rule files and other files the runtime wiring generates under `base`. */
async function runtimeRuleFiles(base: string): Promise<string[]> {
  const found = await Promise.all(
    RUNTIME_REGISTRY.map(async (row) => {
      // why: the generated paths depend on neither the rules nor the home, only the contents do.
      const generated = [...quietGeneratedFiles(row, [], '', '').keys()].map((file) => path.join(base, file));
      const wiring = row.rules;
      if (wiring.kind === 'file') return [...generated, path.join(base, wiring.path)];
      if (wiring.kind === 'link') return [...generated, ...(await walk(path.join(base, wiring.path)))];
      if (wiring.kind !== 'per-rule') return generated;
      const [prefix = '', suffix = ''] = path.posix.basename(wiring.pattern).split('{rule}');
      const copies = (await walk(path.join(base, path.posix.dirname(wiring.pattern)))).filter((file) => {
        const name = path.basename(file);
        return name.startsWith(prefix) && name.endsWith(suffix);
      });
      return [...generated, ...copies];
    }),
  );
  return found.flat();
}

async function scan(ctx: DoctorContext): Promise<SecretScan | undefined> {
  const listed = await projectFiles(ctx);
  if (listed === undefined) return undefined;
  const project = projectRoot(ctx);
  const prefix = path.relative(ctx.root, project).split(path.sep).join('/');
  const bases = [...new Set([ctx.root, project, ctx.harnessHome])];
  const seen = new Set<string>();

  const mcp = await scanKeys(
    ctx,
    bases.flatMap((base) => MCP_FILES.map((file) => path.join(base, file))),
    seen,
  );
  const folders = await Promise.all(HARNESS_FOLDERS.map((folder) => walk(path.join(ctx.harnessHome, folder))));
  const entries = [ctx.root, ctx.harnessHome].flatMap((base) => ENTRY_FILES.map((file) => path.join(base, file)));
  const routers = [ctx.root, ctx.harnessHome].map((base) => path.join(base, ROUTER));
  const generated = await Promise.all([...new Set([ctx.root, ctx.harnessHome])].map(runtimeRuleFiles));
  // invariant: sources come before runtime wiring, so a linked rule is reported once, under its source path.
  const harness = await scanKeys(ctx, [...entries, ...routers, ...folders.flat(), ...generated.flat()], seen);

  return { envFiles: listed.filter(isEnvFile).map((file) => path.posix.join(prefix, file)), mcp, harness };
}

const scans = new WeakMap<DoctorContext, Promise<SecretScan | undefined>>();

/** The secret scan, run once per context; `undefined` when git cannot list the project. */
export function secretScan(ctx: DoctorContext): Promise<SecretScan | undefined> {
  let result = scans.get(ctx);
  if (result === undefined) {
    result = scan(ctx).catch(() => undefined);
    scans.set(ctx, result);
  }
  return result;
}

/** A path on one line with key-shaped text removed, so a file name cannot forge output or leak a key. */
function printable(file: string): string {
  return KEY_PATTERNS.reduce((text, [, pattern]) => text.replace(pattern, '[redacted]'), file).replace(/\p{Cc}/gu, '?');
}

/** `doctor-secrets`: env files git does not ignore, and key-shaped text in MCP and harness files. */
export async function runSecretChecks(ctx: DoctorContext): Promise<DoctorFinding[]> {
  const result = await secretScan(ctx);
  if (result === undefined) return [];
  const warn = (message: string): DoctorFinding => ({ level: 'warn', code: 'doctor-secrets', message });

  return [
    ...result.envFiles.map((file) => warn(`${printable(file)} is an env file that git does not ignore`)),
    ...[...result.mcp, ...result.harness].map(({ file, kinds }) =>
      warn(
        kinds.length === 0
          ? `${printable(file)} is too large to check for keys`
          : `${printable(file)} holds what looks like ${kinds.join(' and ')}; remove it and rotate it`,
      ),
    ),
  ];
}
