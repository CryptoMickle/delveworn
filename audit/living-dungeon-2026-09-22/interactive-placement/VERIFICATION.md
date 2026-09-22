# Interactive placement audit — 22 September 2026

Scope: all four rooms of the current free journey and its shared learning view (`/living-dungeon` and `/living-dungeon/learn`). The older tutorial/classic simulation and saved runs remain unchanged.

## Findings and changes

| Area | Finding | Correction |
| --- | --- | --- |
| People | Fixed character-specific margins stacked people when they entered the same area. | Shared presentation layout reserves room for bodies and captions, keeps feet on the floor and sorts by depth. Gate arrivals use the right side, close to the exit. |
| Door | Exit feet were too close to the foreground wall; gate support floated elsewhere. | Raised the exit onto the floor. The support is now a child of the actual exit artwork and moves/scales with it. |
| Conduit | Conduit and exit crowded the lower-right corner, especially on phones. | Conduit has its own position beside the workspace, above and apart from the exit, with a short readable label and a separate OPEN/STOPPED line. |
| Wall torch | Checked mounting, lit/unlit art and centre hit target in all rooms. | Kept the verified wall anchor and shared artwork. |
| Worktable | Multiple object captions overlapped on narrow screens. | Individual tabletop positions and selection layering; narrow screens reveal the selected item label. Correct full names remain available through inspection and the item list. |
| Dropped belongings | Objects moved to the entrance or exit still used tabletop-style positions; crowded fallback could put entrance items near the back wall. | Zone-specific floor placements avoid bodies, bench, exit, conduit and other props. Crowded items stay in their real zone and remain explicitly available in the list rather than being drawn in an unrelated location. |
| Constructions | Every construction shared the same large floating card; a gate brace also appeared separately on the floor. | Individually placed small markers, full name on selection, with attached materials represented at their target. |
| Sound and fire | Effects used generic positions instead of their source/holder. | Effects use object/holder positions; sound retains the area where it happened if the source moves later in the same attempt. |
| Small/carried items | Small hit targets and undisplayed inventory made inspection difficult on phones. | Native accessible selector contains every current-room person and object, including carried, attached and crowded belongings, with the current location. Inspection does not spend a turn. |

Coverage includes player, Milo, Gary, Kevin, Witness, Echo; wall torch, water containers, bell, exit, conduit; keys, food, rope, cloth, planks, hammer, canvas, archive boards and player-made constructions available through the item selector. Rook remains a companion illustration associated with the player, not a separate simulated target.

## Validation

- TypeScript and focused ESLint passed.
- 30 desktop Chromium / small iPhone WebKit checks passed: centre-click every drawn target, select every listed item in all four rooms, clustered people at each area, dropped/crafted objects and gate support, full expedition, separate learning save, report delivery/stopping, dark-room state/reload and save protection.
- Four further checks passed for carried fire, sound location after moving its source, and the moved/attached-object scenario after that correction.
- The expanded group audit found Milo behind the conduit when everyone moved to the workspace. Actor layout now reserves fixed-fixture space. The final full placement suite passed all 36 checks, including all four casts grouped at entrance, workspace and gate on desktop and iPhone.
- Two final archive checks passed after retaining the conduit’s visible OPEN/STOPPED state on a separate short line. Lit and unlit archive screenshots were reviewed.
- In-app local browser: inspected the bell; correct item and selected state.
- Visually reviewed baseline rooms, crowded entrance/workspace/exit, dropped objects and braced door. Small items which cannot fit are counted in the selector notice. Existing art is reused; no raster asset changes.
- No AI request, engine edit, save-format change or user-expedition mutation is part of this work. Isolated automated fixtures replay valid engine actions.
- Production build passed. Source `9e4f9e3`; deployment `dpl_9UCp5HUzLQhYd2mtYdVyCerDfEtx`, https://delveworn-8ahzyiy4z-crypto-mickle.vercel.app. Ready status verified before promotion to https://delveworn.app.
- Public-domain in-app browser check passed: new selector and placements visible, bottle and Milo open their own matching inspection headings, selection matches the depicted object. Screenshot visually reviewed. Only inspection performed; no turn, AI request, travel or save reset.
