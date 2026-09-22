# Compact multi-turn AI waiting

Code 8bfcb85. The existing public-rescue/report production case had timed out under the shared 12-second limit. Large repeated WAIT objects are a plausible contributor to long output; the exact cause of that timeout is unknown.

Only the provider's semantic format changes: WAIT can specify repeat 1–12; every other action must specify 1. The server expands groups into the existing certified operations before compilation, simulation, goal checking and approval. Expanded actions remain limited to 16 intentions and 48 total steps including movement. Each turn and consequence is shown and stored as before. No engine, journal, model, deadline or rate-limit changes.

Validation: 26 AI/companion tests pass. New checks verify exact eight-turn expansion, no change to the player's state during a proposal, retained action limits, invalid counts and rejection of repeated non-WAIT actions. TypeScript, ESLint and diff checks pass. Existing approval and binding contracts remain unchanged.

Live measurement after publication pending. The previous failed report case must be checked once, without changing its prompt or hardcoding its reference route. A short ordinary plan provides a schema regression check. Do not treat a successful sample as proof that compact waiting caused a speedup; responses are nondeterministic.

## Published results

Ready deployment dpl_ADDtKE2YfWtXPAPmMUR4U4aNJq7t, https://delveworn-3m63aei03-crypto-mickle.vercel.app, delveworn.app alias verified.

- Exactly eight waiting turns: source=ai, 3,113 ms; eight WAIT operations, no movement/other actions, zero health/energy cost. Forecast and replay match.
- Ordinary Milo rescue: source=ai, 3,258 ms; 12 turns, zero health, 2 energy, captive free and guard unharmed. Forecast and replay match.
- The unchanged public-rescue/report request still timed out (13,299 ms end-to-end, with the provider deadline still 12 seconds). The output was not accepted or executed. This change does **not** resolve that planning case, and no measured latency improvement is claimed.

Raw results: production-wait.json/log, production-rescue.json/log and production-report.json/log. Production saved game remains unchanged (production-visible.txt).

Next diagnostic should distinguish time spent in initial generation from time spent in correction before adjusting budgets or redesigning the planning loop. Record only timing, attempt count and validation category, not private prompts or provider credentials. Avoid repeated unchanged requests just to select a passing sample. Mobile plan height and pending/delivered report clarity remain product priorities.
