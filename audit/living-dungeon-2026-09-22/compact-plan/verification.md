# Compact plan review

The main expedition now has one review heading, an explicit not-yet-executed label, visible grouped action intentions, side-by-side before/after health and energy, room/target/report consequences, then the existing approval control. Numeric costs and remaining amounts remain visible. Per-action energy changes, reaction explanations and recovery guidance share an expandable explanation. The tutorial's detailed resource explanation remains unchanged.

Consecutive waiting is grouped only for display. The approved plan still contains every original WAIT and its costs. A separate turn list exposes every movement/action. Removing a waiting group removes precisely that group; removing the only group returns to planning without committing an empty plan. Non-WAIT steps retain individual removal.

No engine, scenario, AI protocol or save changes. Player actions still require approval. Keyboard focus remains on mind-current-plan, and existing arrow-key protection remains in place.

Validation in progress: PC and small iPhone checks for exact eight-turn waiting, group removal/no execution, forecast health/energy, direct rescue damage, layout/keyboard, and AI failure handling. TypeScript and ESLint pass.

## Verification results

Code 5bddec8. Eight existing PC/small-iPhone tests passed (decision layout, keyboard/focus, AI failure, player-built rescue and direct-rescue health loss). The two new waiting tests initially omitted re-entering text for their second request, so the intentionally disabled button timed out. Fixed the test fixture only; both passed on rerun. Ten distinct browser cases pass. TypeScript, ESLint and diff checks pass.

Desktop and small-iPhone plan screenshots were visually inspected: costs remain legible, no horizontal overflow, approval adjacent to the forecast, and waiting appears once while all eight turns remain available. The final waiting test actually commits eight turns after approval, while removal and review advance zero turns. Existing tests verify 40→37 health forecast matches execution.

Production deployment pending. Next product work: make report status and its source understandable before Echo; the existing public AI report goal remains unsolved, with a measured first-plan rejection followed by repair timeout.

## Published

Ready dpl_128bdJHjgNeAqSEJWx5XnHzkZKzF, https://delveworn-fttggm9ca-crypto-mickle.vercel.app, delveworn.app alias verified. Read-only inspection of the user's production expedition confirms Milo remains free in chamber 1 at turn 13, health 40/40 and energy 14. No production actions were executed.
