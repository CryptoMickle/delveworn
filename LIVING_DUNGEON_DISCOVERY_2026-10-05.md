# Living Dungeon: stairs, river and hidden court

Current scoped request: expand the one connected Living Dungeon journey with a downstairs room, a password chest, alternate wall and mouth passages, a Kenyan savanna river crossing, and a court where a guest can earn a king or queen role. The player’s creativity remains central. New game text and tests are English.

## Delivery boundaries

- Rooms 12–15 are optional branches of the existing journey. The original rescue and all historical journeys remain playable. No automatic victory or teleportation of absent companions.
- Existing current saves opt in through **Explore new paths**. Their exact earlier bytes are backed up before an explicit replay boundary adds new things. New campaigns include the paths. Historical unmarked replay remains identical.
- The wall opens to a short landing ledge; high tower falls are not made harmless. Real tools, loose materials, risk and return routes matter.
- The speaking lock accepts an actual correct guess as well as a learned answer. AI sees only recorded clues, not the unread password. Contents are finite and remain local until collected.
- River supports, food, crocodile distraction and animal cooperation are physical state. Reaching the bank and mounting are actual actions, not claims in dialogue.
- Court recognition requires a real local ruler’s consent. A physical crown theft does not confer a recognised title.

## Implementation and checks

1. Implement connected rooms and checked operations, optional companionship, reading and strict AI transport.
2. Add painted backgrounds and props, preserve native sprite proportions, and stage truthful approaches/results, crossing and riding.
3. Check complete synthetic play through all routes; verify exact historical replay and backup failure/conflict behaviour.
4. Check desktop and small iPhone browser flows and visually review each new room. These are controlled automated tests, not physical devices or evidence of human enjoyment.
5. Run types, affected lint, appropriate regressions and production build. Publish the checked candidate only.
6. Reserve at most two real planner requests (four upstream attempts including bounded server repairs) in a new recorded batch. Verify actual creative interpretation and compact password/river transport. No audio tests are needed; Marin, models and quotas remain unchanged.
7. Record final evidence, public version and limitations. Stop this finite delivery without inventing further features.

Status: code `6fe92d8` builds successfully. The first unpromoted production candidate is READY (`dpl_4xs79r2EV4qvUkVvbCoXm62Tchr6`), but is not published to delveworn.app. All 39 targeted discovery checks and 28 unique local browser cases passed. The broader suite is 1336/1338, with both failures independently reproduced unchanged on `bb9dcf5` (see BASELINE_REGRESSIONS.md).

The first actual password request returned HTTP 200 with one observed provider attempt, but `source: unavailable`, `failureCode: format`, `validationIssues: provider-json`. No action was executed. Its closed original evidence is retained under audit/living-dungeon-discovery-2026-10-05/live. The upstream body was not retained, so the exact cause is unknown. An offline capture found the request instructions/schema echo leaves only 1,171 bytes below the prior 128,000-byte pretty-JSON envelope limit. A bounded response-reader correction and fixed safe diagnostics are being checked. The one remaining confirmation stays within the original total cap of two requests/four provider attempts; the independent actual river request will not run in this batch. No speech or transcription calls are used.
