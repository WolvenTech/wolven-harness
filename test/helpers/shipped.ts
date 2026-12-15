import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderQmdIndex } from '../../src/setup/render-wolven.js';

const templates = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'templates');

/** Reads a shipped template, since uninstall removes only files whose content it recognises. */
export function shipped(rel: string): string {
  return readFileSync(path.join(templates, rel), 'utf8');
}

/** The `.qmd/index.yml` that `setup` writes with every skill set. */
export const SHIPPED_QMD_INDEX = renderQmdIndex(shipped('.qmd/index.yml'));

/** The shape of the router `setup` writes to a quiet harness home. */
export const QUIET_ROUTER = '<!-- wolven-harness:start -->\n# Harness\n<!-- wolven-harness:end -->\n';
