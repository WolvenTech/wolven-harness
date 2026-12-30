import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Frozen 0.4/0.5 skill names, kept so uninstall still recognises retired skills
 * (`harness-init`, `wayfinder`, `orchestrate`, `code-loop`) after their templates are removed.
 */
export const KNOWN_HARNESS_SKILLS = new Set([
  'adr',
  'code-ci',
  'code-commit',
  'code-execute',
  'code-loop',
  'code-plan',
  'code-pr',
  'code-review',
  'code-spec',
  'create-prd',
  'grilling',
  'handoff',
  'harness-doctor',
  'harness-init',
  'harness-remove',
  'journey-map',
  'orchestrate',
  'pragmatic-guard',
  'prototype',
  'qmd',
  'research',
  'the-fool',
  'the-jury',
  'wayfinder',
]);

/** Resolves the shipped templates skill directory. */
export function resolveTemplatesSkillsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, '..', '..', 'templates', '.agents', 'skills');
}

/** True when a skill directory name matches a known shipped or retired harness skill. */
export function isKnownHarnessSkill(name: string): boolean {
  if (KNOWN_HARNESS_SKILLS.has(name)) return true;
  try {
    return existsSync(path.join(resolveTemplatesSkillsDir(), name));
  } catch {
    return false;
  }
}
