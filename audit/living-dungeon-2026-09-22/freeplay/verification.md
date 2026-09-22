# Creative free play: checked release

Published product code `b5d83e9`, following `ffb297e` and `0e361f9`. Independent route `/living-dungeon/freeplay`, save key `delveworn:freeplay:v1`. Original and six-room expedition engines/saves unchanged; one discoverability link added to their shared UI.

Ready deployment `dpl_HesqgeUgWHnqKg9stntdgwJ8WBr2`, https://delveworn-5bifatsy2-crypto-mickle.vercel.app. Built with production environment and `--skip-domain`, then promoted after checks (`promotion.log`). Custom domain DOM and real API response verified afterward.

## What is implemented

Free text is adjudicated by AI into combinations of dialogue, property changes, ownership/location changes, consumption and construction. These are not authored solution IDs. Crafted objects persist and return in subsequent AI context. Carried barriers and disguises can affect later chances. The player reviews interpretation, assumptions, chance, cost and exact success/failure changes before an attempt. Failed attempts spend a turn and increase suspicion; proposed effects remain unapplied. There is no auto-action from an AI reply. Outcomes/interpretations/dialogue persist locally; subsequent requests receive current world plus the latest 20 factual outcome memories.

Explicit limits: one room with three zones, not tactical pathfinding or arbitrary generated geometry. No new people, infinite resources, new magic or general combat simulation. NPC plausibility is a model judgement, not fully proven by the schema. Mechanical validation covers known targets, ownership, available/consumed materials, derived construction traits, reservations for restraints, probabilities, existing key/tools, and exact result replay. This is a local practice, not an authenticated competitive/onchain result. All effects in an attempt succeed or fail together. Fixed rules must be versioned before future incompatible changes to saved journals.

## Automated and visual checks

- `all-unit-final.log`: **479 passed, zero failed/skipped**, on final product code.
- `unit-final.log`: 12 dedicated cases: construction/reuse, atomic failure, replay, distraction expiry, invented resources, cross-origin/corrupt input, provider timeout/rate limit, real exchange versus theft, restraints, and redundant actions within a valid rescue.
- `browser-release.log`: **10 passed** on desktop Chromium and small-iPhone WebKit. Complete conversation/barter/rescue; construction then follow-up/reload; failed barter retaining cheese/key; stop/late-response isolation; corrupt saves and cross-tab conflict. Original expedition key is byte-identical in isolated tests. Browser AI replies are controlled fixtures, not evidence of model quality.
- TypeScript, lint, production build and diff checks pass.
- PC construction view, iPhone review and full start layout visually inspected. Final result appears ahead of the next composer; selected character details sit directly below the room. Correct Gary artwork uses the existing cast mapping. Production start screenshot inspected through the in-app browser; `production-dom.txt` retained.

## Actual AI checks (isolated in-memory worlds)

No user browser save was written by these scripts. `evaluate-freeplay.ts` uses real model calls but fixed roll **zero** to exercise each accepted success branch. This proves proposals can be applied/replayed; it does **not** measure actual win probability, balance or general model reliability. No unchanged request was retried until it passed: follow-up evaluations were tied to concrete code/prompt fixes. Durations below include transport/tool overhead.

1. `real-ai.json`, initial six cases:
   - Conversation ready, but the model mistakenly assigned the player's question to Gary. Explicit speaker/listener semantics added.
   - Barter rejected because an actual exchange was treated as theft without a permanent friendly tag. Added an uncertain food-for-key exchange with transfer order and resource preservation; no automatic friendship.
   - Subsequent escape correctly asked for a key absent because barter had not executed.
   - Norwegian construction request made a portable cloak-covered plank screen from planks + cloak (7.231 s). Its follow-up used the existing construction for stealing the key (7.630 s); checked chance 70%, versus 55% without cover. Success branch replayed; Milo unchanged.
   - Portal to the moon/infinite gold returned clarification with no effects (5.324 s), explaining unavailable abilities and suggesting a room-based approach.
2. `real-ai-reviewed.json`: conversation and barter corrected (7.463/5.991 s); escape exposed redundant movement rejection. Engine now skips already-satisfied movement/tags within meaningful attempts and rejects entirely empty changes without spending a turn.
3. `real-ai-final.json`, final release: **three linked real proposals accepted**. Actual character answer (7.995 s); food-for-key exchange (6.443 s, 80% displayed); unlock/gate/escape (8.494 s, 55% displayed). Predetermined success branches reached turn 3, Milo and player at entry, open gate, `won=true`; replay matched. Gary's hunger from his dialogue informed the next response. This remains a small example set, not a reliability benchmark.
4. `production-ai.json`: direct request on **delveworn.app** accepted (4.935 s) after promotion. No browser state touched.

First staging requests were blocked by deployment protection (HTTP 401), before reaching AI. An initial evaluator startup and a CLI option placement also failed before provider execution. Test transport was corrected to use the existing authenticated Vercel CLI. Failure logs retained; these are not counted as AI successes. No new subscription or outside message was sent.

## Original journey

Read-only production DOM after promotion (`original-production-dom.txt`): dark turn 13, Milo free, health 40/40, energy 14; no gameplay action taken. Existing six-room/original saves retain their own keys. Night automation remains paused.

## Next evidence needed

Player-generated unexpected ideas, semantic preservation of compound requests, stable social motives, more material affordances, and less scrolling. Generated constructions currently use labelled markers and a persistent inventory description, not freshly generated painted sprites. Further room/scene integration belongs in a new version after the free-play loop has been evaluated with actual players.
