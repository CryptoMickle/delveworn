# Independent pickup narration review — 6 October 2026

No blocking source finding in the reviewed five-file change. Review used the React best-practices checklist and read the installed Next.js Playwright guidance. Production source was read only by this reviewer.

## Synchronization and ownership

- `client.tsx` commits the resolved action once and requests one existing spoken receipt immediately. Only a successful, same-room, nonterminal, actual multi-item pickup may hold its initial presentation. The functional release compares the exact staged moment ID, so an older speech session cannot release a newer moment.
- `use-tilly-voice.ts` releases on the first real PCM source successfully scheduled with `source.start`, outside the silent unlock source. Stop, unavailable/no-context audio, stream failure, completion and the bounded 10-second startup timeout settle the current latch. Old sources detach their completion handlers; old session callbacks and timers cannot stop a replacement session.
- `useRoomPlayback` derives its hold from the current moment and initial index/replay state. Its elapsed clock, actor movement, prop CSS and scene sound use the same held state. Explicit manual Pause survives voice readiness. Next/Done bypass the initial wait, and Replay does not execute the engine, save or request speech again. These explicit presentation overrides do not promise continued automatic voice synchronization after a player skips.
- Existing action-queue guards still wait for both active voice and unfinished room playback. Hidden-page/unmount and user interruption preserve their existing cancellation path. Models, Marin settings, quotas, save schema and engine behavior remain unchanged.

## Narrow eligibility verified against real accepted actions

`tests/journey-pickup-narration.test.ts`: 15/15 passed with the actual engine and staged receipts. Positive cases cover three loose items, rescued Milo, and an explicit loan/rescue/follow journal whose collection contains Milo's actual checked approach. Negative cases cover one item, NPC gift, NPC-held theft, construction preparations, dialogue, physical ramp repair, courier delivery, real combat damage, actual room departure, two completed pickups before a failed gate attempt, Milo's material task, and Gary's sound investigation.

Milo's allowance requires a nonempty checked approach route, no interaction metadata, and a following/blocked company frame. It does not admit helper operations, handovers by Milo or another NPC's movement.

Each case preserves the captured before/proposal/resolution/staged JSON exactly while classifying it, checks SHA-256 before/after, preserves the synthetic source journal, and verifies exact restored save state after serialization. Per-case hashes and source snapshot hashes are in `predicate-evidence.json`; the complete output is in `predicate-regression-final.log`.

The initial log is retained. Its four failures were test assumptions: rescued Milo had no explicit following agreement, repair needed a carried hammer, injury is represented by a `damage` beat, and room departure is an arrival notice plus the actual room change. Only this new test file was corrected; production engine behavior and existing fixtures were not changed to fit the predicate.

## Limits

This reviewer ran only the delegated local predicate file. Browser timing/control coverage is owned by the other test agent and root. No paid AI/TTS calls, real player saves, deployment, physical iPhone/microphone, audible voice or VoiceOver checks were performed by this reviewer. Source review proves scheduling ownership, not perceptual voice quality or platform audio permission behavior.
