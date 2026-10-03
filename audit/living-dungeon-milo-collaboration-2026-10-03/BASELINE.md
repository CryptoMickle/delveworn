# LD13: Milo collaboration baseline

Date: 3 October 2026. Status: observed failures and a finite next delivery; no LD13 runtime fix has been implemented by this audit.

## Evidence and provenance

Two independent simulated player roles supplied their own English requests during the earlier real-AI social continuation on runtime `32cadea`. These are not human playtests. The captures are preserved in `frontend/tests/fixtures/milo-collaboration-live.json`; their source is `/tmp/living-social-roles-2026-10-03/ledger.json`.

The fixture keeps each exact request, including its pre-action save and conversation context, and the exact returned proposal. AI replies do not contain the action roll. The actual committed roll and final scene were recovered by exact proposal matching against the next captured request of the same role:

| Request record | Role | Actual roll | Later capture containing the committed entry |
| --- | --- | --- | --- |
| 2 | Social | 67 | Record 3, zero-based save entry 5 |
| 10 | Pragmatic | 27 | Record 11, zero-based save entry 9 |

Both entries occur immediately after the original request save. No roll was invented or substituted. Replaying each original proposal with that actual roll reproduces the captured final scene exactly. The preliminary audit also tried controlled roll 0; the figures below are confirmed again with the actual rolls.

## Observed mismatch

**Record 2:** “Milo, hold these boards steady for me.” I use the spare boards and Kevin’s hammer to repair the collapsed ramp.

The returned understanding says Milo steadies the boards and the assumption calls this incidental help. Its sole mechanical effect is `fit-repair(stores-door, [stores-boards, hammer])`. The ramp is repaired, but Milo receives no task and has no movement or contribution beat. Turn 12 becomes 13. The floor distance between player and Milo increases from 14.8824 to 47.4651. Milo remains at `{left:38, top:84}`.

**Record 10:** Close the conduit’s metal shutter, keeping Milo beside me.

The returned understanding says Milo stays with the player, and the assumption says he is already beside the player at the entry. Its sole effect is `tag(conduit, open, false)`. Turn 16 becomes 17. The floor distance increases from 18.0494 to 32.8043. The room sequence shows the player approach, then shutter closure; Milo remains at `{left:38, top:84}`. This original reply already used two provider calls, so a retry alone was not sufficient evidence of intent preservation.

## Existing capabilities and scope

`milo-company.ts` already supports explicit persistent following, blocked paths, cancellation, saved positions and following after later actions. Adding the existing `help(milo, follow)` before the captured conduit effect passes validation. In a separate free synthetic check it uses two turns, 16 to 18, and yields a final distance of 12. This is a proposed comparison, not the original player outcome. Its present staging closes the shutter before Milo catches up. Fixing only the final position or prompt would therefore remain incomplete.

`chosen-repair.ts` represents a selected part and tool, with no helper. Existing `milo-help.ts` holding explicitly requires an intact gate or sluice; it rejects Kevin’s broken ramp. Using the held part in a repair also cancels that task. Widening ordinary holding or claiming incidental help is not an adequate repair model.

## Finite recommended LD13 delivery

1. Preserve a new explicit request for Milo to stay close as an actual following instruction alongside the requested room action. An already-following Milo must not receive a duplicate order. Show him coming alongside before the dependent interaction, with reachable routes and honest blocking. Preserve historical recorded results and expose the actual number of committed turns.
2. Add an explicit opt-in cooperative repair representation for new opening attempts. Reuse chosen-part/tool, permissions and reachability checks. Milo approaches and supports the part while the player performs the repair; only then show the fitted part and completion. Ordinary solo repairs and creative alternatives remain available. Do not make Milo a mandatory recipe step or fabricate an extra reward.
3. At fresh interpretation time, reject an omitted explicit helper request instead of accepting prose that claims unsupported participation. Use the existing bounded repair opportunity; questions, negations and references to earlier instructions must not trigger jobs. Keep old saved proposals unchanged.

## Acceptance matrix

- Captured repair: both actors reach the work, Milo’s support precedes completion, the chosen part is fitted once, and the chosen hammer and its ownership remain correct.
- Milo absent, chained, defeated or unreachable: no claimed help and no false successful cooperative repair.
- Existing fetch/hold/company instruction: a clear transition, no duplicated or teleported item, and no implicit resumption of an old job.
- Captured conduit request: company is recorded, Milo is visibly alongside before closure, and actual turn/report progression is retained.
- Already following, later cancellation, waiting and changed instructions remain coherent.
- Exact old world/memory replay, reload and archive behavior remain intact. Chromium and emulated iPhone WebKit must show the interaction order; physical iPhone, microphone, audible speech, VoiceOver and human enjoyment remain untested.

## Replay fingerprints

SHA-256 of `JSON.stringify` on the restored old world and derived journal memory, measured during this free baseline audit:

| Case | Before world | After world | After memory |
| --- | --- | --- | --- |
| Repair | `b94e6fd19a44d1a87649efa828cb7c6e3c12cc3f6f9cfd5bf554a16fbb7acb7d` | `03428497fbff5d30a455216278ab91a8ffa84a893eafca12ed316554c9b179de` | `03df2ea01b367939b5d49cf9ada7091c16e8d53d7c38716654d1c5a84bd415c1` |
| Conduit | `c79fb76dbe2855ab271d213f839281c1e92bd65ea9c13e9150af3612dfbe5b0d` | `82656810908ab2a89878de63cc5a68bb4863dc60c330ac99d6bf06e6bc45f6f2` | `96f90ee3f8089e970930ccfe0939838c3f70e91955ceae4a3e056d3411583b0b` |

The after save is the original request save plus the captured proposal, actual roll and recorded scene. No runtime file or test was changed in this audit.

## Separate deferred observation

Record 9 also omitted “I sheathe my sword and stand beside Milo.” Current combat has no player sheathing state; rearming another person is not an equivalent action. This is a separate later decision, excluded from the two-case fixture and this finite Milo delivery.

New paid calls for this baseline: **0 AI requests / 0 provider calls / 0 TTS**. Original captured requests remain counted only in the already closed social-player budget; this document does not reopen it.
