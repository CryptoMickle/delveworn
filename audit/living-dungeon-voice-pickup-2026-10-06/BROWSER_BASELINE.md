# Pickup narration browser regression — 6 October 2026

Baseline built source: `47b59b7`. Production source was not rebuilt during this run. The new test is `frontend/tests/e2e/journey-voice-pickup-overlap.spec.ts`; no production file was changed by this browser-test task.

## What was reproduced

The existing client requests resolved Tilly speech immediately after committing the action. The delay reported by the user is reproduced when PCM preparation is slower than the animation timeline; it is not evidence of a client rule deliberately waiting for the entire animation.

The synthetic tutorial has a real recorded earlier pickup of rope, cloak and planks. The current spoken request is “Pick up everything still loose in the room.” Its mocked, checked planner result picks up the remaining actual water jug and brass bell. It advances the world from turn 3 to turn 5 and adds one journal entry / one storage commit. Gary's held key is not taken. The actual staged collection has three beats, with calculated 1× duration 2998.408150685864 ms: checked approach, jug transfer, bell transfer.

The recording/microphone, transcription, planner and PCM responses are synthetic. No paid AI/STT/TTS request or real user storage was used. Fresh Chromium and WebKit contexts preserve three unrelated save-key sentinels. The local production build is served through temporary loopback HTTPS, leaving its normal production CSP intact.

## Exact before result

`browser-before.log`: **8/10 pass**, only the two intentionally delayed-PCM overlap cases fail (1.6 minutes).

| Browser | PCM preparation | First browser-observed speech onset after send | Collection finished after send | Result |
| --- | --- | --- | --- | --- |
| Desktop Chromium | 0 ms | 281.2 ms | 3292.4 ms | Overlaps, pass |
| Small-iPhone WebKit | 0 ms | 339 ms | 3372 ms | Overlaps, pass |
| Desktop Chromium | 5000 ms | 5308.8 ms | 3307.2 ms | Entire collection finished before speech, fail |
| Small-iPhone WebKit | 5000 ms | 5367 ms | 3398 ms | Entire collection finished before speech, fail |

In the delayed Chromium case the save occurs at 230.3 ms and the speech request at 231.9 ms, proving the request begins immediately. The sound context is running. The narrated text is exactly “Water jug is now in your satchel. Brass bell is now in your satchel.” Both transfer frames retain that actual jug-then-bell order. No extra speech request, action or commit occurs.

The other eight cases verify normal-motion room pause (without inventing a coupling to voice pause), explicit voice stop, replay with no duplicate TTS or save, cancellation before first sound without leaked late audio, and visible audio-unavailable fallback while the committed collection finishes.

## Measurement boundaries

The probe records scheduled non-silent buffer onset in Tilly's audio context and a browser-timer observation at that onset, alongside DOM room frames. The same context is identified through Tilly's one-sample mono 24kHz unlock; game ambience and sound effects stay active and are not counted as speech. JSON clocks retain both scheduled and timer-observed times. These are browser measurements, not acoustic output, a physical iPhone, real microphone quality or live Marin/provider latency.

The failed expectations are the unchanged requirement that first speech begin before collection finishes and while the room action remains active. All before JSON clocks, screenshots and the two failure traces are retained under `browser-before/`. No failed assertion was weakened.
