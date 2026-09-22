# Bounded repair time reserve

Code 4f45611. Two instrumented real requests showed a completed first proposal failing goal validation and a repair cut off by the original shared 12-second ceiling. The first generation still has 12 seconds. Only a valid semantic plan rejected by the mechanical checker can extend the total request budget to 20 seconds. There are still at most two provider attempts, each rate-authorized, and repair cannot drop original goals or constraints.

The deadline is measured from the same start time, not reset per call. Shorter configured/test timeouts scale proportionally (4 seconds first / 6.667 seconds total). The client now allows 23 seconds including transport; evaluation scripts allow an additional measurement margin. The route allows 30 seconds for replay/authorization/return overhead; the provider's own 12/20-second ceilings remain enforced.

Clock checks around validation and before caching supplement the abort timer. A late or abort-ignoring provider cannot cache a result after the ceiling. Failed, malformed, unclear or absent first responses never earn repair time.

Validation: 34 AI/companion/source-proof tests pass, including a repair accepted after the original first deadline but before the total ceiling, a stalled first generation stopped without reserve, rate gating of the second call, original promises retained, aborted second attempt, and a late success excluded from cache. TypeScript, ESLint and diff checks pass. No gameplay, save, art or visual layout changes.

One unchanged isolated production public-rescue/report request is pending after deployment. Do not increase the ceiling again based only on failure; the next result should determine whether repair is useful or the goal needs explicit decomposition.

## Measured result

Ready production https://delveworn-1kvuhn1gp-crypto-mickle.vercel.app, delveworn.app alias verified. The one unchanged request still timed out at 21,047 ms end-to-end: first proposal 11,492 ms, goal-unmet; repair 8,484 ms, timeout. The bounded reserve works but does not establish successful planning. Do not enlarge it again based on this failure. A player-chosen two-stage goal is the next approach. Production save unchanged.
