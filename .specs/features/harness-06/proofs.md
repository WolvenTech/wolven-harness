# harness-06 proofs

**HEAD**: cba7fd3
**Tree**: dirty - known-forms.json, src/setup/runtimes.ts, templates/.agents/hooks/README.md, test/harness-06-contracts.test.ts, test/seed-extract.test.ts
**Shell**: /opt/homebrew/bin/bash -o pipefail
**Result**: 29 pass, 2 fail

| Check | Proof | Result |
| --- | --- | --- |
| C1 | `pnpm validate` | pass |
| C2 | `pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate` | pass |
| C3 | `manual clean-session verification log per runtime in verification.md` | **fail** |
| C4 | `pnpm docs:build` | pass |
| H06-01 | `run all` | pass |
| H06-02 | `run all` | pass |
| H06-03 | `run all` | pass |
| H06-04 | `run all` | pass |
| H06-05 | `run all` | pass |
| H06-06 | `run all` | pass |
| H06-07 | `run all` | pass |
| H06-08 | `run all` | pass |
| H06-09 | `run all` | pass |
| H06-10 | `run all` | pass |
| H06-11 | `run all` | pass |
| H06-12 | `run all` | pass |
| H06-13 | `run all` | pass |
| H06-14 | `run all` | pass |
| H06-15 | `run all` | pass |
| H06-16 | `run all` | pass |
| H06-17 | `run all` | pass |
| H06-18 | `run all` | pass |
| H06-19 | `run all` | pass |
| H06-20 | `run all` | pass |
| H06-21 | `check C2` | pass |
| H06-22 | `check C3` | **C3 not green** |
| H06-23 | `check C4` | pass |
| Build | `pnpm build` | pass |
| Build | `pnpm lint` | pass |
| Build | `pnpm test` | pass |
| Build | `pnpm validate` | pass |

## Output

`Run all` - exit 0

```
✔ proof-wayfinder-comments-clean: journey-map's shipped scripts pass a consumer comment check (301.2085ms)
✔ proof-quiet-install-parity-hook: a complete folder prints nothing and exits 0 (62.616792ms)
✔ proof-quiet-install-parity-hook: a missing CLAUDE.local.md warns with a next step and exits 0 (70.327208ms)
✔ proof-quiet-install-parity-hook: a missing .claude/rules/ warns and exits 0 (67.33625ms)
✔ proof-quiet-install-parity-hook: both missing produce one message naming both, and cwd is the fallback (79.549042ms)
✔ wayfinder-writing-profile: both profiles document the maps folder and type: map (98.753334ms)
✔ wayfinder-writing-profile: the two profiles stay identical (2.504167ms)
ℹ tests 995
ℹ suites 0
ℹ pass 995
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 23018.5965
```

`pnpm validate` - exit 0

```
claims: 50 ok, 0 legacy-warn, 0 fail
ignored: templates/**, test/** (265 files)
validate: ok
$ node dist/cli.js validate
```

`pnpm build && pnpm test && pnpm lint && pnpm comments && pnpm validate` - exit 0

```
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 28897.887125
comments: ok (0 findings)
claims: 50 ok, 0 legacy-warn, 0 fail
ignored: templates/**, test/** (265 files)
validate: ok
$ tsc -p tsconfig.json
$ tsx --test "test/**/*.test.ts"
$ biome check
Checked 169 files in 87ms. No fixes applied.
$ node dist/cli.js comments
$ node dist/cli.js validate
```

`manual clean-session verification log per runtime in verification.md` - exit 2

```
/opt/homebrew/bin/bash: -c: line 1: unexpected EOF while looking for matching ``'
```

`pnpm docs:build` - exit 0

```
vitepress v1.6.4

build complete in 1.16s.
$ vitepress build site
- building client + server bundles...
✓ building client + server bundles...
- rendering pages...
✓ rendering pages...
```
