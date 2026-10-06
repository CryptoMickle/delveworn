# Playback regression review — 6 October 2026

Starting source: `e7408b4`. No paid provider requests or real user saves were used.

## Reproduced defect

The existing historical 30% reduction target still failed on the current source. `tests/journey-playback-pacing.test.ts` passed 8/9; its second captured material plan takes 8275.29605327143 ms against the unchanged historical ceiling of 6870.70723729 ms. The frozen original measurement is 9815.29605327143 ms. `playback-baseline.log` retains the failure.

The exact accepted plan detaches the spare cord into the satchel, lets the sluice spring closed, turns it open, collects the loose bracing spar and supports the sluice. All eight existing beats are meaningful physical frames. The extra dwell is in two successful material-use notices, each lasting 1800 ms:

| Index | Receipt | Before duration, ms |
| --- | --- | --- |
| 0 | Cord returned to satchel | 1200 |
| 1 | Sluice springs closed | 1200 |
| 2 | Actual cord detachment (`notice`, `tool`, `detach`) | 1800 |
| 3 | Sluice reopened | 1200 |
| 4 | Checked approach to spar | 287.6480266357149 |
| 5 | Actual spar collected | 500 |
| 6 | Checked approach to sluice | 287.6480266357149 |
| 7 | Actual spar support (`notice`, `tool`, `brace`) | 1800 |

## Narrow repair boundary

Reduce the dwell to 1000 ms only for an accepted `notice` carrying `tool` interaction evidence, a `brace`, `connect` or `detach` gesture, and non-empty snapshots of real materials. Keep all beats, routes, physical and room frames, receipts and final actor positions. Do not shorten dialogue, interruption, injury, refusal, report, crafting, repairing, reading, person contact, gate opening/closure or other tool gestures.

This produces 6675.29605327143 ms without deleting any frame: 19.33% less than the starting current sequence and 31.99% below the frozen original sequence. The old target is met by changing real presentation time, not its expectation.

## Independent regression evidence

The distinct `tests/journey-playback-routine-tools.test.ts` retains the entire pre-fix staged-turn SHA-256 `bc1afe165a9722549067887599b2b0dcb5e79e666627990c01702f178ef10fd6`, the historical resulting-world hash and unchanged raw save. Its pre-fix run passes the real refused attempt and fails both timing cases (1/3); see `playback-routine-before.log`. The full actual baseline sequence and metadata are in `playback-beats-before.log`.

Browser/provider test boundaries remain separate: elapsed normal-motion browser time must be checked after the fix; a unit sum does not prove human engagement, audible speech timing, physical iPhone or a real model response.
