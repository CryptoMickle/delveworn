# Reading pauses an approved plan

Code 156e1d3. Figure selection, inspection selection and Rook/Traces tabs now pause autoplay. The overlapping-figure chooser pauses immediately when opened, without preselecting an ambiguous figure. The active-plan label distinguishes PLAN PAUSED from PLAN IN MOTION. Explicit continuation retains the exact approved plan; no engine/save/schema change.

## Evidence

Before the fix, the new figure-reading test failed: saved revision advanced from2 to4 with two new step commands during1.2 seconds of reading. This is preserved under before/ and before.log.

After the fix, all ten browser checks passed: figure click, object selector, Rook tab, Traces tab and overlapping-figure chooser on desktop Chromium and small-iPhone WebKit. Each verifies byte-identical stored journal during a reading interval longer than two auto-turn timers, identical plan id, explicit continuation, and exactly ten total approved WAIT steps with no extra inspection commands. The overlap fixture uses real saved actions to put Gary and the player in the same cell.

TypeScript, ESLint and diff checks passed. Desktop and iPhone paused-guide screenshots visually reviewed. No engine changes, so no redundant full unit-suite replay or AI calls.

## Production

Ready dpl_Br3Ek5kpTwgmBCW9pXxWsCj5kpEa, https://delveworn-3dew868d3-crypto-mickle.vercel.app, delveworn.app alias verified. Read-only original journey remains Milo free, dark turn13, health40/40, energy14, potions3, trust5. No actions taken.

Remaining related surfaces to inspect: sightline lens, opening the object selector before choosing, and the report-evidence disclosure. These are not claimed fixed here.
