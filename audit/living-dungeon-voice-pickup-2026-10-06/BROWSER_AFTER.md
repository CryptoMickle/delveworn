# Pickup narration browser verification — 6 October 2026

The focused new spec contains seven cases run in two fresh browser projects: desktop Chromium and small-iPhone WebKit. The original baseline had five cases per project; the deadline and preparation-pause cases were added afterwards to check the new behavior. **Before: 8/10 pass, with the delayed-overlap failure reproduced in both browsers. After: 14/14 pass (2.5 minutes).** These are different suite sizes, not 24 unique cases.

The after run uses the locally rebuilt production server supplied by the parent agent, through temporary loopback HTTPS. The synthetic seed has chained Milo and two remaining loose objects. The eligibility refinement allowing existing free-Milo following walks was reviewed separately after this build; this fixture does not exercise that refinement.

## Browser clocks

Times are measured after the explicit spoken-send click, in milliseconds. “First sound” is the browser-timer observation at scheduled non-silent PCM onset in Tilly's identified audio context.

| Browser | Mocked PCM preparation | First sound | Collection finished | Speech observed during room action |
| --- | ---: | ---: | ---: | --- |
| desktop-chromium | 0 ms | 280.8 ms | 3294.5 ms | True |
| desktop-chromium | 5000 ms | 5256.8 ms | 8216.2 ms | True |
| small-iphone-webkit | 0 ms | 428.0 ms | 3463.0 ms | True |
| small-iphone-webkit | 5000 ms | 5263.0 ms | 8287.0 ms | True |

The speech request remains immediate after the single save commit. With five-second PCM preparation, the original baseline completed collection before speech arrived. The corrected playback waits on its initial approach until actual audio scheduling; the same two genuine pickup frames then complete in their original order. No faster provider response or altered Marin model is claimed.

## Preserved behavior

- Both overlap cases retain exactly “Water jug is now in your satchel. Brass bell is now in your satchel.” and jug-before-bell transfer frames. The world advances turn 3 to turn 5; Gary keeps his held key.
- Every case sends one planner request and one speech request, and commits one resolved action. Three unrelated saved-game keys remain unchanged.
- Manual room Pause leaves the current frame fixed while separately playing speech continues. Explicit Stop voice stops its source. Done and Replay never request another narration or change the committed save.
- Cancelling during five-second preparation aborts the pending request, releases the initial hold, completes the resolved collection and produces no late audio after the old arrival time.
- A 503 response leaves the receipt readable and lets collection finish; no hidden retry or extra action occurs.
- A manual Pause during preparation survives the first real audio scheduling: the same first-frame kind and text remain visible, playback remains unfinished, and only the player's Play advances the room. Replay leaves speech and save counts unchanged.

## Startup deadline

The additional deadline case delays PCM for eleven seconds. Speech aborts at the bounded ten-second startup limit, shows the readable error “Tilly’s voice took too long to start.”, and lets the resolved room animation finish. Both captures extend beyond the original eleven-second arrival and have zero speech sources.
- desktop-chromium: abort 10211.7 ms after send (10003.7 ms after request); room finished 13255.6 ms after send; no sources.
- small-iphone-webkit: abort 10191.0 ms after send (10002.0 ms after request); room finished 13267.0 ms after send; no sources.

## Evidence and limits

`browser-after.log` records the 14 passing cases. `browser-after/` retains every clock JSON and screenshot; `lint-spec-after.log` is clean. The original failed assertions and traces remain under `browser-before/`. No hard overlap requirement was weakened.

The WebKit completed-collection screenshot and desktop deadline/readback screenshot were visually inspected: the room finishes with the empty workbench, the actual satchel receipt remains visible, and the timeout error and Listen recovery are readable. The automated manual-pause assertion proves the initial preparation state; this run's screenshots are end-state captures.

All microphone/recording, transcription, planner and PCM responses are mocked. Game ambience and sound effects stay enabled; the speech probe identifies Tilly's context via its existing one-sample mono 24 kHz unlock. This is browser DOM/audio scheduling evidence. Physical iPhone, actual microphone, acoustic playback, real Marin provider latency and VoiceOver remain unperformed.
