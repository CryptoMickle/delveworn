# Explicit public rescue, two stages

Code: 3ab0e47. Player explicitly chooses a witnessed rescue first, then report delivery from the actual resulting state. Free-form requests are never silently shortened. Both stages use the existing AI endpoint, preview, goal validation and player approval.

The new rescue-witnessed goal follows an actual public RELEASE observation by a surviving guard or observer. The captive remembering their own rescue is insufficient. If no surviving reporter witnessed it, the interface explains why the second step is unavailable. Delivered rescue evidence still requires the complete report → observation → RELEASE chain.

## Checks

- 36 relevant AI, memory and rescue-evidence tests passed (`tests.log`).
- TypeScript and ESLint passed for changed code; git diff whitespace check passed.
- Eight PC/small-iPhone browser cases passed (`browser-final.log`): both stages require an explicit click, send the correct prompt, keep failures next to that button, do not execute actions automatically and do not overflow horizontally. Existing general/memory request feedback remains covered.
- An initial browser failure exposed missing stage-two error feedback after rescue. Request origin now routes that feedback to the public rescue card. The corrected suite passed.
- Both final small-iPhone screenshots visually inspected: readable cards, button and nearby status. These screenshots intentionally show mocked timeout feedback, not production results.
- Existing manual reference still executes and proves the actual rescue report (`reference.json`), without AI calls. The evaluator remains callable directly and can now export reusable isolated fixtures.
- No engine, published scenario geometry or save format changed.

## Production

Ready deployment dpl_FduANM31iQZTA5SAzRdYofcvwVQH, https://delveworn-cyjtpufsv-crypto-mickle.vercel.app, delveworn.app alias verified.

One real two-stage production evaluation passed (`production.json`, `production.log`), with no repeated sampling:

- Stage one: 7838 ms end-to-end; first proposal accepted. Actual witnessed rescue in 11 turns, 12 player health spent, zero energy spent, guardian unharmed. No rescue report delivered yet.
- Stage two from that exact resulting state: 2995 ms end-to-end; first proposal accepted. Actual rescue report delivered in eight further turns, six further health spent, zero energy spent. Guardian still unharmed. The room goal is complete and the actual source chain proves the rescue itself was reported.
- Both forecasts and journal replays match execution. Total 19 turns and 18 health spent. This is feasible, but more damaging than the manual 22-turn/9-health/2-energy reference; no optimality claim.
- This establishes one successful staged case, not a reliability rate or cross-seed guarantee. The combined single-request goal remains unproven after milestone 11.
- Original production save read-only checked: chamber 1, dark, turn 13, health 40/40, energy 14, potions 3, trust 5, Milo free (`original-save.txt`). No actions were taken in that save.
