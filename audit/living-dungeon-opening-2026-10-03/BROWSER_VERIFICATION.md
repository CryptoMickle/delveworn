# Opening v16 — independent browser verification, 2026-10-03

All requests use captured synthetic proposals and isolated browser storage. No paid calls, user saves, deployment or commit performed by this test task.

## Results

- Full opening matrix: **14/14 passed**, seven cases each on desktop Chromium and iPhone SE WebKit emulation.
- After the final visible-warning and goal-field changes: **10/10 affected cases passed**, five cases on each browser. These overlap the earlier matrix; they are reruns, not ten additional distinct flows.
- Existing interruption test: **2/2 passed** after replacing the stale image label with the current semantic Exit gate button and asserting CLOSED. Later assertions verify corrected action, replay, reload and protected saves.
- Focused test/fixture ESLint and diff whitespace checks passed. Integrated TypeScript passed again after the final browser run (`tsc --noEmit --incremental false`).

## What was proved

1. The opt-in introduction stays through inspection, disappears after a time-spending attempt, and does not restart after reload, revisit or returning without Milo. Six other synthetic save slots remain byte-identical.
2. Gary's two-step request keeps the collected bell when forcing the gate fails. The warning appears after the whole request, after the failed-step frame, with no premature Gary inspection. The key remains with Gary.
3. Gary and Kevin act after the next committed request. Only the correct NPC approaches, exactly once; the player stays put. Rendered final actor coordinates match the restored save, and replay/reload preserve committed bytes. Later failure does not restart the agenda.
4. Successful distraction prevents Gary's pending inspection. Replay, reload and a later wait do not revive it.
5. An incoming warning pauses the queued unsent idea before a second request. Reload clears only the unsent queue and does not repeat an effect or resolve the pending warning.
6. Both pending warnings are fully inside the phone viewport after Done, without scrolling and without text clipping. The Gary warning also remains visible after reload. Failure/injury receipt text remains a separate control.
7. A personal goal can be saved, replaced, cleared and reloaded. The checks run while Gary is warned: no turn passes, no provider request occurs, and agenda/physical belongings remain unchanged. Replacement leaves one current goal.

## Defects caught during review

- Agenda mutation initially leaked into the final action segment, making Gary approach twice. The engine owner cloned the final world before applying the agenda. The actor/timeline tests now enforce a single approach.
- DOM assertions initially passed while the pending warning was offscreen on mobile after Done. Screenshot review caught this. The UI owner added a short unclamped note in the fixed action dock and the writing panel. The new viewport assertions and final screenshots verify the correction.
- One intermediate queue check saw old imported warning copy against newly hot-reloaded UI copy. It passed after the source stabilized; this was not a second queued request.

## Evidence and boundaries

Final screenshots are in `browser/`; `evidence.json` records hashes. The fresh phone DOM measurement puts the room top at **228.1875 CSS px** on a 320×568 viewport; opening text begins at 88.625 px and the fixed dock at 497 px. That is a measured initial layout, not a universal device guarantee.

The fixture `frontend/tests/fixtures/opening-agenda.ts` provides fresh/warned Gary or Kevin starts and return-with/without-Milo saves. It derives them through actual journal entries and reuses `opening-playthrough.ts`; it does not fabricate a final World or origin snapshot.

The browser test is `frontend/tests/e2e/journey-opening-agenda.spec.ts`. To reproduce against the local app on port 3100:

```sh
npx playwright test tests/e2e/journey-opening-agenda.spec.ts --project=desktop-chromium --project=small-iphone-webkit --output=/tmp/delveworn-opening-browser
```

This is deterministic technical evidence. Real phones, audible speech, assistive-technology navigation, provider interpretation of arbitrary ideas and human enjoyment are not established by these tests. The separate human playtest remains outstanding.
