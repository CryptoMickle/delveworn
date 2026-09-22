# Existing adventurer walking motion — 22 September 2026

Source: `0a59f6d`.

The current journey scene now passes its active walking state through `CastSprite` to the existing `AvatarSprite`. It reuses the same articulated legs, paintings and north/south orientations as Delveworn. The existing animation stylesheet is loaded directly by the shared Living Dungeon artwork so a fresh visit does not depend on visiting another game route first.

The existing movement completion/cancellation clears the gait. Reduced-motion users retain instant movement without animated legs. No game rules or save formats changed.

## Checks

- TypeScript, targeted ESLint and diff whitespace checks passed.
- All eight existing walking browser cases passed across desktop Chromium and small iPhone WebKit (`browser.log`).
- `check-animation.cjs` uses isolated practice contexts, samples both real leg transforms at two points in the existing CSS animation, checks both north/south orientations, confirms idle artwork returns at arrival, and checks reduced motion.
- Local desktop and iPhone 13 WebKit verification passed (`local-check.json`). Native touchscreen taps are used on iPhone. Local south-facing desktop and north-facing iPhone screenshots were visually inspected.
- User expedition saves were not opened or changed. No AI requests are needed for the animation checks.

## Published verification

Deployment `dpl_qk2WPcnHrmegKQBUFaQH1PkTvGAe` completed READY and returned HTTP 200 before promotion. URL: https://delveworn-l7u1r3t94-crypto-mickle.vercel.app . The exact deployment was then promoted to https://delveworn.app (see `promotion.log`).

The same animation checks passed on the public site on desktop Chromium and iPhone WebKit: both animated legs, both orientations, stop at arrival, reduced motion and no page errors (`public-check.json`). The public iPhone walking screenshot was visually checked.
