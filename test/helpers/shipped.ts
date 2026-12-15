import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderQmdIndex, renderWolven } from '../../src/setup/render-wolven.js';
import { SKILL_SETS, skillFolders } from '../../src/setup/skill-sets.js';
import type { Context } from '../../src/setup/types.js';

const templates = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'templates');

/** Reads a shipped template, since uninstall removes only files whose content it recognises. */
export function shipped(rel: string): string {
  return readFileSync(path.join(templates, rel), 'utf8');
}

/** The `.qmd/index.yml` that `setup` writes with every skill set. */
export const SHIPPED_QMD_INDEX = renderQmdIndex(shipped('.qmd/index.yml'));

const router = (quiet: boolean) =>
  renderWolven({ templatesDir: templates } as Context, skillFolders(SKILL_SETS), SKILL_SETS, quiet);

/** The router `setup` writes to a quiet harness home, with every skill set. */
export const QUIET_ROUTER = await router(true);

/** The `WOLVEN.md` a full `setup` writes, with every skill set. */
export const SHIPPED_WOLVEN = await router(false);
