import path from 'node:path';
import { RUNTIME_REGISTRY } from '../setup/runtimes.js';
import { projectFiles, projectRoot, readSafe, safeRealPath, walk } from './files.js';
import type { DoctorContext } from './index.js';
import type { DoctorFinding } from './report.js';

/** Instruction files a runtime loads from the open folder. */
export const ENTRY_FILES = [
  'AGENTS.md',
  'CLAUDE.local.md',
  ...RUNTIME_REGISTRY.flatMap((row) => row.entryFile?.path ?? []),
];

const MCP_FILES = RUNTIME_REGISTRY.flatMap((row) => row.mcpConfig ?? []);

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

const PLACEHOLDER = /example|x{8,}|(.)\1{9,}/i;

/** The kinds of credential `text` appears to hold; never the matched text. */
export function keyKinds(text: string): string[] {
  return KEY_PATTERNS.filter(([, pattern]) =>
    [...text.matchAll(pattern)].some(([match]) => !PLACEHOLDER.test(match)),
  ).map(([kind]) => kind);
}

/** True when the file name alone marks an env file that holds real values. */
function isEnvFile(file: string): boolean {
  const base = path.posix.basename(file).toLowerCase();
  if (base !== '.env' && !base.startsWith('.env.')) return false;
  return !/\.(example|sample|template|dist|defaults)$/.test(base);
}

/** A file and what was found in it, relative to the open folder. */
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
    const real = await safeRealPath(file);
    if (real === undefined || seen.has(real)) continue;
    seen.add(real);
    const kinds = keyKinds((await readSafe(real)) ?? '');
    if (kinds.length > 0) hits.push({ file: path.relative(ctx.root, file).split(path.sep).join('/'), kinds });
  }
  return hits;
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
  const harness = await scanKeys(ctx, [...entries, ...folders.flat()], seen);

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

/** A path on one line, so a hostile file name cannot forge output lines. */
function printable(file: string): string {
  return file.replace(/\p{Cc}/gu, '?');
}

/** `doctor-secrets`: env files git does not ignore, and key-shaped text in MCP and harness files. */
export async function runSecretChecks(ctx: DoctorContext): Promise<DoctorFinding[]> {
  const result = await secretScan(ctx);
  if (result === undefined) return [];
  const warn = (message: string): DoctorFinding => ({ level: 'warn', code: 'doctor-secrets', message });

  return [
    ...result.envFiles.map((file) => warn(`${printable(file)} is an env file that git does not ignore`)),
    ...[...result.mcp, ...result.harness].map(({ file, kinds }) =>
      warn(`${printable(file)} holds what looks like ${kinds.join(' and ')}; remove it and rotate it`),
    ),
  ];
}
