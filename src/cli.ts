#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { runComments } from './comments/index.js';
import { runDoctor } from './doctor/index.js';
import { runSetup } from './setup/index.js';
import { resolveOwnPackage } from './setup/own-package.js';
import type { Io } from './setup/types.js';
import { runSkills } from './skills/index.js';
import { runUninstall } from './uninstall/index.js';
import { runValidate } from './validate/index.js';

function printUsage(io: Io): void {
  io.stdout.write(
    [
      'Usage: wolven-harness <command> [options]',
      '',
      'Commands:',
      '  setup      Install the harness files and connect your coding agents',
      '             [--git-host <gh|bit>]',
      '             [--runtimes <claude|codex|cursor|opencode|amp|copilot|gemini|kiro|antigravity>]',
      '             [--skills <ship,discovery|none>]  extra skill sets (core is always installed)',
      '             [--package-manager <npm|yarn|pnpm|none>]',
      '             [--offline] skip the best-effort TLC fetch and qmd update',
      '             [--verbose] list every file created or kept',
      '             [--debug]   trace each step on stderr (or WOLVEN_HARNESS_DEBUG=1)',
      '  doctor     Check an installed harness and report what is broken [--dir <path>]',
      '  validate   Check docs, ADR references, skills, rules and harness paths',
      '  comments   Check comment lines added since a base ref [--base <ref>]',
      '  skills     Copy chosen skills into the folders claude, codex, and cursor already read',
      '  uninstall  Scan, list, and remove harness installs while preserving docs',
      '             [--dir <path>]',
      '             [--yes]',
      '             [--verbose]',
      '             [--debug]',
      '',
      '  --version, -v  Print the package name and version',
      '',
      'Run "wolven-harness --help" to see this message.',
      '',
    ].join('\n'),
  );
}

export async function main(argv: string[], io: Io): Promise<number> {
  const [command, ...rest] = argv;

  if (!command || command === '--help' || command === '-h') {
    printUsage(io);
    return 0;
  }

  if (command === '--version' || command === '-v') {
    const { name, version } = await resolveOwnPackage();
    io.stdout.write(`${name} ${version}\n`);
    return 0;
  }

  switch (command) {
    case 'setup':
      return runSetup(rest, io);
    case 'doctor':
      return runDoctor(rest, io);
    case 'validate':
      return runValidate(rest, io);
    case 'comments':
      return runComments(rest, io);
    case 'skills':
      return runSkills(rest, io);
    case 'uninstall':
      return runUninstall(rest, io);
    default:
      io.stderr.write(`wolven-harness: unknown command "${command}"\n\n`);
      printUsage(io);
      return 1;
  }
}

/**
 * True when this module is the process entry point, robust to symlinks
 * (pnpm installs `bin` entries as symlinks into `.bin/`).
 */
function isMain(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    const entryUrl = pathToFileURL(realpathSync(entry)).href;
    return import.meta.url === entryUrl;
  } catch {
    return false;
  }
}

if (isMain()) {
  const io: Io = {
    cwd: process.cwd(),
    stdin: process.stdin,
    stdout: process.stdout,
    stderr: process.stderr,
    isTTY: Boolean(process.stdout.isTTY),
    env: process.env,
    execPath: process.argv[1],
  };

  main(process.argv.slice(2), io).then((code) => {
    process.exitCode = code;
  });
}
