# Existing continuity probe diagnosis — 6 October 2026

The initial candidate run has 25/26 passing cases. Its one Desktop Chromium failure is the existing `journey-playback-continuity.spec.ts` assertion that the player remains in the walking pose immediately after Pause. Preserve that failure as recorded; it is not a passing candidate run.

The error context and screenshot show a successfully paused **speech** beat (`2/3 · You speak`), `data-character-motion="idle"`, `data-acting="speaking"` and `data-motion-paused="true"`. The player has already arrived beside Gary. Thus the failed test did not capture its intended prerequisite: pausing while the player was still walking. It observed the initial walk, then made four protocol-dependent animation/DOM readbacks before the pointer click; the actual route is approximately 788.588 ms.

The same original Desktop case passed 1/1 on the old public version (`browser-walking-baseline.log`). The old-public failure was **not reproduced**. A passing single baseline run does not resolve a timing-sensitive prerequisite. In the current source this is a non-voice dialogue action, so the new pickup narration hold does not apply; `held` equals the previous `paused` value and the playback key, duration and timer behavior are unchanged for this action. These observations support a missed-phase test race; the controlled candidate retest remains the required verification.

## Test-only correction

Only `frontend/tests/e2e/journey-playback-continuity.spec.ts` changed. A prearmed observer and animation frame probe wait for the actual player approach and walking body, a running unfinished route, and existing non-pending running leg animations. In that same browser task it captures the original native leg animation objects and route/leg clocks, then clicks the actual Pause button through its existing React handler. No engine or playback state, animation phase, timer, save or production source is changed before Pause.

Every previous post-pause walking-art, paused-leg, retained-object, body/leg phase, label position, actor route, speed, save, sentinel and resume assertion remains. The pre-pause observations are included in the existing diagnostic attachment as `controlledPause`. There are no new retries, timeout extensions, sleeps or arbitrary elapsed-time windows. This is a controlled phase-continuity probe, not a physical pointer-input claim; the separate pickup/manual Pause browser cases still use real Playwright pointer clicks.

The reviewer did not rerun tests or alter production code. Root owns the two-browser candidate retest and lint/type checks, then the final full public validation.

## Original evidence SHA-256

- `audit/living-dungeon-voice-pickup-2026-10-06/browser-candidate.log`: `1d8866513023b6837c0608e61d069bca123b06bbffad1a1d2630e939dbbee939`
- `audit/living-dungeon-voice-pickup-2026-10-06/browser-candidate/journey-playback-continuit-0ad30-e-leg-phase-and-actor-route-desktop-chromium/error-context.md`: `c0c1f12e7570a987065dc528efe365c82b37d014cf002d274aab948927669f6d`
- `audit/living-dungeon-voice-pickup-2026-10-06/browser-candidate/journey-playback-continuit-0ad30-e-leg-phase-and-actor-route-desktop-chromium/test-failed-1.png`: `7fb54af76c27f748ff5668c2e38b1c45d1ea9297c8448f9e69b6e33e2a3befd5`
- `audit/living-dungeon-voice-pickup-2026-10-06/browser-walking-baseline.log`: `0af96ee8b7d920d7c082560a39e45697c93e7c5ca064f9f72d6180d57f1d0d85`
