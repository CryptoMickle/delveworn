# Tilly voice assessment — 22 September 2026

The user requests an always-available speech bubble, spoken conversation with a pleasant female voice, and visible outcomes in the room. This stage assesses the voice before implementing the interaction.

## Verified

- Existing journey input uses a bounded MediaRecorder upload and OpenAI transcription. No speech output is implemented yet.
- Official OpenAI speech documentation supports prompted tone, pace and emotional delivery with gpt-4o-mini-tts, streamed audio and Norwegian. Voices are optimized for English. OpenAI recommends Marin or Cedar for best quality.
- Marin, Coral and Shimmer are audition candidates for the requested Tilly character. Marin is the first technical candidate; no subjective sound ranking has been established by listening.
- `frontend/scripts/tilly-voice-audition.mjs` prepares three identical English samples and a Norwegian Marin sample, using the existing local project configuration without printing credentials. It records request timing only for successful samples.
- The first speech request returned HTTP401, `missing_scope`. The currently available local key cannot perform this speech request. No audio was generated, no latency/quality measurement was obtained, and no further voice requests were made.
- No game endpoint, production configuration or player save changed. Speech access must be enabled through an appropriate project key before auditioning actual audio.

## Proposed character direction

Adult feminine delivery; warm, clear, relaxed and subtly playful. Moderate pace, short pauses and even volume. Avoid shrillness, exaggerated fairy acting or a breathy whisper. Use brief lines during play, longer answers only when asked. Compare on an iPhone speaker and headphones, including the pronunciation of Tilly, Gary and Milo.

Audition sentence: “Easy now. Gary is watching the gate. Try ringing the bell while I keep an eye on him. That might give you an opening to reach Milo. Shall we try?” This is a voice sample, not an executed action or a promise of a particular outcome.

## Interaction direction after voice selection

1. A stable, reachable Tilly bubble remains with the room. Tap to talk; clear listening/thinking/speaking states. Tap again to stop or interrupt. No keyboard or large panel required.
2. Spoken input feeds the existing validated action engine. In an explicitly selected direct-play voice mode, clear action commands can resolve without opening the long probability preview. Ambiguous intent gets a short spoken clarification. The existing review/text modes remain available.
3. Movement, striking, distraction, surrender, health changes and opened gates need visible room reactions. Spoken outcome text must derive from the resolved state, never present the proposed success branch as fact.
4. Tilly answers in one or two natural sentences. Exact odds and detailed logs remain available on demand. Voice and captions can be muted/enabled independently.
5. First integration can reuse transcription → existing game interpretation → generated speech. Measure actual end-to-end delay and iPhone playback before deciding whether to move to a persistent Realtime connection. Realtime supports audio interruption and tool-driven conversations, but is not necessary just to audition voices.

Sources accessed:
- https://developers.openai.com/api/docs/guides/text-to-speech
- https://developers.openai.com/api/docs/guides/realtime-conversations

## Speech API preparation

- Implemented `POST /api/living-dungeon/speak`, returning MP3 for a short Tilly reply. This is speech infrastructure; the persistent conversational bubble is still a separate client integration.
- Supports Marin (default), Coral and Shimmer. Fixed character delivery instructions cannot be overridden by the client. Maximum 600 text characters, 4 KB request and 1 MB audio response; upload and provider deadlines; browser cancellation propagates upstream.
- Requires same-origin requests, existing durable AI rate authorization, `LIVING_DUNGEON_AI_ENABLED=true`, and the separate opt-in `LIVING_DUNGEON_VOICE_ENABLED=true`. Credentials stay on the server. An optional `OPENAI_VOICE_API_KEY` overrides the existing key for speech only.
- Does not accept expedition saves and does not change game state. Errors preserve text as the fallback and never expose raw provider errors or credentials.
- Ten focused speech/dictation tests pass; TypeScript, targeted ESLint and the production build pass. `tests.log` and `build.log` record the results. The initial sandboxed build stalled; rerunning with local process permission completed successfully.
- `frontend/scripts/tilly-voice-api-smoke.mjs <site origin>` tests one fixed, non-player introduction against the application endpoint and writes audio plus timing evidence. It does not enable voice or change configuration.
- OpenAI dashboard inspection found that the existing configured key matches `vane-local` in project `Vane`. Its Text-to-speech permission is `None`, while Responses is `Write`. Only the speech permission needs to change. No credential was revealed or replaced.
- An explicit confirmation to change Text-to-speech to Write is pending. No permission, production configuration or deployment has been changed at this point.
