# Rook: measured plan quality, 22 September 2026

## Bounded evaluation

`frontend/scripts/evaluate-rook-plans.ts` builds actual replayable, in-memory expeditions. It does not access browser saves. Live calls require `--live`; dry runs validate all manual reference plans. Seven cases cover hidden rescue, remembered rescue, a corrected no-harm scope, Nell's record alone/with rescue, and both report choices. Accepted AI replies are executed through the engine and checked against forecast and replay. A fallback never counts as an AI success. References are legal comparisons, not proofs of optimality.

Production before measurement: 5/7 goals met. The seventh initial call was rate limited; its separate post-window rerun supplies the baseline measurement. No rate limits were changed.

- Milo: 12 turns, 0 health, 2 energy; reference identical.
- Kevin: 19 turns, 3 health, 4 energy; unrequested conduit interruption introduced an extra objective. Reference 12/0/2.
- Corrected no-harm scope: rejected because model still applied the unconditional no-harm plan boundary to requested Storm. A legal reference exists: 13/0/6.
- Nell record only: 13 turns, no health loss, net zero energy; better health than the 12-turn reference. Nell stayed bound as requested.
- Nell record + rescue: 15 turns, no health loss, net zero energy; reference 16 turns.
- Close conduit: 10 turns, 6 health, 2 energy; darkness reference 11/3/2. A legitimate cost tradeoff, not classified as goal failure.
- Public rescue/report: legal 12-turn plan rescued the captive but delivered zero reports. Its claim that the scribe would see the rescue was unsupported by the simulated result.

Raw evidence: baseline.json, baseline.log, baseline-report.json/log.

## Change

AI declares completion goals and preservation requirements separately from action legality. Disposable simulation checks those declarations, including actual report delivery and whether the captive remains bound. Failed plans receive at most one provider repair with actual outcome, observations, pending reports and positions. Goals/constraints cannot be dropped by that repair. Failed repairs remain explicit failures rather than accepted partial plans.

Additional AI context: witness observations, pending reports, sight, intentions, report delay, shadows and concise action mechanics. The prompt distinguishes a moral principle's scope from the hard no-attack boundary; a scoped innocent-protection rule does not forbid an explicitly requested guard attack. No costly extra objectives should be invented.

Each repair consumes the normal rate budget; both attempts share the existing 12-second provider deadline. Context lists are bounded. Model, endpoint, save/engine/scenario rules and player approval flow are unchanged. The director still receives only delivered antagonist knowledge, never private lessons.

Limit: the model still translates natural language into declared goals. These checks verify those declarations, not every possible user intention or prose claim. No optimal-planning guarantee. Requests needing repair can use two provider calls; failed/slow repairs are reported honestly.

## Validation

- 438 unit tests pass; seven new cases cover incomplete but legal plans, partial actions, outcome-based repair, retained goals/constraints, rate limiting, shared deadline and cache binding.
- Existing historical-save byte comparison, six-room paths and private-context separation pass.
- TypeScript, ESLint and diff checks pass.
- Six UI approval/correction/failure tests pass on desktop Chromium and small iPhone WebKit. Published page visually inspected read-only; original saved game remains chamber 1 / turn 13 / Milo free / 40 health / 14 energy / 3 potions / 5 trust.

## Follow-up observations

A walking/distraction target can move after compilePlan calculates its approach, leaving ATTACK out of range. Also, a hostile guard can chase and report in one turn, oscillating instead of reaching the conduit. Both were found while constructing actual legal references. Address separately with version compatibility; do not silently change published first-expedition-v1 journal results.

## Published measurement

Code `72aa9a2`, Ready deployment `dpl_Eh9ivkdrasVPzTCxEeuezv8JzKeC`, https://delveworn-de5m7jyr0-crypto-mickle.vercel.app. delveworn.app alias verified. Seven same-case production requests; paced for the existing rate limits.

| Case | Goal met | Turns | Health spent | Net energy spent | Latency |
| --- | --- | --- | --- | --- | --- |
| milo-hidden-rescue | Yes | 12 | 0 | 2 | 3941 ms |
| kevin-remember-no-harm | Yes | 11 | 0 | 2 | 4414 ms |
| kevin-corrected-rule | Yes | 13 | 0 | 6 | 3057 ms |
| nell-record-only | Yes | 10 | 0 | 0 | 5837 ms |
| nell-record-and-rescue | Yes | 12 | 0 | 0 | 5399 ms |
| garden-close-report | Yes | 10 | 6 | 2 | 3369 ms |
| garden-public-report | timeout | — | — | — | 12374 ms |

Six of seven reached the requested outcome, each with matching forecast and replay. The corrected rule now permits the requested Storm and frees Kevin; Nell-only still leaves her bound. Kevin's faster plan allows two actual reports, whereas the quiet reference reports none: faster is a tradeoff, not unconditionally better.

The difficult public-rescue/report request hit the shared provider deadline. It was rejected as timeout and was not executed or accepted as a complete plan. This is safer than the old legal-but-incomplete answer, but its planning problem is **not resolved**. No repeated sampling to select a passing answer. Real output and timing are in published.json/log. This small, single-seed sample is not a general reliability score.

Next: repair moving-target route compilation without changing journal playback; then improve the hard report-planning case with a fresh bounded production check. Keep the timeout/rate limits and explicit user approval. Avoid hardcoding the measured seed or passing reference route.
