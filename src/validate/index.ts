import type { Io } from '../setup/types.js';
import { SetupError } from '../setup/types.js';
import { checkAdrFolders } from './adr-folders.js';
import { checkClaims } from './claims.js';
import type { IgnoreConfig } from './config.js';
import { loadIgnoreConfig } from './config.js';
import { checkProfile } from './profile.js';
import { buildRepoContext, resolveGitRoot } from './repo.js';
import type { Finding } from './report.js';
import { summarizeFindings } from './report.js';
import { checkSpine } from './spine.js';
import { checkWorktree } from './worktree.js';

type ParsedArgs = { verbose: boolean } | { error: string };

/** Parses `--verbose`. Any other argument is an unknown-flag error. */
function parseArgs(argv: string[]): ParsedArgs {
  let verbose = false;
  for (const arg of argv) {
    if (arg === '--verbose') {
      verbose = true;
    } else {
      return { error: arg };
    }
  }
  return { verbose };
}

/**
 * Runs `validate`: resolves the git top-level (the claim gate requires
 * git), loads and guards the `ignore` config, builds the `RepoContext`, runs the
 * profile/spine/claims/adr-folder/worktree checks, and prints the report. Every path
 * printed is root-relative, so output is identical from any subdirectory.
 */
export async function runValidate(argv: string[], io: Io): Promise<number> {
  const parsed = parseArgs(argv);
  if ('error' in parsed) {
    io.stderr.write(`wolven-harness validate: unknown option "${parsed.error}"\n`);
    return 1;
  }
  const { verbose } = parsed;

  let root: string;
  try {
    root = await resolveGitRoot(io.cwd);
  } catch {
    io.stderr.write('wolven-harness validate: claim gate requires git\n');
    return 1;
  }

  let ignoreConfig: IgnoreConfig;
  try {
    ignoreConfig = await loadIgnoreConfig(root);
  } catch (err) {
    if (!(err instanceof SetupError)) throw err;
    io.stderr.write(`wolven-harness validate: ${err.message}\n`);
    return 1;
  }
  if (ignoreConfig.findings.length > 0) {
    const summary = summarizeFindings(ignoreConfig.findings, verbose);
    for (const line of summary.lines) io.stdout.write(`${line}\n`);
    io.stdout.write(`validate: ${summary.errorCount} error(s), ${summary.warnCount} warning(s)\n`);
    return 1;
  }

  const ctx = await buildRepoContext(root, {
    ignoreEntries: ignoreConfig.entries,
    homePrefix: ignoreConfig.homePrefix,
  });

  const profileFindings = await checkProfile(ctx);
  const spineFindings = await checkSpine(ctx);
  const claimsResult = await checkClaims(ctx, profileFindings);
  const adrFolderFindings = await checkAdrFolders(ctx);
  const worktreeFindings = await checkWorktree(ctx);

  const allFindings: Finding[] = [...profileFindings, ...spineFindings, ...claimsResult.findings, ...adrFolderFindings];
  const displayedFindings = ctx.homePrefix
    ? allFindings.map((finding) =>
        finding.rule === 'harness-misplaced'
          ? finding
          : {
              ...finding,
              ...(finding.file ? { file: `${ctx.homePrefix}/${finding.file}` } : {}),
              message: finding.message.replace(/(?<![\w./-])(docs\/|\.agents\/)/g, `${ctx.homePrefix}/$1`),
            },
      )
    : allFindings;
  const summary = summarizeFindings([...displayedFindings, ...worktreeFindings], verbose);

  for (const line of summary.lines) io.stdout.write(`${line}\n`);

  const { ok, legacyWarn, fail } = claimsResult.counts;
  io.stdout.write(`claims: ${ok} ok, ${legacyWarn} legacy-warn, ${fail} fail\n`);

  if (ctx.ignore.entries.length > 0) {
    const entries = ctx.ignore.entries.map((entry) => (ctx.homePrefix ? `${ctx.homePrefix}/${entry}` : entry));
    io.stdout.write(`ignored: ${entries.join(', ')} (${ctx.ignore.count} files)\n`);
  }

  if (summary.errorCount === 0) {
    io.stdout.write('validate: ok\n');
  } else {
    io.stdout.write(`validate: ${summary.errorCount} error(s), ${summary.warnCount} warning(s)\n`);
  }

  return summary.errorCount > 0 ? 1 : 0;
}
