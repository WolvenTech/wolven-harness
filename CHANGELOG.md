# Changelog

## [0.4.1](https://github.com/WolvenTech/wolven-harness/compare/v0.4.0...v0.4.1) (2026-12-15)


### Features

* **setup:** add undo line to quiet setup summary and harness-init closing ([#124](https://github.com/WolvenTech/wolven-harness/issues/124)) ([5c51bc0](https://github.com/WolvenTech/wolven-harness/commit/5c51bc059ff5589e5a83ededd55804a3ffce71e5))
* **skills:** add ask-only orchestrate mode ([#120](https://github.com/WolvenTech/wolven-harness/issues/120)) ([643bf70](https://github.com/WolvenTech/wolven-harness/commit/643bf70bf7eca787f8d3178a8de1c22370515d0b))
* **skills:** add the explicit code loop ([#121](https://github.com/WolvenTech/wolven-harness/issues/121)) ([d50b129](https://github.com/WolvenTech/wolven-harness/commit/d50b129d362ef440af9cdf5e54a1206a95168eb1))
* **skills:** offer a UI prototype at the end of create-prd ([#119](https://github.com/WolvenTech/wolven-harness/issues/119)) ([2706c06](https://github.com/WolvenTech/wolven-harness/commit/2706c06714c1d16b14af6e45060b1e6cb9a6a04e))


### Bug Fixes

* **hooks:** close secret-path guard bypass gaps (issue 103) ([#104](https://github.com/WolvenTech/wolven-harness/issues/104)) ([7a642cd](https://github.com/WolvenTech/wolven-harness/commit/7a642cdd78741876b129ecf2537b59b69eeedf7f))
* **qmd:** rewrite qmd skill description and qmd-first rule guidance ([#123](https://github.com/WolvenTech/wolven-harness/issues/123)) ([06fb8b3](https://github.com/WolvenTech/wolven-harness/commit/06fb8b3b26d7d05a850a53e631e1d20af83c5a39))
* **release:** remove stale 0.4.0 release-as pin ([#112](https://github.com/WolvenTech/wolven-harness/issues/112)) ([be200ca](https://github.com/WolvenTech/wolven-harness/commit/be200ca709d0355a0de92f31a88f27a83026e7ec))
* **uninstall:** keep project files in a shared harness folder ([#126](https://github.com/WolvenTech/wolven-harness/issues/126)) ([20cd1c6](https://github.com/WolvenTech/wolven-harness/commit/20cd1c6bf6ae2270cda960195d06fb6d662444fb))

## [0.4.0](https://github.com/WolvenTech/wolven-harness/compare/v0.3.2...v0.4.0) (2026-11-09)


### ⚠ BREAKING CHANGES

* **setup:** setup at a repository root without configuration now creates a quiet install under .wolven-harness/ instead of a full install at the root.

### Features

* **agents:** qmd status empty-index bootstrap for fresh worktrees ([#74](https://github.com/WolvenTech/wolven-harness/issues/74)) ([292014e](https://github.com/WolvenTech/wolven-harness/commit/292014e512c42051069a98dac208c5a5844ac16e))
* **doctor:** check a wired install and repair it with consent ([#76](https://github.com/WolvenTech/wolven-harness/issues/76)) ([05efd1e](https://github.com/WolvenTech/wolven-harness/commit/05efd1e72c18f8db8818e40481390d6c2436c02e))
* **hooks:** secret-path guard rule, hook, and setup wiring for issue 80 ([#88](https://github.com/WolvenTech/wolven-harness/issues/88)) ([7c2773d](https://github.com/WolvenTech/wolven-harness/commit/7c2773d9ee469801b0c17902054024db56cfbfb6))
* **install:** wire the harness into nine runtimes and run setup anywhere ([#75](https://github.com/WolvenTech/wolven-harness/issues/75)) ([bdb63b8](https://github.com/WolvenTech/wolven-harness/commit/bdb63b8537b22ffdc1dbfa0c928b3158a2143ce3))
* **journey-map:** reload persistence and empty-copy feedback ([#93](https://github.com/WolvenTech/wolven-harness/issues/93)) ([2cb5230](https://github.com/WolvenTech/wolven-harness/commit/2cb5230b149eb4c99f3e03f1c723c20b8a7b0cf2))
* **knowledge:** add an ask-only AI-pattern consultation pilot ([#78](https://github.com/WolvenTech/wolven-harness/issues/78)) ([7432586](https://github.com/WolvenTech/wolven-harness/commit/7432586cc80286a85e2a0215339f5cffc65159e5))
* **setup:** install the harness quietly in .wolven-harness by default ([#98](https://github.com/WolvenTech/wolven-harness/issues/98)) ([e4555d3](https://github.com/WolvenTech/wolven-harness/commit/e4555d39be22d57a48012ec3bde5babaf5669a42))
* **skills:** make approval and execution progress visible ([#101](https://github.com/WolvenTech/wolven-harness/issues/101)) ([0f74c6e](https://github.com/WolvenTech/wolven-harness/commit/0f74c6e75a199686a255bdebc4c1b1e1ac439506))
* **uninstall:** add harness uninstall command and agentic removal skill ([#96](https://github.com/WolvenTech/wolven-harness/issues/96)) ([7275eef](https://github.com/WolvenTech/wolven-harness/commit/7275eef00fafd54aa8095db195867d098e1269a5))
* **wayfinder:** make lanes the default canvas ([#82](https://github.com/WolvenTech/wolven-harness/issues/82)) ([3265bb5](https://github.com/WolvenTech/wolven-harness/commit/3265bb5ccedc0012e47d85e94e6e740f1d4b5ce6))


### Bug Fixes

* **cloud:** fall back to PATH qmd for MCP on macOS ([#91](https://github.com/WolvenTech/wolven-harness/issues/91)) ([a16b1fb](https://github.com/WolvenTech/wolven-harness/commit/a16b1fbcb779d259da6a7dee01f51bca6180fb57))
* **cloud:** wire QMD MCP, Cursor rules, and robust install ([#90](https://github.com/WolvenTech/wolven-harness/issues/90)) ([fdb1cec](https://github.com/WolvenTech/wolven-harness/commit/fdb1cec248fcf6de14a77ef4e16ee9e95836218e))
* **doctor:** stop a false QMD warning and align the docs with 0.4.0 ([#100](https://github.com/WolvenTech/wolven-harness/issues/100)) ([e6fb077](https://github.com/WolvenTech/wolven-harness/commit/e6fb0776ff1b3a8c3d5bdf7950c893fd0a83be3a))
* **release:** cut 0.4.0 once and keep the release pull request current ([#85](https://github.com/WolvenTech/wolven-harness/issues/85)) ([76cbe9d](https://github.com/WolvenTech/wolven-harness/commit/76cbe9dd5b24aa5c462036060ca02a7ebf67b917))

## [0.3.2](https://github.com/WolvenTech/wolven-harness/compare/v0.3.1...v0.3.2) (2026-10-15)


### Features

* **harness-init:** add the basics path and a trimmable full tour ([#56](https://github.com/WolvenTech/wolven-harness/issues/56)) ([e57621b](https://github.com/WolvenTech/wolven-harness/commit/e57621be0a6b2605a422c3177790ee46ef6dcb0a))
* **harness-init:** ask plain-language questions instead of leading with check IDs ([#49](https://github.com/WolvenTech/wolven-harness/issues/49)) ([a4c7da1](https://github.com/WolvenTech/wolven-harness/commit/a4c7da185aef65318f665c678c50eb9e7843f94c))
* **skills:** add the journey-map discovery skill ([#58](https://github.com/WolvenTech/wolven-harness/issues/58)) ([7e09560](https://github.com/WolvenTech/wolven-harness/commit/7e09560f43af22996e78b67e9cc1cba9bd3b73f0))
* **skills:** add the wayfinder discovery skill ([#57](https://github.com/WolvenTech/wolven-harness/issues/57)) ([13d2348](https://github.com/WolvenTech/wolven-harness/commit/13d2348099907cdb46baa25fbf3f37f80559f8af))


### Bug Fixes

* **ci:** avoid false failures on PR metadata edits ([#61](https://github.com/WolvenTech/wolven-harness/issues/61)) ([a358ee9](https://github.com/WolvenTech/wolven-harness/commit/a358ee9e52dfc9893d096d3f8b27482735bc6191))
* **qmd:** refuse either number when the index and the file disagree ([#64](https://github.com/WolvenTech/wolven-harness/issues/64)) ([15ed63f](https://github.com/WolvenTech/wolven-harness/commit/15ed63f6a42d9cb6e48e631ba1a8540c47c3d40d))
* **skills:** align pragmatic-guard consultation with commits and PRs ([#62](https://github.com/WolvenTech/wolven-harness/issues/62)) ([224b614](https://github.com/WolvenTech/wolven-harness/commit/224b614655daa59806d2b6728e5b54e9aa71ccdf))
* **skills:** let an installed companion authorize host actions ([#51](https://github.com/WolvenTech/wolven-harness/issues/51)) ([1eee4e0](https://github.com/WolvenTech/wolven-harness/commit/1eee4e0284f1402c2928b5b624af45d8368387fb))
* **skills:** prefer project skill copies ([#60](https://github.com/WolvenTech/wolven-harness/issues/60)) ([be4b740](https://github.com/WolvenTech/wolven-harness/commit/be4b74092ebd927b83cd5b2010ba15a789b127ac))

## [0.3.1](https://github.com/WolvenTech/wolven-harness/compare/v0.3.0...v0.3.1) (2026-10-06)


### Features

* **cli:** add a skills command for standalone skills installation ([#33](https://github.com/WolvenTech/wolven-harness/issues/33)) ([b6c2d5e](https://github.com/WolvenTech/wolven-harness/commit/b6c2d5e500b73aa51b622fc15ac49d5ab86905d9))
* **harness-init:** add a lean path for thin repos ([#32](https://github.com/WolvenTech/wolven-harness/issues/32)) ([6ddfb1a](https://github.com/WolvenTech/wolven-harness/commit/6ddfb1a871a1e3c87b5d1f27d17d9dc200782705))
* **harness:** install this repo's harness and keep pre-1.0 feats on patch ([#24](https://github.com/WolvenTech/wolven-harness/issues/24)) ([9a0eb6b](https://github.com/WolvenTech/wolven-harness/commit/9a0eb6b0fd600c7df92f5759643b8f779fcefaec))
* **harness:** standardize review-fix rounds as iteration spec and plan files ([#43](https://github.com/WolvenTech/wolven-harness/issues/43)) ([2443634](https://github.com/WolvenTech/wolven-harness/commit/2443634d7037d1c8923ea928bb60429759ba84c1))
* **skills:** add the-fool and the-jury discovery skills ([#26](https://github.com/WolvenTech/wolven-harness/issues/26)) ([7de21dc](https://github.com/WolvenTech/wolven-harness/commit/7de21dcfd20cb8514698ef154b04894768a80106))
* **validate:** catch superseded ADRs kept stable in migration ([#20](https://github.com/WolvenTech/wolven-harness/issues/20)) ([9c993fd](https://github.com/WolvenTech/wolven-harness/commit/9c993fd234caf181642c347e2d9ffe1ba9c9824c))


### Bug Fixes

* **cloud:** bootstrap QMD for Cloud Agents ([#29](https://github.com/WolvenTech/wolven-harness/issues/29)) ([314124a](https://github.com/WolvenTech/wolven-harness/commit/314124a45594f3956bcafbbb2997e141f9a102bf))
* **docs:** restate architecture claims in WRITING-PROFILE ([#38](https://github.com/WolvenTech/wolven-harness/issues/38)) ([f4fbc7d](https://github.com/WolvenTech/wolven-harness/commit/f4fbc7d2911eb53fc77d5798006647e72dbae9e7))
* **hooks:** refuse commits and pushes to the default branch ([#41](https://github.com/WolvenTech/wolven-harness/issues/41)) ([16f81fb](https://github.com/WolvenTech/wolven-harness/commit/16f81fb894944c25d70e3c23710b4d8292dd3061))
* **validate:** include untracked files in harness checks ([#42](https://github.com/WolvenTech/wolven-harness/issues/42)) ([98d4090](https://github.com/WolvenTech/wolven-harness/commit/98d4090176e4cf73b6ee5e37d8ef83236f2986fe))

## [0.3.0](https://github.com/WolvenTech/wolven-harness/compare/v0.2.0...v0.3.0) (2026-09-29)


### ⚠ BREAKING CHANGES

* **cli:** rename the scaffold command to setup ([#15](https://github.com/WolvenTech/wolven-harness/issues/15))

### Features

* **cli:** freeze the public contract, add --version and harness:score ([#18](https://github.com/WolvenTech/wolven-harness/issues/18)) ([fc98bba](https://github.com/WolvenTech/wolven-harness/commit/fc98bba2fbff79e3dd5cb07df071af1dcd6f4fa8))
* **cli:** rename the scaffold command to setup ([#15](https://github.com/WolvenTech/wolven-harness/issues/15)) ([60df456](https://github.com/WolvenTech/wolven-harness/commit/60df4569a0846c09f654f71448b9337892218ee9))


### Bug Fixes

* **init:** guided setup, skill sets and harness-init fixes from the first brownfield run ([#16](https://github.com/WolvenTech/wolven-harness/issues/16)) ([cd7a19c](https://github.com/WolvenTech/wolven-harness/commit/cd7a19c512b2939895c8c46189a783f5a2ee165f))

## [0.2.0](https://github.com/WolvenTech/wolven-harness/compare/v0.1.1...v0.2.0) (2026-09-28)


### Features

* **release:** publish publicly to npmjs as @wolven-tech/harness ([#11](https://github.com/WolvenTech/wolven-harness/issues/11)) ([6b2a362](https://github.com/WolvenTech/wolven-harness/commit/6b2a362299fda4efa904b6ee145549e33919b637))


### Bug Fixes

* **init:** reject incomplete and unknown input ([#12](https://github.com/WolvenTech/wolven-harness/issues/12)) ([c262c70](https://github.com/WolvenTech/wolven-harness/commit/c262c70a0d532f0915e886d7bf7fe59cf9a143d0))

## [0.1.1](https://github.com/WolvenTech/wolven-harness/compare/v0.1.0...v0.1.1) (2026-09-28)


### Bug Fixes

* **release:** stop pinning the release manifest version in tests ([#7](https://github.com/WolvenTech/wolven-harness/issues/7)) ([cf6c2ed](https://github.com/WolvenTech/wolven-harness/commit/cf6c2ede59108e1613c322a04c74c99ff19f101a))

## 0.1.0 (2026-09-28)


### Features

* **harness-init:** add the init wizard skill and an open-stub warning ([#3](https://github.com/WolvenTech/wolven-harness/issues/3)) ([4af0e7c](https://github.com/WolvenTech/wolven-harness/commit/4af0e7cd6e7716ab7e7b2e19466c4bd1904dfed6))
* publish to GitHub Packages through release-please, with install and validate fixes ([#4](https://github.com/WolvenTech/wolven-harness/issues/4)) ([3f424b3](https://github.com/WolvenTech/wolven-harness/commit/3f424b33c7e2c51119e1c77cfa65ad9b100bde77))
* ship the comments command, a doc-folder layout, and the code-lane skills with research, handoff, and prototype ([#2](https://github.com/WolvenTech/wolven-harness/issues/2)) ([d495802](https://github.com/WolvenTech/wolven-harness/commit/d4958026956502b0669dc4bde4a9010a414df06a))


### Bug Fixes

* **release:** start the first release at 0.1.0 ([#6](https://github.com/WolvenTech/wolven-harness/issues/6)) ([42325f8](https://github.com/WolvenTech/wolven-harness/commit/42325f8b3939445e677258ae8563f8438e337db1))
