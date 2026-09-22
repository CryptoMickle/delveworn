# Proof of a reported rescue

Code e99e74c adds the specific AI goal rescue-report-delivered. The general report-delivered goal remains valid for requests that only need any report. Provider instructions now distinguish asking to deliver the rescue itself from merely freeing someone while some unrelated report arrives.

The specific check follows actual links: a delivered, non-intercepted report in this room → an observation by that report's originator in this room → a public RELEASE fact targeting the captive in this room. A mercy claim alone, invented evidence, queued report, another room or another witness's observation is insufficient. The existing repair preserves the original goal array, including this new goal. The response still requires the player's approval; no engine or save changes.

The production evaluation case now requires this source proof too, and records rescueReportDelivered in its metrics. Its unchanged manual reference still passes: 22 turns, 9 health, 2 energy, captive free, guard unharmed, one delivered rescue report. It is a reference, not a claim of optimality.

Checks: 32 AI/companion/source-proof tests pass, including a real action sequence where Storm is reported and the captive is then freed without that rescue report being delivered. Generic goals pass that state, while the specific rescue-report goal correctly fails. TypeScript, ESLint and diff checks pass. Existing UI and engine are unchanged; visual checks from the immediately preceding reporting-status release remain applicable.

AI still classifies the player's natural-language goals. This is not a complete guarantee against semantic omission. The known hard request must be measured once after publication; stronger checking alone does not prove better planning or resolve the previous timeout.

## Published and measured

Ready dpl_Dz6Eu7srcztto5FGsBBHLjZKCviY, https://delveworn-59wuk0pk8-crypto-mickle.vercel.app, delveworn.app alias verified. One unchanged real request still timed out: 12,821 ms end-to-end; first proposal 5,679 ms, goal-unmet; repair generation 6,302 ms before the shared deadline. No plan was accepted/executed. The stricter proof is working in deterministic tests; this run does not establish improved AI planning.

The manual reference still proves actual rescue-report delivery. The production player's saved expedition remains unchanged (Milo free, chamber 1, turn 13, health 40, energy 14).

Next: a bounded repair-only extension may now be tested, supported by two instrumented repair timeouts. Keep first-generation timeout, at most two rate-budgeted calls, original goals/constraints, approval, and a hard total ceiling. Align the client timeout with that ceiling. Do not extend blindly beyond a failed measured follow-up.
