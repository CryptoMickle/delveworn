# Historical Rook room quote

Code: 056d600. The historical authored subtitle was protected by worldText's quoted-maneuver preservation. A dedicated roomSubtitle presentation helper now matches that one full authored quote. Generic quoted text remains protected, including the exact same words if used as a maneuver name. Saves, journal records, historical engines and authored room definitions are untouched.

## Checks

- 17 cast, campaign and migration unit tests passed, including historical state SHA fixtures.
- Two browser cases passed on desktop Chromium and small-iPhone WebKit. They hydrate a genuine v3 envelope, confirm the corrected visible quote, and verify the stored bytes remain identical before and after reload.
- The first browser test attempt had an invalid historical storage import; corrected to explicit versioned envelope/checksum construction, then both passed.
- TypeScript, ESLint and git diff checks passed.
- Small-iPhone screenshot reviewed: readable quote, no horizontal overflow, board and controls intact.
- No AI calls needed for this display-only change.

## Production

Ready dpl_BWv4xSYm2H3J1psVdfpGLq5aaHf3, https://delveworn-hu8e0vn2r-crypto-mickle.vercel.app, delveworn.app alias confirmed.
Read-only verification shows the corrected quote in the user's existing original expedition. Chamber1, dark turn13, Milo free, health40/40, Rook energy14, potions3, trust5. No actions taken. See production-snapshot.txt.
