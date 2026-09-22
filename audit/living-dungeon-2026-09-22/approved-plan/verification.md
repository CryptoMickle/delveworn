# Explicit cancellation protects an approved plan

Code 1469db2. Direct non-observation actions now pause and preserve an active approved plan in Act now, matching the existing Plan first behavior. Shared guidance explains Stop and improvise. Inspection remains available. Historical engine act semantics and saves are unchanged.

The before test confirms a focused-floor key silently removed the approved plan and advanced the room to turn1. See before.log and failure snapshot.

Final browser evidence: all eight combinations of keyboard/quick action, paused/running, and desktop Chromium/small-iPhone WebKit pass (final.log). Tests verify identical plan identity, no unintended act commands, unchanged journal during a1.2-second pause, free examination with same plan/turn, and either exact completion of ten WAIT steps or explicit cancellation followed by one legal new act. Four keyboard-reading regressions also passed in verified.log on both screen types. TypeScript, ESLint and diff checks passed; paused-plan screenshots visually reviewed on desktop and iPhone.

Initial quick-action fixtures incorrectly expected Hide to work outside shadow. They were corrected through a real replayable move into shadow. One subsequent test read storage before asynchronous cancellation completed; the test now waits for the rendered saved state. All eight final cases were rerun. An exploratory fixture command omitted runId and failed replay assertions; production code was not changed in response.

Production: Ready dpl_7m2QPTJe6xZkpZBw7RHmB8aTsNZY, https://delveworn-3uzu5ukxw-crypto-mickle.vercel.app, delveworn.app alias confirmed. Read-only original journey remains Milo free, dark turn13, health40/40, energy14. No production game actions performed.
