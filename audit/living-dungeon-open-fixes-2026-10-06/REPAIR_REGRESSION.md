# Captured repair regression, 6 October 2026

The failure was an obsolete presentation-index assertion, not a world-state, turn-count, repair or replay defect. It reproduced on this turn's starting source `e7408b4`: `4 !== 5` in `journey-plan-live.test.ts`. Before that assertion, the actual execution changes, final scene positions, exact world hash, exact memory hash and JSON reload checks passed.

The captured fixture was retained byte for byte. It recorded repair completion at beat 5. Current staging intentionally fits the repair before showing the gate as usable: player approaches (0 and 1), Milo approaches (2), Milo supports the repair while the door is broken (3), the fitted ramp becomes unbroken and remains closed (4), then the gate opens (5). Production logic in `interaction-staging.ts` explicitly orders a repair before its resulting opening. Restoring the historical index would invert that necessary order.

Only `frontend/tests/journey-plan-live.test.ts` changed. It keeps the captured support index and all exact world, scene, memory, reload, ownership, attachment and one-turn checks. The obsolete completion-index equality is replaced with support-before-repair-before-opening assertions plus frame checks proving the door is unbroken and closed at repair completion and unbroken and open at the opening. This checks the player's meaningful sequence more strictly while allowing presentation beats to be inserted without treating an index as save compatibility.

## Evidence

- `repair-before.log`: 1 targeted check; failed with `4 !== 5`.
- `repair-order-diagnostic.log`: exact current beat order and per-beat door condition.
- `repair-after.log`: all 3 captured story checks pass (repair, peaceful company, Thud's departure).
- `repair-lint.log`: scoped ESLint exits 0.
- `repair-fixture-preservation.json`: historical fixture equals HEAD byte for byte, SHA-256 `41f5bcb714c1595678960df89b6d76e9c6ebff239abe32c496772ae95fbcc27a`.
- `repair-invocation-error.log`: initial command from repository root could not load frontend-owned `tsx`; retained as an invocation failure, not a gameplay failure. Running from frontend reproduced the actual index failure.

No production source, save-format version, fixture, provider, deployment, real player storage, model, quota or voice setting was changed by this repair review. No paid API requests were made. Historical broad-suite evidence in `audit/living-dungeon-discovery-2026-10-05/BASELINE_REGRESSIONS.md` remains untouched.
