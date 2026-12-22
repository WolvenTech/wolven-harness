---
type: spec
title: Persistent Idea Council
description: Add opt-in Orca council sessions to the bundled Idea Council, with voice deadlines and a fallback to its one-shot workflow.
status: draft
---

# Persistent Idea Council

**Source** — The confirmed PR2 ask adds an optional persistent, voice-friendly Orca council to the five-seat workflow specified by PR1, `council-agents`. The two-round pilot supplied the launch, latency and dissent cases.

**Next** — Human approval of this spec precedes `code-plan`. PR1 supplies the skill and contracts. The Orca contract proofs below gate release of the relevant mode.

**Named proof for this spec** — `proof-persistent-council-spec-obligations`.

## Repository grounding

| Surface | Present today | Role |
|---|---|---|
| `templates/.agents/skills/idea-council/` | PR1 dependency | Bundled coordinator, five named persona definitions, and the Markdown round contracts. Use the PR1 files as the source for seat identity, privacy, one correction, and provisional reporting when seats are missing. |
| `templates/.agents/skills/the-jury/SKILL.md` | Yes | Separate verdict ceremony. The Idea Council continues to advise while the Human owns the decision. |
| `package.json`, `docs/adrs/adr-007-quiet-install-contract.md` | Yes | The package ships templates and uses the existing install path. Default layout and template path mapping follow the existing contract. |
| Orca's version-matched orchestration guide | External and optional | Source for selecting the session's executable, starting supervised workers, waking an owner with mail, retrying with receipts, and releasing owned resources. |
| Pilot evidence | Provided in handoff | The pilot exercised five persistent seats, blind and clash rounds, and observed Sonnet at 15–20 s, Sol at 16–21 s, Hydrogen at 19–42 s, and Carbon at 70–73 s. These are observations for the initial preference order. |

A *seat* is one PR1 persona and its isolated context. A *round* is one fan-out with its own numbered inputs, response validation, and eligible replies. The *coordinator* is the Human's chat, and it authors the labelled steelman and synthesizes replies. A *session* is one council in that chat, from the first idea through the Human's explicit close. A *provisional synthesis* names missing or pending seats and remains open to correction.

## Surface walk

- **In scope** — The PR1 bundled `idea-council` Markdown skill and its local reference text, if needed to express the persistent route. Reuse the same five persona definitions and round contracts.
- **Outside mutate scope** — Package commands and dependencies, setup and wiring, the existing one-shot route and sibling skills, Orca itself, and any mic or transcription interface. A voice message arrives through the host chat as transcript text.

## Requirements

| ID | Obligation | Named proof | Evidence |
|---|---|---|---|
| R1 | Plain invocation selects the PR1 two-round one-shot flow. An explicit persistent or voice request selects an Orca session. If Orca is unavailable for that request, warn that seat memory is unavailable and use five isolated ephemeral seats when the host supports them. If five seats cannot run, identify unavailable seats and apply the PR1 rules for incomplete results. | `proof-persistent-council-modes` | Walk the bundled skill through plain, persistent, voice, and unavailable-Orca inputs. Show selection before any launch and record the warning and fallback behavior. |
| R2 | Open the run on the first actionable idea and include the first round in each seat's launch brief. Keep the same five isolated, role-bound conversations in the same worktree through subsequent rounds until explicit close. Associate messages with the owned run, seat, and round. Keep worker actions advisory and workspace-read-only. On explicit close settle active assignments and release only resources belonging to the council, following Orca receipts and reporting unresolved cleanup. | `proof-persistent-council-lifecycle` | In one Orca session, observe the five first-round briefs, then continued conversations for rounds 2 and 3 and close receipts. Verify a second invocation and unrelated workers experience no unintended launch, reuse, or cleanup. |
| R3 | Select usable provider/model pairs automatically from a small known preference order: Sonnet and Sol first, then Hydrogen. Distribute the five seats across multiple available vendors before repeating pairs, with the faster preferred pairs getting repeats first. Voice defaults exclude Carbon. Warn if all usable assignments use one provider. Honor an explicit lineup override supported by the selected Orca runtime. | `proof-persistent-council-lineup` | Given catalogs with all three preferences, a single vendor, Carbon offered in voice, and a valid Human override, show the selected assignments and warning. Verify the example IDs against the launch host's catalog. |
| R4 | Round 1 gives each seat the same raw user transcript or text beside a separately labelled coordinator steelman and the PR1 brief. Keep the first round blind. Round 2 gives relevant anonymized competing claims and dissent for clash using the same requirements for the user's original and labelled steelman whenever a new contribution is dispatched. Apply PR1's Markdown response validation, one correction per seat per round and missing-seat reporting. | `proof-persistent-council-packets` | Inspect sanitized input and reply examples for both rounds. Inject an invalid reply and show one correction request, then keep an unresolved seat out of the valid reply count. |
| R5 | From round 3, require each responding seat to state what changed in its position, including an explicit statement when it held, and identify evidence that would reverse it. Reassess whether a fresh sentinel is warranted after three real voice sessions based on observed anchoring. | `proof-persistent-council-updates` | Read a round 3 packet and replies showing both changed and held positions and reversal evidence. Inspect the pilot review trigger. |
| R6 | For voice, measure elapsed time from when the coordinator starts dispatching that round's packet. Synthesize as soon as all five valid replies arrive. At 30 seconds, give a provisional synthesis with at least three valid replies. With fewer than three, tell the Human the council is waiting for the third, and give provisional synthesis when the third arrives before the hard cutoff. At 60 seconds, mark outstanding seats missing for this round. Advance with at least three valid replies, otherwise pause for a safe retry with the original speech retained. Timers govern the round even where there is no new worker message. | `proof-persistent-council-deadlines` | Run the five-before-30, three-by-30, third-between-30-and-60, and fewer-than-three-at-60 scenarios. Log the simulated or runtime timestamps of dispatch, messages and output. Include silent intervals across both deadlines. |
| R7 | Acknowledge and queue new speech immediately even during a provisional round. Keep queued contributions in arrival order and hold the next dispatch until all five seats have valid replies or a final status for the current round, including the 60-second missing classification in voice. Reconcile and surface material dissent received after provisional synthesis before sending the next packet or treating any choice as ready to lock. Show later material dissent promptly if it arrives after the next packet was sent, and carry it into synthesis before any pending Human lock. Final decision stays with the Human. | `proof-persistent-council-queue` | Send a second contribution during an active voice round and hold dispatch through provisional synthesis. Deliver a material objection after provisional synthesis, show it before next dispatch, and verify duplicate replies and stale round receipts do not advance a later round. |
| R8 | Preserve the current packet and queued speech through retries. Count at most one valid reply per seat per round and honor exact Orca retry semantics for ambiguous sends or starts. A round timeout changes eligibility for that round only. Follow the runtime's recovery path before sending new work to a seat with uncertain liveness. Keep the loss of continuity visible if a session cannot be recovered. | `proof-persistent-council-retry` | Walk an ambiguous receipt, an unrecovered worker and a below-quorum retry. Demonstrate one correlated attempt, no duplicated assignment or reply, original speech retained, and explicit loss-of-continuity reporting if recovery fails. |

## Orca integration contract

Resolve the Orca executable using the local orchestration skill, then load the version-matched guide with `orca skills get orchestration` through that executable. Use the current worktree. `orca agent models --worktree current --json` lists opaque provider model IDs, with candidate pairs from the pilot: Claude `claude-sonnet-5-6`, Codex `gpt-6.2-sol`, and Antigravity `gemini-4-hydrogen`. The catalog can incur discovery latency. Keep catalog lookup bounded to an invocation and the fixed preferences. A model entry proves launch eligibility only to the extent reported by the runtime. A failed launch still leaves a missing seat for the current round or invokes the documented recovery path.

Use run and dispatch IDs from startup receipts. `orca orchestration worker-start --spec-file <file> --worktree current --agent <id> --model <id> --keep-open` allows a first-round multiline brief. Use a private temporary file for multiline payloads if the CLI needs a file, remove it after the operation settles, and keep unresolved retry payloads intact. Public or repository records contain sanitized evidence only. Session speech and council state reside in the coordinating chat and its Orca run and seat conversations under the host's retention behavior. A later invocation starts a separate council.

The guide documents continuing a finished worker from its owning Run via `orca orchestration send --to dispatch:<dispatch_id> --body-file <file> --subject <subject>`. Its default type supports follow-up to a finished worker, while `--type question` requires a live dispatch. A follow-up receipt can indicate a continued or reopened conversation, or `started_fresh`. Fresh sessions cannot count as preserved seat context. `--keep-open` preserves the conversation after reporting and does not itself keep an assignment live. `worker_done` is sent through `orca orchestration send --type worker_done --outcome <succeeded|failed>` with the active Task and Dispatch identity from the preamble. It settles that assignment. Use `orca orchestration worker-release --dispatch <id>` for eligible settled resources the council owns. A check, timeout, or keep-open flag does not prove liveness or authorize replacing a worker.

The installed CLI documents `orca orchestration check --wait --timeout-ms <n>`, which waits for matching mail or a timeout, and `--peek` for non-consuming reads. Plain consuming checks belong to the coordinator. Follow the version-matched guide's normal mail wake behavior. A synchronous wait can return on its own deadline during an active coordinator turn. It does not schedule a new chat turn or establish whether the user can steer during that wait. A clock checked only when mail or speech wakes the coordinator cannot fulfill a silent deadline. A runtime-native timer or a bounded wait path must demonstrate both deadline and input behavior before voice is enabled on that path.

## Nine-dimension landings

| Dimension | Landing kind | Landing |
|---|---|---|
| Validation | Obligation | R4 validates the Markdown response and applies one correction. R5 adds reversal evidence. |
| Failure modes | Obligation | R6 classifies missing responses and pauses below quorum. R8 covers lost workers and ambiguous transport. |
| Idempotency and retry | Obligation | R8 retains payloads and deduplicates by run, seat and round. |
| Authorization | Obligation | R1 gates persistent launches on explicit intent. R2 confines workspace actions and close to the current council. R7 leaves lock authority with the Human. |
| Concurrency and ordering | Obligation | R7 gates queued rounds and incorporates material dissent. |
| Data lifecycle | Obligation | R2 bounds the council lifetime. R4 preserves source input in the packet. R8 preserves input through retry. The integration contract governs temporary material. |
| External-dependency failure | Obligation | R1 covers unavailable Orca. R3 covers degraded vendor availability. R8 covers interrupted continuity. |
| State transitions | Obligation | R2 covers start and close. R6 covers provisional, ready and paused states. R7 governs advancing to the next packet. |
| Observability | Obligation | R1 and R3 give mode and provider warnings. R6 and R7 give quorum, pending or missing seats, and late dissent before decisions. |

## Unresolved

| Identifier | Decision needed | Owner | Blocking effect | Disposition |
|---|---|---|---|---|
| `U-CONTRACT-VOICE-WAKE` | Which supported coordinator path can take new user speech and emit the 30/60-second transitions while workers are silent? Help alone proves a bounded mailbox wait, not concurrent chat intake. | Implementation and Orca runtime | Blocks claiming voice deadline and queue support on an unproven path. | Demonstrate R6 and R7 together in an Orca chat. Capture 30- and 60-second silence cases, early completion, and speech arriving during the wait. If the path cannot support both within the Markdown-only scope, return to the Human for a scope decision. |
| `U-CONTRACT-SEAT-CONTINUITY` | Which supported lifecycle preserves the same five conversations through round 3 and releases them on explicit close across the pilot providers? | Implementation and Orca runtime | Blocks claiming persistent support on an unproven path. | Use R2 to prove continuation and correct close. Test receipts and recall of a seat-specific round-1 marker in round 3. Verify a failed or fresh continuation is surfaced. |
| `U-DEFERRED-SENTINEL` | Is an extra fresh context justified by observed anchoring? | Human | Non-blocking. | Reconsider after three real voice sessions and use observed position repetition and evidence-responsiveness when deciding. |

## Out of scope

- Voice capture, audio recording, transcription changes, Orca changes, new scripts or package commands, new runtime dependencies, and a new persistence store.
- Worker edits, verdict or idea approval, and reuse of a closed council's seat context in a new invocation.

## Pragmatic-guard refuses

- Runtime catalog scoring, benchmark automation and interactive lineup configuration. One catalog lookup, fixed preferences and a direct Human override cover the current need.
- An automatic fresh sentinel or sixth seat. Reconsider the sentinel using the real-session trigger above.

## Acceptance

- [ ] R1 — Verify default and opt-in routing, including unavailable Orca and incomplete ephemeral support, with `proof-persistent-council-modes`.
- [ ] R2 — Verify first-idea launch, same five conversations and owned close through `proof-persistent-council-lifecycle`.
- [ ] R3 — Verify fast defaults, vendor warning, voice exclusion, and override with `proof-persistent-council-lineup`.
- [ ] R4 — Verify original input plus labelled steelman, blind and anonymized packets, and bounded correction with `proof-persistent-council-packets`.
- [ ] R5 — Verify Round 3+ changes, reversal evidence and pilot trigger with `proof-persistent-council-updates`.
- [ ] R6 — Verify the timed voice outcomes with `proof-persistent-council-deadlines`.
- [ ] R7 — Verify immediate speech intake, the dispatch barrier and late dissent timing with `proof-persistent-council-queue`.
- [ ] R8 — Verify safe retry, input retention and continuity loss with `proof-persistent-council-retry`.

## Eval / gates

| Gate | Command or check | When | PASS | Abort |
|---|---|---|---|---|
| Spec obligations | `proof-persistent-council-spec-obligations` — compare requirement IDs and proof names across the matrix and Acceptance. Inspect all nine landings. | Before `code-plan` | Each checkbox has one distinct, grounded proof and each dimension lands. | Correct the spec. |
| CLI contract | Read-only `orca skills get orchestration` and `--help` on `agent models`, `orchestration worker-start`, `orchestration send`, `orchestration check` and `orchestration worker-release` through the resolved executable. | Before live contract proof | Commands match the target runtime and its guide. | Resolve contract mismatch before testing. |
| Behavioral proof | Conduct the table's named scenario checks through the bundled skill and capture sanitized evidence for the two runtime contract gates. | Before delivering implementation | All eight proofs hold and both blocking contract rows are resolved for supported modes. | Fix or raise the specific contract blocker. |
| Integrity | `pnpm build` then `pnpm validate` and `git diff --check`. | After spec or skill changes | Exit zero. | Fix the finding. |

## Cross-domain leak table

| Request | Destination |
|---|---|
| Work-unit ordering and assignment | `code-plan` after approval |
| An Orca timer or transport feature | Orca product work, if the existing contract cannot support the confirmed behavior |
| Audio capture or transcription controls | Host's voice surface |
| A binding decision from advisors | Human decision |

## ADR

None needed. The existing package contract excludes skill text, and this spec adds a Markdown workflow over supported runtime operations.
