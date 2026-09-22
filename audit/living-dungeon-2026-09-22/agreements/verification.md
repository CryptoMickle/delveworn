# Free play v2: promises with consequences

Published product code `eb020dc` (following `7315afd`). This release extends the separate free-play room. Original expedition and six-room engines remain untouched.

## Behaviour

Gary can propose terms in dialogue. Merely talking creates no agreement. Negotiation produces explicit, reviewable conditions; trying the proposal offers those terms, and Gary can refuse. On success he permits borrowing his key, freeing Milo and using the gate. This does not make all of his belongings yours or make him permanently friendly.

Three conditions have mechanical meaning: return the intact key before leaving, start no new fires, and do not restrain Gary. The last condition is specifically about restraints: this prototype has no general damage model. Keeping or breaking these promises is stored as actual world state and sent with subsequent AI requests, independently of the latest 20 dialogue memories. Breaking a promise removes permission/friendship and raises suspicion. Betrayal remains possible; the preview shows the concrete consequences. Returning and reborrowing the key renews the obligation. Burning then extinguishing a board or binding then releasing Gary does not erase a breach.

This is still a bounded room experiment. The AI judges the social plausibility of negotiation and generates dialogue; the engine tracks the three supported conditions, permissions and resources. It is not general understanding/enforcement of arbitrary natural-language promises or a proof of balanced success probabilities.

## Compatibility

The released v1 engine and interpreter are unchanged. `delveworn:freeplay:v2` stores a validated v1 journal prefix plus new v2 entries; the prefix is replayed using its original engine. The old browser key is not overwritten. The current API still supports requests from an open v1 client. Invalid current data cannot silently fall back and overwrite an old save. Concurrent modifications of the v1 prefix block migration before the first v2 write.

## Checks so far

- 490 complete unit tests passed (`unit.log`), including 11 new behavioural cases covering success/refusal, exact preview, keeping and breaking terms, transient breaches, resource ownership, migration and old/new API requests.
- First browser run: 18 passed, two test-selector failures because Next adds a second alert region. The intended error message and disabled action were present. Selector narrowed to the game region; failure evidence retained in `browser.log`.
- TypeScript and lint passed. Mobile review inspection exposed repeated agreement text; the duplicate was removed before the final browser run.

Final real-model and publication evidence is recorded below.

`browser-final.log`: all 20 PC/iPhone cases passed. Final visual wording then made Gary's room label reflect his permission/suspicion and made the post-escape agreement card use past tense. The focused release rerun also waits for Milo's movement before its screenshot, avoiding a capture midway through the animation.

## Real AI discovery before promotion

The first staged deployment (`7315afd`, `dpl_CVWMztthhE4kYB3TAsFFeTQrZQgc`) was not promoted. Six Norwegian requests are recorded in `real-ai.json`.

- Gary offered additional terms in conversation and then counteroffered when the player only promised to return the key. The subsequent escape correctly clarified that no key had actually been lent. This is real negotiation, not a completed honourable-rescue test.
- The separate no-fire deal exposed a semantic mismatch: the dialogue asked for an additional return-key promise while the proposal granted a no-fire-only agreement and transferred the key. The engine correctly recorded the later fire as a breach, and a subsequent real response explicitly remembered the broken no-fire promise, but the initial negotiation was inconsistent.
- Correction: add an explicit `garyDecision` discriminator. Counteroffers can contain only dialogue, cannot create agreements or move belongings, and are labelled as such before playing the conversation. Acceptance requires nonempty supported terms; prompt instructions require the dialogue to accept exactly those terms, without silently adding another condition. A dedicated unit and desktop/iPhone case checks this constraint. This reduces a concrete failure mode; it cannot prove all natural-language dialogue consistent.
- The evaluator now explicitly accepts a genuine counteroffer before testing a promised return; it does not pretend that a conversation was an accepted loan. It also refuses to label a fire a breach when no no-fire promise exists. All model checks use isolated worlds and fixed roll zero solely to exercise success branches, not to estimate win probabilities.


## Final release evidence

- **491 unit tests passed**, no failures/skips (`unit-final.log`). Twelve dedicated agreement cases. Final TypeScript and lint passed.
- **22 desktop Chromium / small-iPhone WebKit scenarios passed** after the counteroffer fix (`browser-counteroffers.log`). These include all earlier free-play flows plus kept/broken promises, frozen v1 continuation, cross-tab migration conflicts, malformed-save preservation and a conversation-only counteroffer. Browser model responses are fixtures, not evidence of model quality. Representative mobile and desktop screenshots were visually inspected; final scene shows Milo by the entrance and Gary's actual Helping state.
- Ready deployment **dpl_6JvbAmC4bPQJH3rkeBvr7bZQ7hXC**, https://delveworn-7c93dejhe-crypto-mickle.vercel.app, production build passed. Promoted to **https://delveworn.app/living-dungeon/freeplay** after real checks (`promotion.log`). Production DOM inspected through the integrated browser (`production-dom.txt`); only Gary inspection was selected, no gameplay action taken.
- Final honour sequence (`real-ai-honour.json`): **four real accepted proposals**. Initial questions generated Gary's concerns; the partial offer produced a genuine counteroffer with no terms or key transfer. The player explicitly offered all three supported promises; Gary accepted, and the key moved. The next plan freed Milo, returned the key, opened the gate and escaped. All three promises were kept. Durations 7.981/8.286 seconds for the first two; full per-case timings in JSON.
- Final betrayal sequence (`real-ai-betrayal.json`): **four real accepted proposals**. Gary counteroffered the initial no-fire-only offer. The player explicitly accepted a wider deal. Setting the planks alight broke the no-fire promise and withdrew permission. In the next real conversation Gary specifically remembered the fire, the outstanding key and the remaining promise not to restrain him. Durations 7.294/7.715/6.017/6.669 seconds. The AI did not invent a restored agreement.
- One further direct **delveworn.app** conversation succeeded after promotion (`production-ai.json`).

These are isolated in-memory worlds with predetermined successful rolls to verify linked outcomes and replay. They are not an evaluation of success probabilities or a guarantee of all model responses. No user expedition or browser save was overwritten by model checks. Released v1 engine/interpreter files are byte-unchanged. The only script change after the deployed product commit makes the evaluation explicitly accept a counteroffer in the betrayal branch; it changes no game code.

## Next work

Extend creative physical uses and observable environmental reactions; test unexpected player ideas; then carry objects, promises and witnesses across rooms in another version. Keep bounded mechanics visible and separate proposals from actual events. Do not treat arbitrary promises expressed only in prose as automatically enforceable rules.
