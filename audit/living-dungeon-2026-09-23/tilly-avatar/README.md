# Tilly voice portrait

The user asked to replace the opened voice box with a round close-up of Tilly and simple listening/reply animations.

- The expanded conversation now floats over the room as a circular existing Tilly portrait, a soft vignette and compact controls. No bordered chat panel or default wall of text.
- Tap the portrait to record, tap again to send. During pending requests it cancels; during speech it stops playback. The close control always stops the conversation.
- Actual recording, transcription/interpretation and playback states drive different rings, a gentle portrait tilt/bob and speaking bars. These are lightweight CSS animations, not facial rigging or phoneme lip sync. Reduced-motion preferences disable them.
- The chosen Marin audio profile and provider pipeline are unchanged.
- Read reply is optional; errors expose the readable fallback. Important combat/promise/report warnings remain visible and still require full review. No game action executes without confirmation. Privacy disclosure remains available before the first recording.
- Keyboard focus enters the portrait, Escape works even after Safari blurs a tapped button, and closing restores the launcher's focus.

Checks: TypeScript, ESLint, production build and diff checks passed. Final complete voice suite: 18/18 Chromium and iPhone WebKit checks passed. Covers explicit microphone consent, listening/speaking state transitions, actual streamed Web Audio with simulated provider, confirmation/save isolation, cancellation and late replies, denied permission, audio failure, optional text, 320px mobile, landscape scroll access, keyboard focus and reduced motion. Saved screenshots inspected. Extremely short landscape screens use a bounded scroll area for additional text/controls, with close remaining visible.

No physical iPhone microphone test, real AI call, or access to the user's saved production expedition was required for this presentation change.

Published source `6868b4e`: Ready deployment `dpl_aCXXL1xHpXXKX2KY5foqxMVMaBeo`, https://delveworn-69nyep8zk-crypto-mickle.vercel.app. Staged learning page returned HTTP 200, then promoted to https://delveworn.app. **10/10 production browser checks passed** in Chromium and iPhone WebKit for streamed speech/confirmation, narrow/landscape layout, readable audio failure, combat review and Escape/reduced motion. These production checks use isolated practice data and simulated provider replies. Public screenshots retained and inspected.
