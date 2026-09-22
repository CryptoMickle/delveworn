# Tilly: streamed Marin conversation

The user approved applying the chosen playful Marin voice with a small pitch lift, faster delivery and shorter pauses, while improving responsiveness.

## Published behavior

- Optional, always reachable speech bubble on the current four-room journey and its separate learning route. Microphone starts only on an explicit press. Send transcribes the clip and considers the idea; ordinary dictation still produces editable text without submitting it.
- Brief spoken plan, caption and explicit confirmation. Assumptions/full outcomes remain accessible. Combat, ongoing retaliation, promises (including a promise the attempt would break), pending reports and truncated interpretations require the full review before execution. The deterministic engine alone produces results; no spoken proposal changes the save.
- Actual outcomes appear by the room and are read from verified engine changes. Item movement updates the same scene. A lost journey is prioritized over a successful individual action.
- Stop/close, typing, walking, navigation, hidden page, storage conflict and unmount cancel the appropriate recording, request and/or audio. No automatic microphone restart.
- Streaming PCM starts playback without waiting for the whole file. Fixed Marin style, one-semitone Web Audio pitch lift; synthesis speed is 1.08 / pitch ratio, for a nominal 8% overall tempo increase. Ten-ms RMS frames shorten quiet gaps to 80/180ms while retaining quiet word edges. Generated delivery varies; this is not bit-identical to the earlier manually edited audition.
- Same-origin, fixed provider/model, bounded input/output/deadline, no-store response and existing feature flags retained. MP3 clients still work. Voice/transcription get separate bounded per-address allowances, all retaining the existing shared 300 provider calls/hour ceiling.
- Existing save formats, histories and production expedition are untouched. Tests use isolated browser contexts and practice data.

## Checks

60 relevant engine/API/audio/rate-limit tests passed; six focused audio/copy tests passed after the final natural-language result polish. TypeScript, ESLint, production build and diff checks passed. 38 Chromium/WebKit browser checks cover recording, real browser encoding with synthetic audio, early streamed playback, interruption, late replies, permission denial, typing fallback, confirmations, save isolation, combat, mobile widths 320–430px, enlarged text and landscape. Selected screenshots are retained here. Browser microphone/provider responses are simulated in this suite; live provider measurements are recorded separately.

WebKit emulation is not a physical iPhone microphone/speaker test. Voice remains a tap/record/send exchange, not open-mic duplex conversation. Network gaps can still delay speech; a failed voice request leaves captions and controls usable.

Official API references checked 23 September 2026:
- https://developers.openai.com/api/docs/guides/text-to-speech
- https://developers.openai.com/api/reference/resources/audio/subresources/speech/methods/create

## Live deployment and provider evidence

Source `05218c3`, Ready deployment `dpl_E9WhaztQWhXVbPHsCr54dWm7oaqu`:
https://delveworn-2uodqjkp0-crypto-mickle.vercel.app, promoted to https://delveworn.app.

The protected deployment returned genuine PCM, HTTP 200, 291,784 bytes. First byte 1,869ms; complete 2,667ms. Pause-processed, pitched sample length approximately 4.95s; decoded audio and nonzero peak verified. `tilly-live-style.mp3` renders this reference; actual gameplay applies the same pause logic and pitch in Web Audio.

On the public domain, a synthetic 1.38s system-voice recording said “Pick up the brass bell.” Actual OpenAI transcription matched. It took 917ms to transcribe, 3,623ms to interpret into an engine-validated plan, and 882ms more to receive processed playable samples: **5,422ms from upload start to first playable samples**, before browser playback scheduling. The plan arrived in 39 audio chunks; first byte 881ms, complete 1,698ms. A separate isolated deterministic resolution then produced “Brass bell → your satchel”; Tilly read the natural equivalent. Outcome audio first playable samples 1,490ms, complete 2,234ms, 23 chunks. These are one-run observations, not latency guarantees or measurements on a physical iPhone. No browser saves were read or written by the live probe.

Four additional browser checks passed on production (Chromium and iPhone WebKit), using simulated microphone/provider replies to verify real deployed UI, Web Audio, confirmation, keyboard-free use, text alternative and save isolation. Production screenshots show the bell removed from the table after the confirmed attempt and the natural spoken caption. No physical iPhone listening/recording test was performed.

The audit-only command was corrected to use an async main function for this repo’s CommonJS test runtime after its first invocation stopped before sending any request. Product code was unchanged. `public-conversation.json` and `public-browser-tests.log` contain the completed evidence.


## Final consequence wording refinement

A final code review found the generic detail notice could describe a combat plan as a promise/report, and an ordinary action during an existing fight could omit retaliation from the short speech. The notice now names the actual issue (health, promise terms/breach, report timing or abbreviated interpretation). Such plans direct the player to the complete review. Pure tests cover retaliation during an ordinary pickup; browser tests verify the health notice and confirmation. This changes presentation only, not the engine or saves.

Final source `e17faaf`, Ready deployment `dpl_ESdDxdyQvbDs9YQ8vvPMsNZ2FNWi` at https://delveworn-864velenj-crypto-mickle.vercel.app, promoted to delveworn.app. Staged learning route returned HTTP 200. Speech synthesis, streaming and rate limits are identical to the live-measured version; the follow-up refines consequence summaries and the audit script. Six focused unit tests and four additional local Chromium/WebKit checks passed for the refinement, with a fresh production build.

Final public checks: **4/4 passed** on the final deployment in Chromium and iPhone WebKit, covering streamed proposal/result playback and the correct combat consequence notice. See `final-public-tests.log`.
