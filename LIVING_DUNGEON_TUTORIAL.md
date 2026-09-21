# Playable Living Dungeon tutorial

Current companion presentation: **Rook, a female fairy**, with original portrait and board art. See [Rook art and generation prompts](ROOK_ART.md). Historical release descriptions below refer to the earlier relic presentation.

The first captive is now introduced as **Milo Wrongturn, the cartographer**, with his own portrait, sprite and authored dialogue. The Echo boss uses Delveworn's existing **The Chairman Below** art and is explicitly marked as a boss. See [Milo and Echo presentation](MILO_ART.md).

The opening lesson's introduction now follows the selected board character or object. Before a selection, it introduces Milo; selecting Gary shows Gary's art, name and guard explanation. Other room objects use their own art and descriptions. The examine buttons distinguish the current selection from their existing visited checkmarks. Lesson-zero inspection content is consolidated in this card. Scene restart restores the introduction and unvisited state. This is a presentation fix; inspection prerequisites and turn costs remain unchanged.

Selection-fix verification: six tutorial browser cases passed on desktop Chromium and small-iPhone WebKit. The regression checks cover both examine buttons and direct board selection, Gary/Milo/light content and art, prerequisite gating, zero elapsed turns and scene restart. The full tutorial and controlled AI cancellation cases also pass. Gary-selection screenshots were visually inspected on both layouts. Focused lint, the production build and TypeScript checks passed.

Published selection fix: application commit `320fa05`, Vercel deployment `dpl_95epVn5oLHCBSLb6omxzx9rnQJFY` (https://delveworn-1tc1vl5jk-crypto-mickle.vercel.app), aliased to https://delveworn.app. The production build passed. The public tutorial returned HTTP 200 with the inspection card; its 12 loaded scripts contain the new selection-aware card and “YOU SELECTED” label.

Tutorial release, 21 September 2026. Route: `/living-dungeon/tutorial`.
The Living Dungeon entry and its How to play panel link to it.

## Player journey

1. **Read the room.** Inspect the captive and guard, understand the objective, and give the relic a concrete no-harm goal.
2. **Ask, check, act.** Describe an intention through the existing AI endpoint, inspect the proposed operations, costs and witnesses, then approve or change the plan. Authored alternatives are explicitly labelled and let the tutorial work without AI availability.
3. **Teach and correct.** Remember the successful rescue, encounter a labelled, prepared misunderstanding, and correct it. The shield and learning state change through actual engine commands.
4. **Who saw you?** Compare visible Storm attacks with an open or closed report conduit. Separate observation, route status and successful delivery. Restart the scene to try the other decision.
5. **Change your strategy.** A separately labelled example expedition has corroborated Storm reports from several rooms. Compare a real Storm attack against its ward with a hidden sword attack. The result displays actual damage from the engine.

The closing screen returns to the player's existing expedition and offers replay.
Scenes focus on one concept at a time and reuse the existing painted board.
Movement, plan previews, pause, individual steps and cancellation remain available.

## Boundaries

- The tutorial neither reads nor writes the expedition save. No tutorial progress is persisted; leaving or reloading starts it again. It never transfers example actions, loot or progress into a player's run.
- Prepared scenes are created with accepted commands and replayable journals. Intervening travel and the separate example expedition are explicitly labelled. A single observed attack does not magically create an Echo defense.
- The gameplay engine, save version and main expedition rules are unchanged. The tutorial teaches the current prerequisite of giving the relic a principle before acting; the larger proposal for action-first onboarding remains design work.
- The AI service is called only when the player submits their words. Existing server validation, privacy boundaries and state binding are reused. Tutorial requests have a fifteen-second client deadline, cancellation and a ten-request session limit. The provider deadline is bounded at twelve seconds; the client leaves time for validation, rate authorization and the return journey. Cached or fallback responses are distinguished from a fresh AI proposal. No response executes a plan automatically.
- The tutorial explains the difference between AI interpreting intent, the relic's gameplay learning and the dungeon's report-driven adaptation. It does not claim that a live language model controls every character or invents arbitrary game rules.

## Validation

Unit coverage checks both prepared rescue approaches, correction, open/closed report outcomes, replayability and actual Echo damage differences. Browser coverage exercises a complete tutorial with AI unavailable, save preservation, scene restarts, both information choices and both attacks. A mocked AI contract checks preview-before-approval and rejection of a late response after scene restart.

These checks establish implementation behavior. They do not establish that new players understand or enjoy the tutorial. A new live provider call and physical-device testing are not implied by mocked API or browser-emulation checks. Human walkthroughs should observe where players ask for a full solution and whether they can explain their own decisions afterward.

Initial local verification: 389 unit/integration tests passed; all four tutorial browser cases passed across desktop Chromium and small-iPhone WebKit; the production build passed; full lint completed with zero errors and 13 existing warnings outside the tutorial. Desktop and mobile screenshots were visually inspected, and the mobile introduction was tightened before the final browser run.

## AI feedback correction before publication

A user-approved real request returned a valid provider response that could not be materialized as a game plan (`unusable`). The tutorial previously labelled every fallback as unavailable AI. The shared feedback now distinguishes clarification, rule rejection, rate limiting, timeouts and service failure. Clarifications retain the bounded explanation; invalid plans show the actual engine reason. Neither is cached as an executable response. The tutorial also keeps its current no-harm goal visible beside the request field.

The release checks passed with 392 unit/integration tests, a production build and zero lint errors in the changed files. The earlier browser checks remain applicable to the tutorial flow. Production verification and deployment identity are recorded separately after publishing. See [OpenAI's structured-output guidance](https://developers.openai.com/api/docs/guides/structured-outputs) for the provider contract; legal game actions are still determined by Delveworn's own validator.

## Production verification — 21 September 2026

Published at https://delveworn.app/living-dungeon/tutorial. Final application commit: `72d8ab9`; Vercel deployment: `dpl_BdL9siNERfYcB9T7zNsFkxJzqT48` (`https://delveworn-3i12ooqfj-crypto-mickle.vercel.app`). The production build and TypeScript checks passed, as did all 393 unit/integration tests and focused lint.

The first production calls hit the existing approximately four-second provider deadline. Production `LIVING_DUNGEON_AI_TIMEOUT_MS` is now `12000`; the Mind endpoint enforces a twelve-second maximum and both its clients allow fifteen seconds. Invalid deadline configuration uses the bounded default. Older intent endpoints retain their four-second cap. Model, credentials, rate limits and gameplay rules are unchanged.

User-authorized real requests went through the production game's API with a separate, replayable tutorial state:

- The screenshot request (cover, bell, surprise attack) returned HTTP 200 in 3.524 seconds with a specific clarification: the attack conflicts with the lesson's no-harm goal. It was not displayed as a service outage or accepted as an executable AI plan.
- The rescue request returned HTTP 200 in 4.201 seconds with `source: ai`, model `gpt-5.6-terra`, 1,073 input tokens and 193 output tokens. It proposed extinguishing the light, making noise with the bell and releasing the captive. The response passed binding validation and deterministic preview. Replaying this production-returned plan in an isolated practice state freed the captive, kept the guard alive at full health, cost two energy and cost no player health.
- The production tutorial returned HTTP 200 with the tutorial content present.

These are API and deterministic replay checks of two live responses, not a new full browser walkthrough or evidence of general AI reliability. The four earlier browser cases cover the tutorial flow with controlled AI responses. No player save was changed by verification.

## Rescue wording follow-up — 21 September 2026

The prepared protect-and-release plan is now labelled “Protect and free the captive”; its earlier “Protect before you attack” label contradicted the rescue goal and did not describe its actual operations. The request instructions explain how room objects can create an opening and that attack practice comes in later lessons. This changes copy only.

Application commit `8e1d1e6` is published in deployment `dpl_569ip829aNYAst5FkDSA1UL9W27W` (`https://delveworn-r2rqbh2t9-crypto-mickle.vercel.app`). All three existing tutorial engine tests, focused lint, the production build and TypeScript checks passed. The public tutorial returned HTTP 200; its loaded scripts contain both revised texts and no longer contain the misleading attack label. No new provider request was needed for this wording change.

## Resource explanations — 21 September 2026

The tutorial and expedition plan details now explain player health and relic energy separately, showing current and forecast remaining values. The first rescue shows health `40 → 40 / 40` and energy `16 → 14`; an action breakdown identifies the bell distraction's two-energy change. Health is explained as surviving damage, and energy as the resource used for abilities. Optional recovery help reflects the current rules: entering a room restores up to six health and eight energy (with their caps); a potion restores up to sixteen health. Potion use is shown when present. Forecasts use the existing engine preview, omit remaining-resource claims for invalid plans, and label interrupted previews as partial. Gameplay and AI behavior are unchanged.

All four tutorial browser cases passed on desktop Chromium and small-iPhone WebKit. The rescue checks compare displayed resources before approval with actual remaining resources after execution. Desktop and mobile screenshots were visually inspected; focused lint passed. These checks use controlled responses and make no new provider calls.

The two first-rescue/reload browser cases for the main expedition also passed (desktop and small-iPhone WebKit), for six relevant browser cases total. The Vercel production build and TypeScript checks passed. Application commit `2d775e4` was published in deployment `dpl_6ddUyDitYnH6NifNyi7dasYGEKxC` (`https://delveworn-gyadp1u02-crypto-mickle.vercel.app`). Both public routes returned HTTP 200 with the new resource explanations and recovery help in their loaded scripts.
