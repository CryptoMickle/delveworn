# Witness and character movement

User request: use an original Delveworn monster for Witness, and make the characters move on the room map.

## Implemented

- Witness now uses the original Miss Morgue zombie painting and the existing Delveworn cutout. Inspection uses a close face crop from the same painting. Shared earlier room/tutorial views also receive the same Witness identity; the separate Last Witness captive is unchanged.
- The current four-room journey and its separate practice mode have distinct idle acting for the player, Gary, Milo, Kevin, Witness and Echo: breathing, weight shifts, cautious leaning and watchful swaying, with different rhythms. Talking briefly changes the speaker's acting. Bound characters struggle gently in place, distracted characters lean to listen, yielded characters settle, and defeated figures stop moving. Ropes and condition overlays move with the body.
- Tilly keeps her existing independent wing and hover animation. Player walking keeps the existing articulated legs, route-based facing and mid-walk redirection. Idle acting is disabled while walking.
- The animated body is separate from the fixed click target, name, health bar and fairy. Grounded poses pivot near the feet and have a small floor shadow. Reduced-motion settings stop ambient acting.
- These are cosmetic movements within the character's current spot, not autonomous roaming or new turns. No model requests, encounter rules or saved data formats change. Witness's new silhouette uses separate drawing proportions; historic room layout and navigation footprints stay unchanged so existing walks remain valid.

## Verification

- TypeScript and ESLint passed.
- 25 navigation, room-event and combat unit tests passed (`unit.log`).
- 12 new browser checks passed on desktop Chromium and iPhone WebKit (`first-check.log`): movement actually changes the rendered transform while the click target and save stay fixed; all four rooms; matching Witness portrait; reduced motion; confirmed release vs preview; and a defeated character remaining still.
- Local screenshots retained in `local/`. Witness in the room and the face portrait were visually inspected on phone, along with the Watch Room on desktop.
- 54/54 placement, walking and room-result regression checks passed (`regression.log`) across desktop Chromium and iPhone WebKit. This includes dense groups at every room area, mid-walk redirection, speaking/key handovers, committed rescue, combat damage and old saves. Total local browser checks: 66/66.
- Production build and diff checks passed (`build.log`). Deployment verification follows below.

All browser checks use isolated storage. Live provider calls and the user's production expedition are not used.

## Published and checked

Source: `24403b3`. Ready deployment: `dpl_32wbVWt7bCzkzQX8zY9dEbWF9qdM`, https://delveworn-k0l518mxg-crypto-mickle.vercel.app. Staged practice returned HTTP 200, then this deployment was promoted to https://delveworn.app.

14/14 public checks passed on desktop Chromium and iPhone WebKit (`public.log`), covering all four casts, original Witness art and matching portrait, fixed hit targets, unchanged saves, reduced motion, release only after confirmation, defeat and redirection during walking. Public phone screenshots retained in `public/`; the Witness room and portrait were visually inspected. No physical iPhone test was performed.
