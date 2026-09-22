# Floor coverage and changing destination — 22 September 2026

Source: `999739e`.

## Change

- Floor bounds expanded from x 10–91%, y 35–87% to x 6–94%, y 20–89%, based on feet inside the painted walls. The four backgrounds were visually inspected. Furniture, people and door footprints remain blocked.
- Far-wall characters use modest perspective scaling; their labels move below them to avoid clipping. Characters elsewhere retain the existing proportions.
- Floor clicks and keyboard steps during a walk start a new route at the rendered position, rather than the already-saved destination. Position and current width carry across without a jump. Old animation callbacks and direction-frame updates are detached before replacement.
- Invalid targets preserve the current walk. The moving player does not intercept floor taps, including taps within the transparent sprite rectangle. Stationary inspection and other object inspection remain available.
- The save journal still coalesces consecutive walks into one final position, spends no turn, and calls no AI. Bounds are expanded, so previously valid v1/v2 saves remain valid.

## Checks

- Engine/endpoint suite passed; see `unit.log` for count and results. New checks cover floor edges in all four rooms, old-save immutability, a new route origin, repeated targets and coalesced destinations.
- TypeScript, targeted ESLint and whitespace checks passed. A test-only AnimationEffect type annotation was narrowed to KeyframeEffect for reading browser keyframes.
- 12/12 browser cases passed on desktop Chromium and small iPhone WebKit (`browser-final.log`). Coverage includes native iPhone retargeting, clicks underneath the moving sprite, unchanged width/position at the new route start, keyboard retargeting, invalid-target handling, reloads and the far/back/side floor points. Existing AI cancellation, inspection, reduced motion, turn and report checks also passed.
- Back-wall screenshots were visually inspected on desktop and iPhone; copies are included.
- No user save was opened or changed. All checks use isolated practice contexts or test fixtures.

## Published verification

All 30 engine/endpoint tests passed. Deployment `dpl_634tvSGHGU6DNKVET1HGPfHCxdoo` completed READY and returned HTTP 200 before promotion. URL: https://delveworn-4a1a7rn5l-crypto-mickle.vercel.app . Successful promotion to https://delveworn.app is recorded in `promotion.log`.

The public checks passed on desktop Chromium and iPhone 13 WebKit (`public-check.json`): taps underneath the moving sprite, redirection from the current rendered position and width, keyboard redirection, invalid targets, all four floor-edge samples, reload preservation, zero turns, zero AI requests and no page errors. The public iPhone back-wall screenshot was visually inspected.
