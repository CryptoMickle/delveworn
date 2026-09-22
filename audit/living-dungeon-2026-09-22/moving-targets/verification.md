# Moving-target plans, 22 September 2026

## Reproduced problem

An extinguish → distract → sword attack → rescue plan in the kiln was rejected with “Move beside the target first.” The route was calculated to the guard's old position. A second case showed the player walking past a pursuing guard after it was already within attack range. Both regressions fail before the change (baseline.log).

## Change

The plan compiler now inserts one walking step, simulates that turn, re-reads the target's current position, and then chooses the next step. It stops within interaction range or when there is no route, the target disappears, the player falls, or the existing 48-step budget runs out. Requested actions are retained; a plan that exceeds the budget is rejected before approval.

This changes newly proposed routes, not the game engine, campaign geometry, save format or previously approved plan steps. No target selection or attack happens automatically in the player's real run.

Code: eaccb95.

## Validation

- Baseline reproduced both stale destination and unnecessary walking past the target.
- Three map variants complete the previously failing distracted-guard attack + rescue; forecast, execution and replay match.
- Separate chasing-guard, inaccessible-target and step-budget cases pass.
- Fixture captured with the old compiler at 72aa9a2 preserves a mid-plan six-room save. Restoring and finishing that old seven-step plan produces exactly the original full-state SHA256. A newly compiled route is shorter.
- Full 441-test suite passed before adding the additional historical-plan fixture test; all four moving-target tests then passed (442 distinct tests in total). Existing historical v6 fixtures and quiet/public six-room routes also pass.
- TypeScript, ESLint and diff checks pass.
- Browser approval/execution/reload passes on desktop Chromium and small iPhone WebKit. First browser check had an incorrect test expectation for the zero-based room index; corrected to the actual run index. No product change was needed for that test failure.
- Final iPhone plan screenshot inspected: guard damage and player health cost appear before approval; no clipped controls.

Published Ready: dpl_hFTfY9jQ5QAzz1RQZkMS94mfGpBg, https://delveworn-1670r8nro-crypto-mickle.vercel.app. delveworn.app alias verified.

One real isolated AI request (`kevin-moving-guard`) returned source=ai in 3,384 ms. It proposed the requested extinguish → distract → sword attack → rescue sequence, freed Kevin and damaged Brutus exactly once. Execution: 17 turns, 3 health, 2 energy, no delivered reports. Forecast, reference and replay match. The player's existing production run remains chamber 1, turn 13, Milo free, 40 health and 14 energy (production-visible.txt).

The larger public-rescue/report planning problem remains separate and is not claimed fixed here.
