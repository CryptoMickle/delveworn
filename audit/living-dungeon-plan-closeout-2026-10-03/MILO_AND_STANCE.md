# Milo collaboration and sword stance: implementation evidence

3 October 2026. This note records the frozen implementation and focused local verification. The parent task owns the complete regression run, candidate/public verification and publication status; this note does not assert deployment.

## Sources and what was reproduced

- `frontend/tests/fixtures/milo-collaboration-live.json` preserves exact English requests and returned proposals from independent simulated social/pragmatic player roles on runtime `32cadea`. The requests ask Milo to steady boards during the ramp repair and to remain beside the player while closing the conduit. Their actual committed rolls (67 and 27) and scenes were recovered from subsequent captured requests. Provenance and original hashes are in `audit/living-dungeon-milo-collaboration-2026-10-03/BASELINE.md`.
- `frontend/tests/fixtures/sword-stance-live.json` preserves the exact social-role record 9 request and reply: the player explicitly sheathes their sword before asking Echo for peaceful passage, but the returned effects omitted the stance. No actual committed roll was captured for that record. Its new execution tests use explicitly controlled rolls 0 and 99.
- These were AI player simulations, not human playtests. New interpretation regressions replay the captured first response through a fake provider, followed by either the corrected response or the same omission. This verifies the existing one-repair limit without paying for model calls.

## Implemented behavior and history contract

**Voluntary joint repair.** New, formerly rejected `assist-repair` retains `target` and `materials:[part,tool]` from the selected repair. The engine checks Milo's presence, capability, safe access and the existing material/ownership/tool rules. It ends an earlier helper/company instruction, recalls a waiting Milo, collects the actual materials, approaches with both actors, shows Milo supporting the part, and only then completes the repair. One part is fitted once; the selected tool and its ownership remain. Failed uncertain work does not falsely record completion. Solo repair remains available.

Visual inspection found Milo obscured by the ramp artwork despite correct completion values. The new cooperative ramp action now works at the actual painted surface `(88,50)`, preferring player `(90,64)` and Milo `(77.2,50)`, with checked reachable paths and true contact range. Historical solo-repair anchors are unchanged. Other machines use their existing physical targets.

**Company before interaction.** New `help(milo,alongside)` opts into `company.beforeInteraction:true`. Milo reaches the player's position before the dependent physical interaction or conversation. Delegated gate operation and conditional toll check accompanying routes before changing the gate or payment. A new company order costs one turn; an already-following legacy mode can upgrade alongside the dependent step without an additional order turn. Existing new alongside mode needs no repeated order. Cancellation, waiting, new jobs and unsafe conditions retain their actual consequences.

**Visible sword stance.** New, formerly rejected `sword(player,sheathe|draw)` creates or removes `world.swordSheathed:true`. It costs one safe turn, requires available equipment/free hands, persists through walking and saved replay, and selects the new painted avatar/status. A later equipped-sword strike, disarm, guard or explicit sword chain attempt draws it within that action's existing turn, including a failed strike. Improvised weapons and thrown objects can leave it sheathed. Sheathing grants no trust, passage, peace or protection from retaliation.

Old `fit-repair` and `help(follow)` effects are not reinterpreted. Even an old ignored repair name `with-milo` remains a solo repair. The captured old worlds and derived memories retain their original SHA-256 values. New stance/company fields appear only after the new explicit actions.

## Focused verification: 54 distinct cases

- **53/53 passed** in the complete new Milo/stance run: `milo-and-stance-53-tests.log`.
- **1/1 passed** in the additional historical ignored-name case: `milo-historical-name-1-test.log`.
- No failed, skipped or cancelled cases in those logs. The extra case was added after the 53-case run; it is not counted twice.
- Targeted ESLint completed without diagnostics: `milo-and-stance-eslint.log` (empty by design).
- Cases cover both captured rooms, support-before-completion, actual turn counts, routes, handover/conversation order, absent/chained/defeated/unreachable helpers, unavailable/owned/occupied materials, previous jobs and waiting, reload/archive, historical hashes, accepted free paraphrases, questions/negations/history, bounded interpretation repair, stance-before-dialogue, automatic draw and retaliation.

The parent reports eight focused Chromium/emulated-iPhone browser cases passing. Candidate/public checks and the complete Journey suite are tracked separately in the parent release evidence.

## Intentional limits and evidence boundaries

- Joint repair is optional within the existing repair targets and real part/tool capabilities. It adds no arbitrary physics, instant consent, mandatory recipe or reward bonus.
- Narrow missed-intent detection is separate from broader authorization of explicit creative joint-work wording. It is not a universal natural-language parser.
- The sword regression proves the omitted equipment stance. The captured compound request also says to stand beside Milo; that phrase is not itself evidence of a separate player relocation. Company is an explicit independent physical instruction.
- No live model or speech calls were made for this implementation: **0 real AI requests / 0 provider calls / 0 TTS**.
- Physical iPhone, microphone, audible speech, VoiceOver and human enjoyment remain untested by this work. Automated scene checks do not replace them.
