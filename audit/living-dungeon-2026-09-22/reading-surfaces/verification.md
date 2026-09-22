# Reading surfaces and return to a paused plan

Code 916fbbe. Sightline button/L shortcut, inspection menu focus/pointer opening and report disclosure opening now pause playback. Rook/Traces offer Back to my paused plan, returning focus without execution. No engine/save/schema/AI changes.

Before the fix the lens test demonstrated journal advancement during reading (before.log and trace). Initial implementation passed ten checks but failed both keyboard cases because the existing plan-panel shortcut guard blocked L. This was corrected; verified.log records all twelve final checks passing on desktop Chromium and small-iPhone WebKit. Cases: Rook, Traces, lens, L key, menu focus, report disclosure. Each verifies byte-identical stored journal for 1.2 seconds, same plan identity, explicit continuation and exactly ten approved WAIT steps. Return navigation also leaves the journal unchanged.

TypeScript, changed-file ESLint and git diff checks passed. Return-button screenshots reviewed on desktop and iPhone. Existing engine and AI contracts unchanged; no new provider requests required.

Production: Ready dpl_AAu538E2GP9piDhJ6Gs7NPNtPsCS, https://delveworn-hy5asx5sy-crypto-mickle.vercel.app, delveworn.app alias verified. Read-only production DOM records original Milo-free dark turn13, health40/40, energy14. No game actions or browser-storage mutations performed there.

Next source finding, not yet reproduced: global movement handler still accepts arrows/WASD on some reading controls outside the protected plan/help/input areas. Verify in an isolated immediate-action round before a narrowly scoped correction.
