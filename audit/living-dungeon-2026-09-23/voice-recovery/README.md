# Voice recovery and passage dialogue

The user supplied an iPhone screenshot showing a dictation limit beneath “What actually happened”, beside an older Witness reply promising passage despite the closed gate and an uncooperative watcher.

## Changes

- Voice input, spoken playback and new ideas now have separate bounded hourly allowances. Previously, each step consumed the same 300-request allowance; a spoken turn can use transcription, interpretation and two spoken replies. New channel caps are respectively 300, 600 and 300 per hour; per-address minute caps remain 6, 12 and 6. A saturated audio channel cannot consume the idea allowance. No new service, subscription or credential was added.
- A personal minute limit and shared hourly capacity now have distinct messages. The old response did not distinguish them, so the screenshot alone cannot establish which limit was reached. Hourly capacity no longer falsely promises recovery in one minute.
- A failed short recording can be explicitly resent without capturing it again. It stays only in memory; closing, leaving the page, cancelling or successfully sending clears it. There is no automatic retry or persistent recording. Minute limits show a countdown; capacity errors do not invent a reset time.
- Input failures have a separate voice-input heading. The prior result stays collapsed under “Previous reply”, with its own playback/details controls. It cannot be mistaken for the result of the unsent idea. Old approval controls are hidden during this input error. The error background has stronger contrast on small screens.
- New AI interpretations receive explicit facts about the current gate and watcher's cooperation. A request to be let through should propose actual cooperation and opening, subject to the existing risk and player approval. Asking about terms alone remains a conversation.
- A deliberately narrow semantic check catches explicit permission/open-gate claims unsupported by the checked success branch. The existing bounded rewrite can change NPC dialogue only, not silently add consent or effects. An invalid repair is rejected. This is a safeguard, not a complete natural-language verifier.
- Historical speech is not converted into permission. Old saves replay as before; only new AI proposals use the new check. The player's real expedition was not opened, edited or reset.

The structured-output schema is unchanged. The approach follows the [OpenAI structured outputs guidance](https://developers.openai.com/api/docs/guides/structured-outputs): schema adherence alone does not guarantee semantic correctness, so instructions and application validation are still needed.

## Local checks

- 28 unit checks passed: limiter isolation and honest errors, server-side audio safeguards, bounded dialogue correction, valid actual permission, and historical replay (`unit-final.log`).
- A synthetic 100-turn voice conversation exercises separate transcription, interpretation and playback budgets. Exhausting playback capacity leaves interpretation available.
- TypeScript and ESLint passed (`static-checks.log`). Production build passed (`build.log`).
- 42 distinct browser checks passed across desktop Chromium and iPhone WebKit: 20 mobile checks and 22 voice checks. The first run exposed a test-harness issue: WebKit does not expose this binary upload through Playwright's `postDataBuffer`. The corrected check observes the submitted Blob in the isolated browser and verifies the exact recording is reused without another microphone request. The final 22 voice checks all passed (`browser-final.log`).
- Verified: no saved turn is added on upload failure/retry; closing discards stale audio/error; delayed permission and responses cannot revive cancelled work; previews require approval; drafts and the sentinel main expedition remain unchanged. Both final error screenshots in `local/` were visually checked, especially the iPhone layout.
- Browser audio is synthetic and provider responses are stubbed in these UI checks. These are not physical iPhone microphone tests. Separate real-provider checks and publication are recorded below.

## Real-provider and publication checks

Synthetic inputs in `live-inputs/` recreate room 3, turn 64, suspicion 5/5 and the earlier misleading assurance, without using the user's journal. Two real-provider cases passed on the final deployment. `verify-live.cjs` validates the returned proposals against both success/failure branches and saved replay; results are in `live-verification.json`.

- Asking why the Witness still guards gives an informational answer acknowledging the closed gate. It neither invents consent nor opens the gate.
- Asking to let the player and Milo through gives a proposed persuasion attempt with real friendly/open effects. On success the gate is open and the Witness cooperates. On failure both remain unchanged. The test fixture's existing carried screen makes the engine-calculated chance 70%; the model does not choose the outcome. Opening does not automatically travel. Replaying the resulting journal gives the identical world.
- The first candidate also passed mechanically, but exposed implementation language in Tilly's explanation. Instructions now explicitly ask for ordinary in-world wording; the final examples were read manually. The first candidate's results are retained under `first-candidate/` and it was never promoted to delveworn.app.

Source commits: `1d16e73`, `e2009d1`. The final ready deployment is `dpl_Haiq9yiYaiK4huHMR9wX4NKBH8TC`, https://delveworn-p520nkbjz-crypto-mickle.vercel.app. It was promoted to https://delveworn.app after passing these checks (`deployment.log`, `promotion.log`). Real AI calls used this deployment's normal authenticated server-side provider setup, never exposed credentials, and never loaded a player journal.

6/6 public browser checks then passed on desktop Chromium and iPhone WebKit (`public.log`): normal voice/approval/outcome flow, retained-recording recovery after a throttled follow-up, and discarding audio/error on close. The public iPhone screenshot was visually checked; retained screenshots are in `public/`. Provider calls in these browser regressions are stubbed separately from the real AI checks above. All browser storage was isolated, including a main-save sentinel verified untouched.
