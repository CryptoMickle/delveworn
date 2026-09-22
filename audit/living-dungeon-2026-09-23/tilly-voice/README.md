# Tilly: Marin fairy, slightly higher pitch

The user selected the Marin fairy direction and requested a slightly higher pitch. This audition raises the original performance by approximately one semitone, with compensating time stretch to preserve its pacing. It uses the exact same words and delivery, allowing comparison with the original sample. The output decodes cleanly and is 11.054 seconds long, versus 11.064 seconds for the source.

This is an audio edit of the existing sample, not a newly generated TTS performance or an exact-pitch API parameter. The live speech endpoint has not changed. If adopted, the game needs corresponding pitch processing, or a separately auditioned higher-register synthesis instruction; do not claim the current endpoint already produces this edited sound.

Exact processing settings are recorded in `higher-pitch.json`.

## Playful comparison

The user next requested the playful Marin variant with the same slight pitch increase. `tilly-marin-playful-higher.mp3` applies the same approximately one-semitone lift and tempo compensation to the original playful performance. It decodes cleanly, lasting 9.203 seconds versus 9.216 for its source. Exact settings are in `playful-higher-pitch.json`. This remains an audition; no live voice settings changed.

## Slightly faster playful variant

The user requested a slightly quicker delivery. `tilly-marin-playful-higher-faster.mp3` retains the approximately one-semitone lift and increases tempo by 8%. Generated in a single pass from the original playful file to avoid another lossy encoding generation. MP3 format and complete decoding passed; exact settings and duration are in `playful-higher-faster.json`. Live voice settings remain unchanged.

## Shorter pauses

The user then requested shorter gaps inside and between sentences. `tilly-marin-playful-short-pauses.mp3` retains the one-semitone pitch lift and 1.08 speech tempo. Quiet sentence gaps of approximately 0.48–0.69 seconds are shortened to 0.18 seconds; the shorter mid-sentence gap is reduced to 0.08 seconds. Quiet edges around spoken words are retained, with tiny fades at the splice points. The original source is rendered to PCM for editing before a single final MP3 encode. Complete decoding passed; duration is reduced from 8.53 to 6.89 seconds by removing pauses rather than speeding up words further.

`make-playful-short-pauses.py` reproduces the edit, and `playful-short-pauses.json` records each change. These are still audition files, not changes to the live TTS endpoint.

## Responsiveness assessment

The user asked whether these adjustments would make responses much slower. Five isolated local runs of the complete sample-processing script took 228–294 ms, median 257 ms, including process startup, file operations, MP3 encoding and validation. See `processing-timing.json`. No additional provider requests were made. This is a local processing measurement, not a production/iPhone end-to-end latency benchmark.

The current sample editor requires the full clip before processing, and the current production speech endpoint likewise buffers the full provider response. Therefore a comparison against an optimized streamed plain voice must include that buffering delay, not just the measured quarter-second processing cost. The earlier public speech endpoint test took 2,781 ms for its short introduction, excluding game reasoning and microphone transcription. Actual conversation latency remains unmeasured.

Recommendation: retain the preferred voice direction, keep replies brief, and implement bounded incremental pitch/tempo/pause processing with playback before the whole response finishes. OpenAI's speech API supports streamed output; this app's current buffering and sample-processing implementation must change to benefit. Validate first-audio delay, continuous playback and sound quality on iPhone before promising a target. Official source: https://developers.openai.com/api/docs/guides/text-to-speech (checked 23 September 2026).
