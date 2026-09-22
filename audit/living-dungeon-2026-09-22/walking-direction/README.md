# Walking direction — 22 September 2026

Source: `b6cee4a`.

## Fixed

The journey previously chose north/south once from the route endpoint and never mirrored the adventurer when moving left. The adventurer now uses Delveworn's existing horizontal and vertical direction rules for every route segment. Horizontal movement retains the last vertical orientation; vertical movement retains the last horizontal facing. Only the player's artwork is mirrored, leaving labels and Tilly unaffected.

The current segment is read from the actual Web Animation clock, so heading follows detours, pauses and resumed frames. The direction loop stops on arrival, cancellation, room/turn changes or disabled walking. The last segment's facing remains at rest. Reduced motion applies the final direction immediately. No game rules, saved state or AI provider changed.

## Verification

- TypeScript, targeted ESLint and diff checks passed.
- All eight existing walking browser cases passed on desktop Chromium and small iPhone WebKit (`browser.log`).
- `check-direction.cjs` verifies six actual routes on desktop and iPhone: both directions around the workbench (including a north-to-south turn), down, right, left and up. It seeks each movement segment, checks the rendered orientation and mirror matrix, checks unmirrored labels, arrival and reduced motion. iPhone uses native touchscreen taps.
- Local checks passed (`local-check.json`). Desktop and iPhone screenshots were inspected, including left-facing movement in both vertical orientations.
- Initial check-script corrections: labels are positioned with a translation, so the check now verifies positive horizontal scale rather than requiring no transform; the first rightward keyboard step reaches the walkable edge of the bench, while the second step is blocked. These were incorrect verification expectations, not product failures.
- All work used isolated practice contexts, never the user's expedition. No AI calls were made.

## Published

Deployment `dpl_884qCCgs65H6eENsotqnvU6ry5zH` completed READY. URL: https://delveworn-8kuy5gzn9-crypto-mickle.vercel.app . Authenticated preview returned HTTP 200 before successful promotion to https://delveworn.app (see `promotion.log`).

All six directional routes passed again on the public site in desktop Chromium and iPhone WebKit, including per-segment headings, left/right mirroring, stationary-axis preservation, arrival and reduced motion. No page errors or AI requests (`public-check.json`). The published iPhone left/south screenshot was visually inspected.
