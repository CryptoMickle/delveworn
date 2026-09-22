# Free play v2: promises with consequences

In development, not yet reported as published. This release extends the separate free-play room. Original expedition and six-room engines remain untouched.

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

Real model and publication evidence to follow before release.

`browser-final.log`: all 20 PC/iPhone cases passed. Final visual wording then made Gary's room label reflect his permission/suspicion and made the post-escape agreement card use past tense. The focused release rerun also waits for Milo's movement before its screenshot, avoiding a capture midway through the animation.
