# Free walking — 22 September 2026

Published source: `701ce88` — Allow free floor walking with saved positions and obstacle routing.

Production deployment: `dpl_GGBTDhh54bx9BqC2HWEeHQNkJ3CJ`

Deployment URL: https://delveworn-1aa0yjaax-crypto-mickle.vercel.app

Live: https://delveworn.app/living-dungeon and https://delveworn.app/living-dungeon/learn

## Behaviour

- Tap clear floor to walk with Tilly. Route around workbench, people and objects; keep inspection on object taps. Arrow keys/WASD work when the floor has focus.
- Walking spends no turn and makes no AI request. Reports, fire, rescue, agreements, exit conditions and room travel remain actions with their existing rules.
- Save the exact position and pass it to the next AI request. Moving cancels a pending response or stale plan without discarding the player's draft.
- Existing v1 saves still load unchanged. Walking produces a v2 journal in the same storage key, coalescing consecutive walks. Historical coordinates do not depend on future visual obstacle changes.
- Reduced motion skips the travel animation; touch scrolling and drags do not move the player.
- The older `/living-dungeon/tutorial` has its own existing movement implementation and was not changed.

## Verification

- 28 engine and endpoint tests passed (`unit.log`), including old-save compatibility, finite coordinates, blocked positions, all four room routes, no time/report effects, AI position context and save immutability.
- TypeScript and targeted ESLint passed. Production build completed READY.
- Browser regression pass: 77/78 passed initially. The remaining test clicked an offscreen floor on desktop; its helper now scrolls the room into view. All eight walking cases passed in the final run on desktop Chromium and small iPhone WebKit (`walking-final.log`). Together the runs cover 78 distinct browser cases, including existing journey, mobile/dictation and placement cases. This is not a claim of one clean 78-case run.
- Authenticated preview returned HTTP 200 before promotion. `promotion.log` records successful activation of the exact deployment above.
- Public checks passed on desktop Chromium and iPhone 13 WebKit with a native touchscreen tap (`public-check.json`). Both stayed on turn 0, saved/restored the actual point, retained Gary inspection and made zero AI requests with no page errors.
- The public reload assertion initially rounded the expected x coordinate to 74, whereas the real touch coordinate was 73.97. The assertion now compares both rendered coordinates to the exact saved point. The corrected public run passed on both devices.
- Public desktop/iPhone screenshots and the behind-workbench local screenshot were visually inspected.

All checks used separate browser contexts and isolated practice saves. The user's production expedition was not opened or modified. No paid AI call was needed for walking; the endpoint test verifies supplied coordinates through the existing mock provider.
