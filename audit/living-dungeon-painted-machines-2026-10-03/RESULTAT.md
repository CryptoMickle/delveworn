# AB — materials, machinery and creative play

Implemented 3 October 2026. Publication status is recorded in the final AB entry of `LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md`.

- 42 painted alpha WebP assets; 2,780,880 bytes in total. All have genuine transparent margins and a maximum edge of 640 pixels. Exact source paths, final prompts and runtime dimensions: `asset-prompts.json`.
- Shared art in the room, inspection and transfer. Player names and material/function choices preserved. Fixed-machine status labels remain visible on phones.
- Pure presentation change: no engine, journal, collision, route, model, Marin, quota or storage migration changes.
- Six English real AI requests in one fresh, synthetic expedition: repair and power waterworks; reclaim cord and use timber instead; make the named heat protector Cinder paw; recover the forge patch; open emergency routes and stop machinery; change mind and restart it. One internal model correction. Seven provider calls in total, no TTS.
- Complete successful expedition: 46 turns, nine visited rooms, 24/24 health, three promises/loans kept, actual final escape after returning through the Foundry. Controlled successful rolls and deliberate preparation; this does not measure human difficulty, success rate or playtime. `playthrough-result.json` contains the counters.
- Captured real responses and saves: `frontend/tests/fixtures/creative-materials-live.json`. Replay starts from the same fresh run and verifies every captured checkpoint, construction/material continuity and exact reload. No user save was read or modified.

## Automated checks

36 distinct unit/historical checks passed: seven existing construction-art cases, six machine/material cases, one full captured-AI replay, 22 historical world/save checks. Types, targeted lint and diff checks passed. Browser evidence and publication details are completed after final verification.

Early checks caught an incorrectly placed scene attribute; fixed before release. A rerun using a terminating old dev server failed with connection errors; final isolated testing uses its own port. The local production HTTP server also exposed Safari's enforcement of production upgrade-insecure-requests (assets upgraded to nonexistent local HTTPS); this was a test-host mismatch, with no change to production security headers. A machine-inspection test originally attempted to click directly through an overlapping player; it now performs an actual screen tap and chooses the machine using the existing overlapping-target chooser. No force-click or fabricated world position is used.

## Remaining human verification

Physical iPhone, microphone, audible TTS, VoiceOver and five first-time players are untested. No claim of 30–60 minute human playtime or validated overall balance. Those remaining human checks do not justify guessing new balance values from one successful synthetic route.
