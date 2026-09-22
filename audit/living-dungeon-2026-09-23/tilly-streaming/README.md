# Tilly: streamed Marin conversation

The user approved applying the chosen playful Marin voice with a small pitch lift, faster delivery and shorter pauses, while improving responsiveness.

## Shipped behavior (publication pending)

- Optional, always reachable speech bubble on the current four-room journey and its separate learning route. Microphone starts only on an explicit press. Send transcribes the clip and considers the idea; ordinary dictation still produces editable text without submitting it.
- Brief spoken plan, caption and explicit confirmation. Assumptions/full outcomes remain accessible. Combat, promises, pending reports and truncated interpretations require the full review before execution. The deterministic engine alone produces results; no spoken proposal changes the save.
- Actual outcomes appear by the room and are read from verified engine changes. Item movement updates the same scene. A lost journey is prioritized over a successful individual action.
- Stop/close, typing, walking, navigation, hidden page, storage conflict and unmount cancel the appropriate recording, request and/or audio. No automatic microphone restart.
- Streaming PCM starts playback without waiting for the whole file. Fixed Marin style, one-semitone Web Audio pitch lift; synthesis speed is 1.08 / pitch ratio, for a nominal 8% overall tempo increase. Ten-ms RMS frames shorten quiet gaps to 80/180ms while retaining quiet word edges. Generated delivery varies; this is not bit-identical to the earlier manually edited audition.
- Same-origin, fixed provider/model, bounded input/output/deadline, no-store response and existing feature flags retained. MP3 clients still work. Voice/transcription get separate bounded per-address allowances, all retaining the existing shared 300 provider calls/hour ceiling.
- Existing save formats, histories and production expedition are untouched. Tests use isolated browser contexts and practice data.

## Checks

60 relevant engine/API/audio/rate-limit tests passed; five focused audio/copy tests passed after the final natural-language result polish. TypeScript, ESLint, production build and diff checks passed. 38 Chromium/WebKit browser checks cover recording, real browser encoding with synthetic audio, early streamed playback, interruption, late replies, permission denial, typing fallback, confirmations, save isolation, combat, mobile widths 320–430px, enlarged text and landscape. Selected screenshots are retained here. Browser microphone/provider responses are simulated in this suite; live provider measurements are recorded separately.

WebKit emulation is not a physical iPhone microphone/speaker test. Voice remains a tap/record/send exchange, not open-mic duplex conversation. Network gaps can still delay speech; a failed voice request leaves captions and controls usable.

Official API references checked 23 September 2026:
- https://developers.openai.com/api/docs/guides/text-to-speech
- https://developers.openai.com/api/reference/resources/audio/subresources/speech/methods/create
