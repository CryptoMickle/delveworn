# Baseline comparison of the two full-suite failures

Both failures reproduce unchanged on exact commit `bb9dcf5`; neither is introduced by the discovery expansion. No provider calls were made and no repository source was changed by this review.

Initial broad-suite log: `audit/living-dungeon-discovery-2026-10-05/journey-regression-full.log` (1336 passed / 1338, two failures).

Isolated baseline source: `/private/tmp/discovery-baseline-review.u6yhN0/frontend`, created with `git archive bb9dcf5 frontend/app frontend/tests frontend/package.json frontend/tsconfig.json`. Only `node_modules` was linked to the existing dependency installation. Baseline test output was captured in execution session `25665`, final output chunk `f29141`; the captured excerpts below are the retained result, not a separate baseline log file.

Baseline command: `node --import tsx --test tests/journey-plan-live.test.ts tests/journey-playback-pacing.test.ts`.

Baseline result: 12 tests; 10 passed; 2 failed; 0 cancelled; 0 skipped; duration 13579.228583 ms.

| Check | Exact baseline failure | Exact current failure | Classification |
| --- | --- | --- | --- |
| captured c65c93a milo-repair | `4 !== 5` at `journey-plan-live.test.ts:34:61` | `4 !== 5`, same assertion | Stale captured staging index, not a turn-count or world-replay failure |
| captured playback 2 | `8275.29605327143 exceeds the 30% reduction goal` at `journey-playback-pacing.test.ts:20:16` | Identical duration and assertion | Pre-existing unmet pacing target |

The repair comparison reaches this assertion after the captured result changes, turn values, final scene positions, exact world hash, exact memory hash and JSON replay checks have passed. Both baseline and current show Milo supporting the ramp at beat 3, the completed repair notice at beat 4, and the gate-opening beat at 5. The fixture expects the repair completion at 5. Thus the failed number is a beat index, not an extra or missing game turn.

The pacing fixture has historical calculated playback of 9815.29605327143 ms. Its 30% reduction ceiling is 6870.70723729 ms, while both baseline and current calculate 8275.29605327143 ms. The world-hash assertion passes before this pacing assertion. A source-derived diagnostic run independently produced identical beat lists and durations in the isolated baseline and current checkout: 1200, 1200, 1800, 1200, 287.6480266357149, 500, 287.6480266357149, 1800 ms. The historical pacing goal is still unmet; it must not be reported as a successful 30% reduction.

These two historical checks were not weakened, fixtures were not rewritten, and no unrelated pacing changes were included in this expansion. The full suite should be reported truthfully as 1336/1338 with these two independently reproduced pre-existing failures, alongside the targeted discovery checks.

Final checked code `c3137b0`: the fresh broader `tests/journey*.test.ts` run passes 1365/1367. The same two failures retain exact values `4 !== 5` and `8275.29605327143 exceeds the 30% reduction goal`; see journey-regression-final.log. No unrelated historical expectations were changed. The old response-envelope size expectation was separately updated to the documented 512,000-byte bound, including an oversized rejection, a fixed diagnostic, one injected fetch and save immutability.
