# Reporting status and Echo evidence

Code b73e205. A compact public-status panel now appears below the room before the player makes the next decision. It distinguishes no observed reportable action, an observation not yet sent, preparing a report, a pending report, actual delivery, and a closed conduit. Witness names stay visible; expandable evidence lists each witness's status, observed actions and delivered-report count. A relevant departure warning explains that surviving witnesses may report when the player leaves through an open route.

The projection uses public facts, linked observations, actual reports, the existing inference function and the existing boss composer. Repeated reports from one room remain one independent room. Future Echo possibilities are explicitly conditional on the evidence now available; the current Echo's actual components and their originating rooms are listed separately. Closing a conduit does not recall delivered reports. Private teaching neither adds public evidence nor changes this projection.

Also fixed two causal-history errors: extra numbered witnesses were omitted, and Rook's public actions were always labelled as player actions. Pending reports held by defeated witnesses no longer appear to be moving.

No engine, scenario geometry, save, AI protocol, model or rate-budget changes. The difficult public-rescue AI request remains unresolved; this UI does not count a pending report as goal completion.

## Checks

- 13 unit tests pass: sight→queue→delivery→closed-route distinctions, private-learning independence, pure read-only projection, defeated witnesses, extra witnesses, repeated versus independent evidence, actual versus prospective Echo components, and attribution to Rook. Existing rescue/migration/replay tests in mind-decisions pass too.
- 14 browser scenarios pass on PC and small iPhone. Five actual journal-based states (empty, seen, pending, delivered, closed) restore exactly and render matching status. Opening evidence changes neither revision nor turn. Existing rescue/scoped-history and direct-damage checks pass.
- TypeScript, ESLint and diff checks pass.
- Pending and closed small-iPhone screenshots visually inspected: named witnesses, delivered-report persistence and conditional Echo evidence are readable without horizontal overflow. Details remain collapsed by default.

The initial unit fixture attempted Storm without compiling the walk into range; corrected the fixture to execute the real compiled plan. An initial standalone helper invocation from the repository root could not resolve tsx; rerun from frontend succeeded. Neither was a product failure.

Production verification pending.

## Published

Ready dpl_4gigRSihTezxTmRZhgAmVfcoBo29, https://delveworn-a31kpoxue-crypto-mickle.vercel.app, delveworn.app alias verified. Read-only production inspection confirms the player's existing expedition is unchanged: chamber 1, turn 13, Milo free, 40 health, 14 energy. That quiet room has no hostile reportable observation, so the new status panel correctly remains absent there.
