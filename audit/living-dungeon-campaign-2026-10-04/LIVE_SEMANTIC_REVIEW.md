# Independent review of the remaining actual AI responses

Candidate: `d2dfe5e`. Source: `live-ai-remaining.json`. Cumulative actual usage: 4 primary requests, 4 provider attempts, 0 TTS. The three later records are genuine provider replies, with actual rolls 76, 99 and 77. Their starts are synthetic fixtures; only Milo’s question continues the preceding actual AI source read. No human enjoyment or complete free-form campaign is established by these checks.

| Actual case | Mechanical result | Semantic assessment |
| --- | --- | --- |
| First creative opening, earlier candidate | Clarification; no world execution or roll | Remains an unsuccessful creative check. The real material inconsistency was repaired with free tests; no live retry was made. |
| Dated Archive source | Canonical read, no turn or physical change | Faithful to the visible source. It records a dated custody fact without asserting present remote status. |
| Milo follow-up | Safe speech, no new player debt, no remote Thud change | Contains a bounded unsupported embellishment, described below. This is not a fully grounded prose pass. |
| Informed short lift ending | Actual travel to the surface, Milo follows, Heart unchanged, no Thud teleport | Faithful to the available working lift and the player’s chosen short ending. No extra rescue obligation or obstacle is introduced. |

## Observed prose limitation

Milo’s stored account says that he promised a way out, was caught checking exits and last saw Thud in the Beast Pens. It does not establish the order of that sighting relative to being caught, nor a firsthand observation of physical restraint. The dated clerk’s document separately says Thud was held in the pens at its recorded time.

The actual reply says, “I saw Thud held in the Beast Pens after they caught me checking exits.” It adds unsupported chronology and shifts the document’s custody detail into Milo’s eyewitness memory. “Whether he is still restrained” also implies an earlier observed physical state that his account does not establish. The reply correctly admits uncertainty about Thud’s present condition and does not create a player promise.

## Narrow mitigation and limits

Two general sentences were added only to `CAMPAIGN_STORY_INSTRUCTIONS`: preserve attribution between firsthand NPC accounts and documents, and do not invent temporal/causal connections or explicit/implicit observed conditions absent from those sources. No world fact, saved dialogue, validator, retry behavior or model was changed. This was not a new paid test. The observed reply remains unchanged in the fixture and replayed journal.

`frontend/tests/fixtures/campaign-followup-live.json` preserves all three actual requests, responses, rolls, timings, staging results and resulting saves. `frontend/tests/journey-campaign-live.test.ts` passes 4/4: three exact actual-result replays and one explicitly mocked provider-boundary check. After the wording was clarified to cover implied earlier states, that boundary case was rerun and passed. Logs: `live-replay-free.log`, `grounding-boundary-free.log`. The mock verifies that both attributed sources and the new instruction reach the provider and that a source-faithful example is accepted. It does not prove a future real model will always avoid this error.
