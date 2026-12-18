import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Every sha-256 a shipped template has had, by installed path. */
export interface KnownForms {
  forms: Record<string, string[]>;
}

/** sha-256 hex of installed bytes. */
export function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** The top-level `models` block `qmd update` writes into the index. */
const QMD_MODELS_BLOCK = /^models:\n(?:[ \t]+.*\n)*/m;

/**
 * The QMD index without its `models` block, or `undefined` when it has none.
 * why: `qmd update` writes its model choices into the file, so that block alone is not a hand edit.
 */
export function withoutQmdModels(installed: Buffer): Buffer | undefined {
  const text = installed.toString('utf8');
  return QMD_MODELS_BLOCK.test(text) ? Buffer.from(text.replace(QMD_MODELS_BLOCK, ''), 'utf8') : undefined;
}

/** Resolves the package data file from either `src` or `dist`. */
export function knownFormsPath(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'known-forms.json');
}

/** The shipped historical forms; an unreadable or malformed file holds none. */
export async function readKnownForms(file: string = knownFormsPath()): Promise<KnownForms> {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8')) as Partial<KnownForms> | null;
    return { forms: parsed?.forms ?? {} };
  } catch {
    return { forms: {} };
  }
}
