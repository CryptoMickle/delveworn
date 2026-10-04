# FL09 local voice foundation — 2026-10-04

## Checked

- 13 unit tests pass: local PCM segmentation, first-syllable pre-roll, two-second intra-sentence pause, no silence uploads, 55-second cap without partial submission, local commands and creative-language fallback, stale transcription rejection, microphone teardown, explicit retry, rate-limit delay and additional transcript echo guard.
- 15 browser cases pass: five scenarios each on desktop Chromium, Android Chromium and small-iPhone WebKit. The twenty-utterance case was then updated to include an explicit promises-journal command and rechecked successfully on all three projects (3 additional passing executions).
- Twenty controlled English utterances traverse Watch Room and Kevin’s Stores after one initial Start voice play click, with inspection, inventory, active promises, reading controls, walking, interruption, introduction, conversation, handover, readback repeat, travel and ending voice mode. No further clicks.
- A new utterance interrupts pending planning before its transcript is ready; its delayed earlier result cannot commit.
- Speech onset stops scheduled audio; readback repeat and Stop do not reapply a completed action.
- A failed plan is retried once by voice without spending a turn on the failure. Four unrelated legacy/branch save slots remain byte-for-byte unchanged.
- The actual shipped AudioWorklet module loads under the app CSP in all three browser projects. A generated local oscillator reaches the PCM capture; the worklet output stays silent. No microphone is used in this check.
- Scoped ESLint and TypeScript passed, including the separately authored live transport runner. The live runner has not been executed by this agent.

Commands:

```sh
node --import tsx --test tests/journey-handsfree.test.ts
./node_modules/.bin/playwright test tests/e2e/journey-handsfree-flow.spec.ts --project=desktop-chromium --project=android-chromium --project=small-iphone-webkit --output=/tmp/living-handsfree-browser-tests-final
```

## Limits

The browser gameplay tests inject local PCM and stub transcription/planning plus synthetic playback PCM. They prove software control flow, not real speech recognition or listening quality. The separate real-worklet test proves local capture transport only. No paid provider calls occurred.

Physical iPhone, actual microphone, real speaker echo cancellation, background speech rejection, audible Marin, acoustic interruption delay, VoiceOver and human immersion are untested. An echoCancellation setting plus a transcript similarity filter is not evidence that speaker echo is reliably eliminated. When the browser does not confirm echoCancellation, input pauses during output and this is surfaced explicitly. Such fallback is not fully hands-free interruptibility.

The 2.4-second endpoint silence preserves a tested two-second thinking pause but adds latency; it is not a semantic completion detector. The actual comfort/false-trigger tradeoff needs physical testing.

## Visual observations

The original narrow-WebKit layout collapsed because room CSS lost to existing button styles. The root agent corrected it. Final artifacts here show room painting at least 80% of narrow viewport width and readable action controls. The remaining scene condition strip was partly clipped in the captured layout while the critical result remained readable in the separate readout; root was notified for final layout cleanup.

The earlier failed Android run coincided with a recorded Fast Refresh remount during active development. The complete stable rerun passed all 15 cases.

## Zoom regression

Independent review found that transformed bounding rectangles were mixed with unscaled CSS positions. `scene.tsx` now uses the unscaled room dimensions for walking feet and walking sprite width. The focused camera-zoom regression passed on desktop Chromium, Android Chromium and small-iPhone WebKit (3/3): zoom to 2x, walk, change direction mid-walk, stop on speech onset, persist actual visible feet, preserve zero-turn navigation and unrelated saves. No microphone or paid request was used.
