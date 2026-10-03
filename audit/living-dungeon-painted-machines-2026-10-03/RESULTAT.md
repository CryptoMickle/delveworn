# AB — materials, machinery and creative play

Implemented 3 October 2026. Publication status is recorded in the final AB entry of `LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md`.

- 42 painted alpha WebP assets; 2,780,880 bytes in total. All have genuine transparent margins and a maximum edge of 640 pixels. Exact source paths, final prompts and runtime dimensions: `asset-prompts.json`.
- Shared art in the room, inspection and transfer. Player names and material/function choices preserved. Fixed-machine status labels remain visible on phones.
- Pure presentation change: no engine, journal, collision, route, model, Marin, quota or storage migration changes.
- Six English real AI requests in one fresh, synthetic expedition: repair and power waterworks; reclaim cord and use timber instead; make the named heat protector Cinder paw; recover the forge patch; open emergency routes and stop machinery; change mind and restart it. One internal model correction. Seven provider calls in total, no TTS.
- Complete successful expedition: 46 turns, nine visited rooms, 24/24 health, three promises/loans kept, actual final escape after returning through the Foundry. Controlled successful rolls and deliberate preparation; this does not measure human difficulty, success rate or playtime. `playthrough-result.json` contains the counters.
- Captured real responses and saves: `frontend/tests/fixtures/creative-materials-live.json`. Replay starts from the same fresh run and verifies every captured checkpoint, construction/material continuity and exact reload. No user save was read or modified.

## Automated checks

36 distinct unit/historical checks passed: seven existing construction-art cases, six machine/material cases, one full captured-AI replay, 22 historical world/save checks. Types, targeted lint and diff checks passed. All 14 selected local browser cases passed across desktop Chromium and small iPhone WebKit (13 in the combined run; the mobile lure case passed after updating its test to use the existing overlap chooser, with desktop reconfirmed). Production build completed in Vercel in 37 seconds; protected game and pump-image endpoints returned HTTP 200. Source commit `ebc3add`, deployment `dpl_9BdX6PGxBVWcbFjwyjocf2gxnu8p`, candidate `https://delveworn-d5zzxmq8t-crypto-mickle.vercel.app`. Promoted to delveworn.app. All 14 public browser cases passed on delveworn.app: desktop Chromium and simulated small iPhone WebKit. They check construction, placement, damage, actual machine states and visible labels, inspection including the existing overlap chooser, unchanged save prefixes, exact reload, preserved separate synthetic save slots and no horizontal overflow. Captured AI responses are replayed; no additional paid model or speech calls. Public room/inspection screenshots have been visually inspected and five are retained beside this report. A deployment-scoped error-log query after promotion returned zero records in its 15-minute window; this does not establish end-user audio or other deployments as error-free.

Early checks caught an incorrectly placed scene attribute; fixed before release. A rerun using a terminating old dev server failed with connection errors; final isolated testing uses its own port. The local production HTTP server also exposed Safari's enforcement of production upgrade-insecure-requests (assets upgraded to nonexistent local HTTPS); this was a test-host mismatch, with no change to production security headers. Machine and mobile lure inspection tests originally attempted to click directly through an overlapping player; they now perform an actual screen tap and chooses the machine using the existing overlapping-target chooser. No force-click or fabricated world position is used.

## Remaining human verification

Physical iPhone, microphone, audible TTS, VoiceOver and five first-time players are untested. No claim of 30–60 minute human playtime or validated overall balance. Those remaining human checks do not justify guessing new balance values from one successful synthetic route.


## Delivery status

The material/construction art and machinery-state passes are published. The automated and real-AI portion of the creative playtest is complete. Human difficulty, playtime and accessibility acceptance remain explicitly unverified. No additional room expansion or balance guess was added. See `release.json` for the published source/deployment and `public-browser.log` for all 14 public cases.
