# Harness 0.6 Tasks

**Approved**: 2026-12-29 - user: "Sim — aprovo explicitamente spec.md + tasks.md (#139) e plan.md (#140, com essas 2 decisões aplicadas) para as 3 sessões já iniciarem a implementação agora"

**Slice gate**: `pnpm exec tsx --test "test/**/*.test.ts"`
**Run all**: `pnpm exec tsx --test "test/**/*.test.ts"`
**Build**: `pnpm build; pnpm lint; pnpm test; pnpm validate`

## Slices

- [x] **S1** Promote 0.6 ADRs, consolidate `wolven-*` skills, catalogue `wolven-loop`, and add Cynefin router rule - H06-01, H06-02, H06-03, H06-04, H06-05, H06-06
  Where: `docs/adrs/**`, `.agents/skills/**`, `templates/.agents/skills/**`, `.agents/rules/**`, `templates/.agents/rules/**`
- [x] **S2** Update `src/` skill-set registry and frozen 0.4/0.5 legacy skill manifest - H06-07, H06-08
  Where: `src/setup/skill-sets.ts`, `src/uninstall/discover.ts`, `src/setup/{options,summary,types,config}.ts`, `src/doctor/**`, `test/**`
- [x] **S3** Fix `Property.key` false positive in `secret-paths.mjs`, add `SessionStart` reminder hook, and add Antigravity protojson `PreToolUse` adapter - H06-15, H06-16
  Where: `templates/.agents/hooks/**`, `.agents/hooks/**`, `test/secret-paths*.test.ts`, `test/hooks*.test.ts`
- [x] **S4** Implement dynamic TLC GitHub tarball fetcher (`fetch` + `tar`, `LICENSE`, `python3` check, offline fallback) - H06-13
  Where: `src/setup/tlc.ts`, `test/tlc*.test.ts`
- [x] **S5** Wire 3-layer enforcement across the 4 primary runtimes (`rulesMode` fix, Layer 1–3, Codex `/hooks` hint) - H06-12, H06-15
  Where: `src/setup/runtimes.ts`, `src/doctor/runtime-checks.ts`, `test/runtimes*.test.ts`
- [x] **S6** Implement 2-phase single-ok `setup` (`--offline`, marked `AGENTS.md`, uniform `.wolven-harness/`, `qmd` `PATH` check / `qmd update` + fallback) - H06-09, H06-10, H06-11, H06-14
  Where: `src/setup/{index,options,apply,summary,render-wolven}.ts`, `src/doctor/env-checks.ts`, `test/setup*.test.ts`
- [x] **S7** Implement in-place ADR detection, strict-on-harness / warn-on-client `validate`, #137 deprecated QMD exclusion, `wolven-adr` neighbor format, and ADR-free 1-line hint - H06-17, H06-18, H06-19, H06-20
  Where: `src/validate/**`, `src/setup/summary.ts`, `templates/.qmd/**`, `.agents/skills/wolven-adr/SKILL.md`, `templates/.agents/skills/wolven-adr/SKILL.md`, `test/validate*.test.ts`
- [x] **S8** Sync `site/`, `AGENTS.md`, and `CONTRIBUTING.md`, run full automated gates, and record 4-runtime clean-session acceptance - H06-21, H06-22, H06-23
  Where: `site/**`, `AGENTS.md`, `CONTRIBUTING.md`

## Checks

**C1** - Promoted 0.6 ADRs pass `pnpm validate` with exit 0 (H06-01)
Proof: `pnpm validate`

**C2** - Full automated gates pass (`pnpm build`, `pnpm test`, `pnpm lint`, `pnpm comments`, `pnpm validate`) (H06-21)
Proof: `pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate`

**C3** - Clean-session acceptance passes across Claude Code, Cursor, Codex, and Antigravity (4 Cynefin prompts, fail-closed `PreToolUse` deny, Claude `/compact` retention) (H06-22)
Proof: manual clean-session verification log per runtime in `verification.md`

**C4** - Documentation site builds cleanly after `site/`, `AGENTS.md`, and `CONTRIBUTING.md` sync (H06-23)
Proof: `pnpm docs:build`

## Handoff

**Settled mid-build:** Spec answers Q9 and Q10. The Markdown escape in Q9 preserves the quoted text on display and keeps the historical ADR name out of architecture claim scanning. user: "Sim, autorizado. Pode adaptar os testes de contratos substituidos ao longo de S1 a S8 para o contrato 0.6.0 com cobertura equivalente ou maior e sem pular casos, e antecipar em S1 o minimo necessario do registro e arquivos dependentes para manter o gate completo verde, deixando o manifesto legado e demais mudancas para S2."
**Dispatched:** none
**Walked:** none
