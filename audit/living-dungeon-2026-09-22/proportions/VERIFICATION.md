# Character and object proportions — 22 September 2026

## Change

Gary was displayed almost as large as the player. Transparent margins, generic sprite containers and mobile height overrides made differently shaped characters and small objects inconsistent.

Shared world-height profiles now use the player as a reference: Gary 112/180, Milo 105/180, Kevin 174/180, Witness 180/180, Echo 270/180. Rook remains a small flying companion. Water jugs, bells, braziers, conduits, cover, exits and documents have individual sizes. Original sprite images are retained; tighter SVG viewports exclude empty margins. Feet stay anchored to the floor. Mobile scales with room width instead of independently enlarging characters. Labels and minimum 44px hit areas remain separate from the artwork.

Applied to the main free expedition and learning mode, earlier freeplay, and shared tutorial/classic/room-preview artwork. No engine, AI, save schema or saved expedition changes.

## Local verification

- TypeScript: passed (`types.log`).
- Focused ESLint: passed (`lint.log`), including cleanup after visual checks.
- 32 existing Playwright checks passed across desktop Chromium and small iPhone WebKit (`browser.log`). Covers four-room progression, earlier freeplay, tutorial selection, painted/board rescue parity, zoom, keyboard inspection, cancellation and preservation of original/corrupt/cross-tab saves.
- Actual AI calls were unnecessary: only rendering changed; browser tests use deterministic AI fixtures.
- Visually inspected main room, Kevin, Echo and tutorial selection screenshots, including iPhone. Gary is smaller than the player; Milo is gnome-sized; Kevin is approximately human height; Echo remains larger. Water and bell remain separate, labelled and inspectable. Portrait crops are unchanged.

Representative screenshots: `watch-room-desktop-chromium.png`, `watch-room-small-iphone-webkit.png`, `tutorial-iphone.png`.

## Release

- Source commit: `23b98e1`.
- Production build passed; deployment `dpl_sv5vmNvnckx8xEZS3zZBEZ2vCXzM` reached `READY`.
- Deployment: https://delveworn-h3bvf2822-crypto-mickle.vercel.app
- Promoted successfully to https://delveworn.app (`deployment.log`, `promotion.log`).
- Public-domain visual check completed in a separate in-app browser tab after promotion: the room retains its larger size, Gary and Milo are clearly smaller than the player, Rook and objects are proportionate, and clicking Gary shows his matching portrait. No game action was executed and no user save was reset.
