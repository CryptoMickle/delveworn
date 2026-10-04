# HD12 human playtest protocol and result template

**Status: NOT RUN.** No participants recruited or tested through this document. Every human and physical-device result below is **NOT RUN**. Automated tests, authored playthroughs, browser emulation and AI roleplay are separate technical evidence.

Source: [full campaign plan, HD12 and player-experience evaluation](../../LIVING_DUNGEON_HELHETLIG_ARBEIDSPLAN_2026-10-04.md). The campaign remains an optional separate variant until human evidence supports changing the default.

## Setup

- Start three first-time players in the existing main journey and three different first-time players in the new campaign. Each sees only one variant before their first-impression session ends. Also invite one or two experienced players to try their own approaches; report them separately. This small qualitative study finds problems and design signals; it does not establish statistical superiority.
- Record the exact build/deployment and route. The current main-journey selector points to `/living-dungeon/heart`; the candidate is `/living-dungeon/campaign`. Verify these against the build being tested. Do not silently substitute `/living-dungeon/opening` or pool different controls.
- Use a fresh, dedicated browser profile/save for each session. Never overwrite, export or inspect someone's personal saved journey. Keep device/network conditions comparable where practical; record differences.
- Record anonymous participant ID, prior game experience, device/OS/browser, input mode, accessibility settings and session time available. Ask consent before any recording; raw microphone recordings are not default evidence. Use approved test-call limits and record actual paid usage separately.

## Facilitation

Read only: **“Play however you like. You can stop whenever you want.”** Let the participant use the product's normal help. Do not name a person they should care about, suggest a route, reveal a recipe or imply that a longer journey is better.

Observe the opening through the participant's chosen stopping point. Record their own goal, first actions, an unprompted idea outside the displayed examples, changes of mind, requests for help, waits and reactions. If no unexpected idea occurs, record “not observed”; do not invent one for them. For the experienced-player sessions, ask only “Try an approach of your own.”

Let the participant choose whether to continue, escape, return, fight or stop. Do not recruit them into a rescue objective during play. Distinguish a satisfying short ending from boredom, confusion, a technical block and a practical interruption. Do not persuade someone to continue to supply missing evidence.

For willing continuers, observe a later encounter with a consequence of their own earlier action and their eventual chosen ending. Do not point out the connection in advance. Optional later-room sessions may start from a labelled synthetic, restorable checkpoint; those assess local understanding, **not** spontaneous motivation to reach it or attachment to earlier actions they did not perform.

After the chosen stop, ask neutrally:

1. “What were you trying to do?”
2. “What changed, and what do you think caused it?”
3. “Was anything different from what you expected?”
4. “What made you choose to continue or stop there?”
5. “Was there a person or situation that affected your choices, or not?”

If help is requested, first note the obstacle. Record any facilitator assistance verbatim and its timing; subsequent progress is assisted. Product help and facilitator help must have separate counts.

## Session record — NOT RUN

Copy this table for each participant; blank fields are uncollected, not negative findings.

| Field | Result |
| --- | --- |
| ID; date; build/deployment; exact route/save variant | NOT RUN |
| New or experienced player; prior exposure; device/settings/input | NOT RUN |
| Natural fresh journey or synthetic later-room session; checkpoint if used | NOT RUN |
| Own goal and first idea, in their words | NOT RUN |
| Own unexpected idea or “not observed”; expected outcome | NOT RUN |
| Submitted words/action; actual result; understood result | NOT RUN |
| Confusion, refusals, hints, repeated attempts and wasted waiting | NOT RUN |
| Voluntary continuation/short ending/return; reason given | NOT RUN |
| Later payoff: earlier action, later observable state, connection noticed unaided? | NOT RUN |
| Actual ending or interruption; participant's assessment | NOT RUN |
| Product help count; facilitator help count and exact prompts | NOT RUN |
| Evidence references; missing observations; technical/usage incidents | NOT RUN |

For each finding, distinguish **observed behavior/state**, **participant explanation**, **design inference** and **untested in-world counterfactual**. “I think another choice would have trapped him” records the player's belief, not an observed rule or alternative outcome. Record an alternative as tested only if it was actually attempted in an identified separate run. Verify suspected bugs against the journal before classifying a rejected idea as interpretation failure, missing capability or an actual physical limitation.

## Coverage register — human results NOT RUN

| Experience | Human status | Evidence needed |
| --- | --- | --- |
| Existing vs campaign opening; Kevin/Alcove/Archive/Echo and short ending | NOT RUN | Independent first impressions, own ideas and understood choices |
| Works and water power; Pens/Thud and the Lift | NOT RUN | Voluntary route choice or explicitly labelled local session |
| Foundry; Office; Heart | NOT RUN | Own approach, understood permission/control and actual consequence |
| Later payoff, return, ending, defeat and second journey | NOT RUN | Identify natural continuity versus isolated/repeat sessions |

Do not count the same person's repeated session as another independent first impression. An unvisited branch remains unobserved; technical coverage does not fill its human row.

## Separate physical-device checks — all NOT RUN

Run these on identified real equipment after the natural-play session, so the checklist does not teach the game. Record device, action, expected/actual result and pass/fail only after executing it.

| Physical check | Status |
| --- | --- |
| Actual iPhone/Safari: portrait/landscape, toolbar changes, large text, keyboard, touch targets and room/result visibility | NOT RUN |
| Lock/unlock and app switching: saved progress, readable resume, no duplicate submission | NOT RUN |
| Actual microphone: allow/deny, cancel, correction of draft, network interruption and retry without double action | NOT RUN |
| Audible Marin: first words, complete sentence, intelligibility, ordering, stop/interrupt and no stale reply over a new one | NOT RUN |
| VoiceOver: meaningful labels, focus after room/result/panel changes, reachable actions and return to play | NOT RUN |
| Physical keyboard navigation, reduced motion, muted audio and text-only access to every necessary fact | NOT RUN |

Browser WebKit emulation is not an iPhone, microphone, audible-voice or VoiceOver result. Record untested hardware/modes explicitly; do not silently mark this section complete.

## Decision record — NOT RUN

**Current decision: keep the existing default; keep the campaign optional.** Review the following after the sessions; longer playtime or campaign completion alone is not a success measure.

| Decision | Criteria |
| --- | --- |
| Consider changing the default | All six independent opening sessions are valid and compared, with experienced-player findings separate. The candidate addresses an observed weakness of the existing experience; novelty alone is insufficient. Multiple campaign newcomers express their own goals/ideas and explain actual consequences without facilitator solution hints. Their choice to continue or end has their own reason. At least one voluntary continuous campaign session demonstrates a later payoff and an actual ending. No recurring candidate-specific loss of agency, obligation to rescue, serious comprehension failure or blocking accessibility defect remains. Relevant physical checks have recorded results; any remaining gap has an explicit scope decision, never an implied pass. Record the evidence and a named release decision before switching. |
| Revise one moment and retest | The same confusion, hunt for a required phrase, missed consequence or unwanted obligation appears in two or more independent sessions. Identify the specific moment, make one bounded change and test it with fresh participants; retain earlier findings as history. |
| Remove or replace a new device | After one bounded revision, participants understand the situation but it still adds little interest or reduces their freedom. Do not compensate with more mandatory mechanics or a longer route. |
| No engagement conclusion | Missing participants, mixed/wrong variants, only synthetic sessions, insufficient voluntary later play or substantial technical disruption. Keep the default unchanged and state the missing evidence. |

Final entry: decision **NOT RUN**; supporting session IDs **NOT RUN**; counterevidence **NOT RUN**; unresolved scope/device gaps **NOT RUN**; one bounded next action **NOT RUN**; reviewer/date **NOT RUN**.
