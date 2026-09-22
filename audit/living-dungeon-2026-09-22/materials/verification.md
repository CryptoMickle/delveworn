# Free play v3: material interactions and room reactions

This extends the separate free-play room. No original expedition or six-room engine is changed. Publication and real-model evidence will be appended after checks.

## Behaviour

New rooms contain a water jug with two measures. Water can soak or extinguish; wet cloth can smother the torch. Extinguishing all flames makes the room visibly dark and adds 15 percentage points to a later attempt to get past Gary. Loose burning materials create visible smoke, offering 20 points, but become broken after two further attempts. Only the highest applicable preparation bonus applies. There is no fire spread, smoke damage or general physics.

Cloth can muffle the bell, travel with it and be unwrapped to restore sound. Ringing an intact unwrapped metal object is an uncertain/bold attempt; success draws Gary to its actual zone through the following attempt. He then returns to his gate. Wooden material or a constructed barrier can brace an open gate. Gary otherwise closes an already-open gate when back on duty, unless permission, friendship, restraint, distraction or immediate escape prevents it. Removing the brace restores that reaction.

Attachments reserve actual material; it cannot simultaneously be consumed, crafted, worn as a disguise or used as a restraint. Damaged/burning materials are not valid tools or construction inputs. Water is finite and a damp cloth is not another water source. Preview and execution share the same consequence calculation, including fire burnout and Gary's return on failed attempts. Nothing executes when the AI answer arrives.

## Compatibility

Released v1/v2 engines and interpreters stay byte-unchanged. V3 stores a validated frozen v2 prefix (which can contain v1) and new actions. It neither creates a jug in an existing room nor overwrites previous storage keys. The API accepts all three journal versions and dispatches to the corresponding interpreter. Corrupt current data never silently falls back to older data. Migration checks both old keys for cross-tab changes until the first current save succeeds.

## Verification

- 501 complete unit tests passed, zero failures/skips (`unit-final.log`). Ten dedicated material cases cover finite water, attachments, darkness/smoke risk, real sound locations, timed gate/fire reactions, failed attempts, promises, ownership, all three journal versions and actual AI context.
- TypeScript and focused lint passed (`types-final.log`, `lint-final.log`).
- Initial browser checks exposed genuine interaction issues: the bell's atlas overflow intercepted Gary clicks, and the jug overlapped Milo after rescue. The atlas is now clipped and props occupy separate scene positions. Failure evidence is retained in `browser.log` and `browser-final.log`; final checked evidence follows below.
- Self-review found attached cloth could be selected by the older restraint/disguise branches. These v3 branches now require intact, loose material; a dedicated regression checks rejection while attached and acceptance after unwrapping.

Browser AI responses are fixtures. Real-model checks use isolated in-memory worlds and fixed roll zero solely to exercise success branches; they do not estimate probabilities or modify browser/expedition saves. Model plausibility and prose can still be imperfect.

## Next work

Try genuinely unexpected player ideas, track unsupported combinations, then carry this object/relationship state across rooms in another version. Do not turn unmodelled mechanisms into prose claiming they occurred. The scene still uses three zones and simple markers for constructions rather than new geometry.

Final combined browser run: **34 desktop Chromium / small-iPhone WebKit scenarios passed** (`browser-checked.log`). Existing rescue, construction, failure, cancellation, agreement, migration and conflict flows all still pass, plus six material scenarios on both devices. Mobile dark-room/escape and desktop sound-following screenshots were visually inspected. A final cosmetic pass fixes singular “water measure” and places the Worktable label below the props.

## Real AI finding before promotion

The first staged product (`182d812`, `dpl_Ec2gCjqphCXVgHrcD3EzTp9Lttbe`) was not promoted. The model correctly soaked the cloak and smothered the torch, but the following request to steal under cover was rejected by the engine: the proposed baseline risk was too low for taking from an attentive unwilling Gary. Darkness changes the numerical chance, not Gary's consent or distraction. Prompt instructions now explicitly distinguish baseline danger from preparation bonuses, with concrete 55→70/75 examples. The original failure is retained in `real-ai.json`; no failed action was executed. The unit test also confirms that darkness does not lower the required baseline or silently distract Gary.

The same first ten-request evaluation produced eight valid proposals. Its other rejected follow-up was stealing through smoke while asking what would happen to the fire: the model tried to encode natural burnout as deliberate extinguishing, which the engine correctly rejected without water/cloth. The prompt now explicitly limits effects to deliberate player actions and leaves burnout, Gary's return and gate closure to the existing time-step calculation. Explanation belongs in the assumption and the checked preview. Sound→distraction→key and brace→removal→gate closure both worked with genuine linked AI requests on this first build.

## Published release

- Product commit **3212290** following **182d812**. Final production build passed; Ready deployment **dpl_EdVTdMMooGH1GjW67nXYLbWtFkgi**, https://delveworn-novjj5liv-crypto-mickle.vercel.app (`deployment-final.log`). Promoted to **https://delveworn.app/living-dungeon/freeplay** only after the real checks passed (`promotion.log`).
- All ten real Norwegian requests succeeded on the corrected deployment (`real-ai-final.json`, `real-ai-final.log`). Four linked sequences: wet-cloak→darkness→key; muffle→move→unwrap→ring→Gary investigates→key→Gary returns; open/brace→remove support→Gary closes gate; ignite→wait→steal through smoke→natural burnout.
- Explicit state assertions passed (`real-ai-assertions.log`): water 2→1, cloth reserved on torch, darkness theft 70%, actual bell/Gary location and distraction expiry, braced versus closed gate, smoke theft 75%, broken planks and cleared smoke, and automatic burnout also present in the failure preview. Timings 6.160–10.376 seconds. Each world is an isolated in-memory journal; fixed roll zero exercises proposed success branches rather than sampling gameplay win rates. No unchanged failed-model retries were used.
- The ten focused material tests passed after adding the risk regression (`materials-risk.log`); TypeScript/lint passed (`types-risk.log`, `lint-risk.log`). The complete 501-unit run and 34-browser run remain the behavioural baseline. Two further desktop/iPhone checks passed after the final label/grammar polish (`browser-release.log`).
- Live domain DOM and scene visually inspected through the integrated browser (`production-dom.txt`). Only the water jug's read-only inspection was clicked. No attempt was performed in the user's browser. One further genuine AI request to delveworn.app passed (`production-ai.json`), in a separate in-memory world: wet cloak, torch extinguished, one water measure remaining.
- Old v1/v2 engines and interpreters are byte-unchanged. Original/six-room expedition code and user saves were not modified. Night automation remains paused.

The new props have functional vector/atlas art; a coherent painted asset pass remains future work. This release does not add general physics, fire spread, arbitrary damage, generated rooms or unlimited actions. It expands combinable material operations in the existing separate free-play room.
