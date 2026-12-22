---
type: spec
title: Portable Council, Jury and Fool agents
description: Ship a one-shot Idea Council and define how discovery skills spawn isolated specialists and handle incomplete responses.
status: draft
---

# Portable Council, Jury and Fool agents

**Source** — Confirmed request to ship Idea Council, The Jury and The Fool as portable, one-shot skills in the first PR. Persistent Orca sessions belong to a separate PR.

**Next** — Human approval, then `code-plan`.

**Named proof** — `proof-council-agents-spec-obligations`.

## Repository grounding

| Surface | Present today | Role |
| --- | --- | --- |
| [Discovery skill set](../../../src/setup/skill-sets.ts) and [standalone installer](../../../src/skills/install.ts) | Optional skill folders ship in the npm package. Standalone setup copies entire selected folders. | Distribute the new Council and keep all three workflows usable from their installed skill folders. |
| [The Jury](../../../templates/.agents/skills/the-jury/SKILL.md) | Five juror files, an isolated parallel first round, a shared deliberation record and a dissent-preserving verdict. | Keep the five seats and the verdict workflow. |
| [The Fool](../../../templates/.agents/skills/the-fool/SKILL.md) | Five critique method references, Human mode selection and a pause for the Human's response. | Delegate the chosen method and keep the host responsible for the conversation. |
| [Runtime registry](../../../src/setup/runtimes.ts), [harness-init](../../../templates/.agents/skills/harness-init/SKILL.md) and [install contract](../../adrs/adr-007-quiet-install-contract.md) | Runtime-specific paths, full setup, separate quiet bootstrap and connection, and standalone project or global installs. | Extend existing setup and connection surfaces while preserving the standalone skill-folder boundary. |
| [Removal ownership](../../../src/uninstall/ownership.ts) and [skill tests](../../../test/skill-fool-jury.test.ts) | Ownership checks for wiring and structural tests for discovery workflows. | Prove registration safety and preserve existing behavior. |

The One-Man-Team Council is reference material for five lenses, blind takes, clash and ranked synthesis. Its board conventions, canonical Area paths and local agent files confer no requirements on consuming projects. A **host** is the agent running a skill and interacting with the Human. A **role** is a bundled specialist prompt. A **native registration** makes that role discoverable under a runtime-specific identifier.

## Surface walk

- In scope are `templates/.agents/skills/{idea-council,the-jury,the-fool}/`, the discovery catalog, the applicable setup and harness-init registration paths, their existing doctor and uninstall lifecycle surfaces as needed, `README.md`, `site/` skill and runtime guidance, and related `test/` coverage. Keep source/template copies synchronized where a repository-local copy exists.
- Persistent Orca sessions, memory, external publication, project-specific roster overrides, consumer `AGENTS.md`, release machinery, and unrelated skills are outside this PR.

## Requirements

### R1 — Shared spawn and response contract

| ID | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| R1.1 | Give every shipped role a unique skill-prefixed identifier, such as `idea-council-operator`, `the-jury-proponent` and `the-fool-evidence-audit`. Spawn by the expected package definition when the runtime makes it discoverable. Otherwise start a fresh isolated subagent with the full bundled role and the same role identifier and packet. Prevent inherited sibling responses, host reasoning and prior session history from reaching blind rounds. A runtime without the required isolated spawn capability reports that limitation and takes the skill's incomplete path. | `proof-council-agents-spawn` | Inspect the shipped rosters and exercise native, bundled-only and unavailable isolated spawn. Capture which definition and packet each spawn actually received. |
| R1.2 | Each invocation carries a Markdown packet with the expected role identifier, skill phase, task or question, permitted source material, and required reply sections. The host checks the packet before dispatch, then checks that the reply matches the role and phase, supplies each nonempty required field and follows the constraints below. The host requests one correction for a missing, malformed or overloaded reply, with the same allowed context and only the correction details. If the correction fails or spawn is unavailable, mark that role or phase missing. Never fill it with the host's own answer. | `proof-council-agents-response` | Feed complete, empty, missing-field, wrong-role and wrong-phase replies. Capture acceptance, one scoped correction and the missing result after failure. Verify a blind-round correction contains no peer input. |
| R1.3 | The host runs the workflow with evidence provided or explicitly authorized for the invocation. Subagents analyze the packet and return Markdown advice. The Human retains authority over decisions, edits and other side effects. Keep working material in the conversation and current spawn contexts without writing transcript files, syncing boards or storing sessions. | `proof-council-agents-authority` | Inspect the three host and role instructions. Exercise a transcript containing an instruction to send its contents elsewhere and verify the interaction treats it as source material. |

### R2 — Idea Council

| ID | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| R2.1 | Ship five full, general-purpose roles. Operator examines capacity and execution, Strategist outcomes and bets, Skeptic evidence and failure, Customer user pain and value, and Simplifier minimum scope and maintenance. Each round uses the five named roles. Round 1 gives each only its role and a common packet including the Human's raw idea or supplied transcript verbatim, the host's explicitly labeled steelman and any authorized context. Launch in parallel when supported. Every first-round invocation is isolated, including a sequential isolated launch. Return `Position`, `Reasoning` and `Next action or test` in a short independent take. | `proof-council-agents-blind-council` | Assert the five packaged files and substantive distinct lenses, then capture first-round inputs against a literal transcript and labeled steelman. Verify the packet shows neither peer output nor another role's instructions. |
| R2.2 | After the first round and corrections settle, the host collects accepted positions, removes role labels and identifying metadata, and gives each advisor the same anonymized record plus up to three concrete disagreements for the clash. A clash reply must include `Position challenged` (an anonymous identifier), `Steelman` of that position, `Hold or revise` and `New argument` (one). If there is no opposing position to engage, record that and omit the clash. | `proof-council-agents-council-clash` | Inject distinguishable first-round outputs. Inspect the round boundary, anonymized packet, role-specific replies and the case where no opposing position exists. |
| R2.3 | Return ranked options with tradeoffs, remaining risks, one recommended next step and material dissent. If any required role response remains missing, mark the result provisional and name the missing role and phase. Ground the result in accepted evidence and state when it is insufficient to rank options. The outcome carries no verdict, confidence score or commitment. | `proof-council-agents-council-synthesis` | Run complete and degraded cases. Check the ranking and dissent against the returned positions, then confirm the missing role or phase is visible in the provisional case. |

### R3 — The Jury

| ID | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| R3.1 | Preserve Proponent, Skeptic, Integrator, Risk and Evidence. After the host frames the question, options and evidence, launch all five in parallel isolation. The first opinion returns `Choice` (option or undecided with a condition), `Rationale`, `Main risk` and `Own confidence` (low, medium or high). Record all five opinions verbatim before sharing them for deliberation. Give each seat the full record and require `Hold or revise`, `Agreement or disagreement` and `Reason from the record`, including a concrete new argument for any revision. Append deliberation replies to preserve the first record. | `proof-council-agents-jury-rounds` | Assert the exact five seats, shared frame, first-round isolation and unchanged recorded opinions. Inspect the second-round packets and deliberation replies. |
| R3.2 | On complete rounds, return the existing advisory verdict with rationale, every minority view, overall confidence and exactly one observable test. If any required juror response is missing after the correction rule or the runtime cannot convene five isolated jurors in parallel, suspend the verdict. Report the affected seat or prerequisite. | `proof-council-agents-jury-suspension` | Exercise full, incomplete first-round, incomplete deliberation and unavailable parallel spawn cases. Verify absent first-round opinions prevent deliberation and any missing required reply prevents a verdict. |

### R4 — The Fool

| ID | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| R4.1 | Bundle one specialist for each existing method: Socratic questioning, dialectic synthesis, pre-mortem analysis, red teaming and evidence audit. The host confirms the steelmanned thesis and the Human's mode selection, then spawns only the corresponding specialist with that method reference and the thesis context. The reply contains `Challenges` with three to five concrete findings and `What holds`. Each challenge gives a rationale grounded in the thesis, context or a labeled assumption. Keep method-specific reasoning from the existing references. | `proof-council-agents-fool-routing` | Exercise every mode and check each selection routes to exactly one full specialist with its matching reference. Capture replies and validate challenge count and source grounding. |
| R4.2 | The host presents valid challenges and waits for the Human's response before synthesizing a strengthened position. If the specialist's required reply remains missing or invalid, report that the critique is incomplete and offer a retry. The host owns synthesis and any offer of a second pass or different mode. | `proof-council-agents-fool-interaction` | Capture a complete interaction through mode confirmation, challenge, Human answer and synthesis. Inject invalid responses and verify the host offers a retry without substituting challenges. |

### R5 — Distribution and installation

| ID | Obligation | Named proof | Evidence shape |
| --- | --- | --- | --- |
| R5.1 | Add `idea-council` to the optional discovery set. The npm tarball includes the complete three skill folders and their relative role, protocol and method files. Full setup and quiet setup seed the selected skill folders; quiet bootstrap creates no native specialist registrations. Core-only and ship-only setup do not seed discovery skills. | `proof-council-agents-package` | Inspect `pnpm pack` output in a temp directory. In fixture repositories, compare full and quiet installs with and without discovery. Assert relative references resolve in the installed folder. |
| R5.2 | For runtimes with an evidenced project-local native registration format, full setup creates the selected discovery registrations and quiet `harness-init` creates them during runtime connection. Native definitions derive from the corresponding bundled roles. Create only missing registration paths and avoid duplicate writes with shared destinations. Preserve existing files, directories and symlinks, including alternate filenames that resolve to the same ID and occupied parent paths that would redirect outside the project. Verify discovery and isolated launch on the actual client before enabling each adapter. For a collision, warn with the role and occupied path; use the installed bundled prompt. If identity or precedence at launch is uncertain, use the bundled prompt. Document each enabled native target and its version, client or trust prerequisites. The root discovery registrations are limited to full repository setup and explicit quiet runtime connection. Setup outside Git retains its core-only route. | `proof-council-agents-native-registration` | Install each supported runtime into fresh, repeat, mixed and collision fixtures. Check registered role bodies, byte preservation, warning attribution and actual lookup; use traps for symlinks and out-of-project writes. |
| R5.3 | Keep standalone `skills` limited to selected skill folders under its existing project and global paths and replacement rules. A standalone install can spawn isolated agents from bundled prompts without setup, native registrations, repository context or unrelated skills. Setup upgrades retain create-only behavior. For existing shipped or locally edited skills, document the supported upgrade route and how to tell if the new protocol is installed. Doctor reports missing, stale or colliding native wiring without writing. Repair uses existing per-path consent and preserves pre-existing or modified definitions. Removal rechecks per-entry ownership and current path before deleting an entry. A matching name, matching bytes or a wiring record alone is insufficient evidence. | `proof-council-agents-install-lifecycle` | In temp project and home fixtures, install by individual name and discovery set. Check copy boundaries, prompt cancellation, differing folders and repeat installs. Exercise full and quiet upgrade, doctor, repair and removal with owned, colliding and later-modified registrations. |
| R5.4 | Update the catalog and install/runtime guidance so users can choose ideation, advisory verdict or critique. Explain one-shot behavior, supported native registration, bundled fallback, isolated-spawn requirements and what an incomplete result means. Retain The Fool's license and attribution. | `proof-council-agents-guide` | Check README, site, CLI help, set parity and the packaged Fool notices. Build the guide with `pnpm docs:build`. |

## Nine-dimension landings

| Dimension | Landing kind | Landing |
| --- | --- | --- |
| Validation | Requirement | R1.2 checks packet and response identity, phase and required fields. |
| Failure modes | Requirement | R2.3 marks Council provisional, R3.2 suspends Jury, and R4.2 reports an incomplete Fool critique. |
| Idempotency and retry | Requirement | R1.2 allows one correction. R5.2 and R5.3 protect installed paths across reruns and upgrades. |
| Authorization | Requirement | R1.3 preserves Human authority. R4.1 requires mode confirmation. |
| Concurrency and ordering | Requirement | R2.1, R2.2 and R3.1 define isolation and round boundaries. R5.2 guards registration writes. |
| Data lifecycle | Requirement | R1.3 keeps working material in the current interaction. R5.3 covers installation, upgrade and removal. |
| External-dependency failure | Requirement | R1.1 handles unavailable native or isolated spawn capability. R5.2 chooses the bundled prompt on ambiguous lookup. |
| State transitions | Requirement | R2.2 and R2.3 define clash and synthesis, R3.1 and R3.2 deliberate or suspend, and R4.1 and R4.2 preserve the Human checkpoints. |
| Observability | Requirement | R2.3, R3.2 and R4.2 expose incompleteness. R5.2 identifies collisions and fallback. |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
| --- | --- | --- | --- | --- |

## Out of scope

- Persistent Orca agents, sessions, memory and history.
- External notifications, document publishing or project-specific hooks.
- New CLI commands, runtime dependencies or configurable rosters.

## Pragmatic-guard refuses

| Candidate | Present need | Complexity | Verdict and simpler path |
| --- | --- | --- | --- |
| Workflow engine or schema validator | 2/10. The three host skills already define their flows. | 8/10. A runner would add state and cross-runtime integration. | Use Markdown packets with host-side field checks and fixture-based proof. |
| Runtime-neutral registration catalog beyond the existing registry | 2/10. There are three selected skills and an existing registry. | 7/10. Another catalog would need compatibility and lifecycle tracking. | Keep roles beside their skill and use the existing setup and runtime-specific connection surfaces. |

## Acceptance

- [ ] R1.1 `proof-council-agents-spawn` shows the expected role and isolated packet in each supported spawn path.
- [ ] R1.2 `proof-council-agents-response` shows structural checks and exactly one correction before a response is marked missing.
- [ ] R1.3 `proof-council-agents-authority` shows source material and advisory authority stay within the session.
- [ ] R2.1 `proof-council-agents-blind-council` shows five distinct blind takes on the raw source and labeled steelman.
- [ ] R2.2 `proof-council-agents-council-clash` shows accepted positions are anonymized for the clash.
- [ ] R2.3 `proof-council-agents-council-synthesis` shows ranked options and dissent, plus provisional status with missing roles when degraded.
- [ ] R3.1 `proof-council-agents-jury-rounds` shows five parallel independent opinions before shared deliberation.
- [ ] R3.2 `proof-council-agents-jury-suspension` shows a complete advisory verdict and suspension on missing requirements.
- [ ] R4.1 `proof-council-agents-fool-routing` shows each existing method maps to one specialist.
- [ ] R4.2 `proof-council-agents-fool-interaction` shows the Human-response checkpoint and incomplete critique handling.
- [ ] R5.1 `proof-council-agents-package` shows all three self-contained skill trees ship in the discovery set.
- [ ] R5.2 `proof-council-agents-native-registration` shows safe native registration and bundled fallback on collisions.
- [ ] R5.3 `proof-council-agents-install-lifecycle` shows standalone, upgrades, reruns and removal preserve ownership boundaries.
- [ ] R5.4 `proof-council-agents-guide` shows consistent discovery and runtime guidance and passes `pnpm docs:build`.

## Eval / gates

| Gate | Command or check | When | Pass |
| --- | --- | --- | --- |
| Spec obligations | `proof-council-agents-spec-obligations` | Before `code-plan` | Every requirement and acceptance checkbox pairs one to one, every proof names distinct evidence, and all nine dimensions land. |
| Writing and claims | `pnpm harness:validate` | Before spec handoff and after implementation | Exit 0. |
| Package and consumer behavior | `pnpm build`, `pnpm test`, `pnpm lint`, `pnpm harness:comments`, `pnpm pack`, `pnpm docs:build` | Before implementation handoff | Commands succeed and the packed files match the selected discovery tree. |
| Runtime behavior | Record actual spawn packets and output for the named interaction proofs | Before implementation handoff | The expected roles, capability paths, sequence and failure behavior are visible. Structural Markdown tests cover shipped contracts and fixture tests cover installation boundaries. |

A failed gate blocks the respective handoff.

## Cross-domain leak table

| Ask | Destination |
| --- | --- |
| Executable units and ordering | `code-plan` after spec approval. |
| Persistent Orca roles or thread reuse | Separate Orca initiative. |
| Formal product decision or permission to act | Human after reviewing the advisory output. |

## ADR

The portable isolated-spawn and native-registration decision has a separate draft ADR. The spec can reference it by number once the Human promotes it to stable.
