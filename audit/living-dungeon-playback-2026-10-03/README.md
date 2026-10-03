# Living Dungeon LD01 / LD03 technical evidence — 2026-10-03

Local deterministic verification, no paid provider calls. Before measurements were recorded before the playback edits. Existing captured AB proposals are replayed into isolated disposable browser contexts; no user browser storage is accessed. Source fixture: `frontend/tests/fixtures/creative-materials-live.json`. The fixture's old real request/server measurements are retained as historical fields; mocked request timings below do not measure the provider.

## Before / after playback

Seconds at normal motion, 1×. Calculated values sum the scheduled beats. Measured values use the browser clock from first room DOM frame until playback is finished. One observation per action and browser, not medians or percentiles.

| AB action | Calculated before | Calculated after | Calculated reduction | Desktop observed before | Desktop observed after | Observed reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 12.644 | 8.604 | 32.0% | 12.748 | 8.730 | 31.5% |
| 2 | 9.815 | 6.475 | 34.0% | 9.915 | 6.585 | 33.6% |
| 3 | 13.836 | 7.916 | 42.8% | 15.709 | 8.098 | 48.5% |
| 4 | 3.600 | 3.000 | 16.7% | 3.629 | 3.036 | 16.3% |
| 5 | 5.364 | 3.924 | 26.8% | 5.414 | 3.974 | 26.6% |
| 6 | 1.800 | 1.200 | 33.3% | 1.818 | 1.220 | 32.9% |

The first three actions meet the 30% threshold both in scheduled duration (32.0%, 34.0%, 42.8%) and this desktop sample (31.5%, 33.6%, 48.5%). Action 3's before run exceeded its schedule by about 1.87 seconds: the entire 48.5% observed reduction must not be attributed to the change. Mobile WebKit after measurements are present in `after.json`; there is no mobile before sample and no measured mobile reduction claim.

All six captured resulting restored worlds have exactly the same SHA-256 hashes as before. The unit checks also verify that staging leaves input saves and journals unchanged. Replay, Done, and reduced-motion replay leave the committed synthetic save bytes unchanged; the sentinel other save remains untouched.

## Change boundaries

Every physical route and consequential frame remains in order. Ingredient pickups are marked transiently as preparation, and consecutive pickups/player approaches share the visible “Preparing materials” label. No state/save format changes. Walking duration itself is unchanged; only the post-route hold drops from 160 to 40 ms. Pickup holds drop from 1,800 to 500 ms; other transfers and gate open/close holds to 1,200 ms. Speech/interruption reading times and injury/failure/report/craft dwell remain unchanged. Item animation duration follows playback speed and pickup dwell, and pauses with playback.

The action is still committed before playback. Done skips presentation, not consequences. This work makes no change to multi-step cancellation or future queue semantics.

## Full browser clock

All times below are milliseconds since the mocked request starts. `complete-clock.json` has full records. Separate targeted rerun after adding the paint and consequence markers, so these are not the same after samples as the comparison table.

| Reference | Reply parsed | Save written | First room DOM | Paint opportunity | First consequence DOM | Input editable/openable | Playback finished |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| captured action 1 | 56 | 1122 | 1893 | 1918 | 2769 | 1893 | 10633 |
| short conversation | 67 | 140 | 230 | 256 | 1073 | 230 | 8094 |
| report delivery | 74 | 729 | 1207 | 1226 | 1207 | 1207 | 4837 |
| room transition | 58 | 366 | 593 | 627 | 1743 | 593 | 3557 |

“Paint opportunity” is two requestAnimationFrame callbacks after the first room DOM frame, not a camera/display measurement. “First consequence” excludes approaches and preparation labels. “Input editable/openable” is an enabled textarea on desktop or room-action button on mobile; it does not claim that a queued action has executed or that the player has understood the result. The original before capture lacked this input marker because it watched the disabled empty-submit button. That correction does not affect first-frame-to-finished playback comparisons. Human thinking time and audible voice are not measured. Historical provider/server fields must be read separately from these mocked local timings.

## Verification

- Before: 6/6 desktop timing cases passed.
- After: 24/24 cases passed across desktop Chromium and small-iPhone WebKit: six captured actions, conversation, handover, failed attempt, report delivery, room transition, and pause/Next/2×/Done/reduced-motion controls.
- Complete-clock rerun: 4/4 desktop cases passed (captured action 1, conversation, report, room transition).
- Focused units: 67/67 pacing/events/staging/contact/repair/handover; 11/11 NPC-operation; 4/4 interruption. The interruption fixture had stale text already inconsistent with the existing engine HEAD, and was corrected to the engine's existing message.
- Owned-file ESLint passed. TypeScript passed before final integration; root separately reports current integrated TypeScript and lint passed.
- Additional existing interruption browser check: 0/2, both stop on stale `img` name “Closed wooden gate”; current DOM exposes “Inspect Exit gate” with CLOSED and the expected interrupted message. Subsequent assertions in that test remain unexecuted. No gameplay source change made to satisfy it; selector repair deferred to the next package.
- Paused preparation and final-room screenshots are included for both browsers. Real hardware, VoiceOver, audible speech, and human enjoyment testing were not performed.

## Reproduce

From `frontend`, with the local app on port 3100:

```sh
TSX_DISABLE_CACHE=1 node --import tsx --test tests/journey-playback-pacing.test.ts tests/journey-room-events.test.ts tests/journey-interaction-staging.test.ts tests/journey-contact.test.ts tests/journey-chosen-repair.test.ts tests/journey-handover.test.ts
LIVING_PLAYBACK_PHASE=after npx playwright test tests/e2e/journey-playback-timing.spec.ts --project=desktop-chromium --project=small-iphone-webkit --output=/tmp/delveworn-playback-after
TSX_DISABLE_CACHE=1 node --import tsx scripts/summarize-playback-timing.ts ../audit/living-dungeon-playback-2026-10-03/baseline.json /tmp/delveworn-playback-after
```

`baseline.json` remains the audit record. The unit test imports its portable copy at `frontend/tests/fixtures/playback-baseline.json`, which must accompany the test; this avoids a build dependency on the excluded audit directory. The timing instrumentation lives only in tests; no production telemetry or user content collection was added. These results establish technical pacing and unchanged outcomes, not human engagement improvement. LD01's human baseline remains open.
