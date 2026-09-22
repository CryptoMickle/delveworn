# Checked rescue evidence in the tutorial

The tutorial and room preview now reuse the expedition's deterministic RescuePreviewPanel. The player sees which guard/scribe witnesses the rescue and whether that actual report arrives, beside health/energy remaining and the approval button. Captives remembering their own rescue are explained separately in the expandable all-action witness list.

The tutorial tells the player what to check. Generic outcome/report sentences are omitted only when the specific rescue evidence replaces them; other consequences and the full witness list remain expandable. Plans are still previews, and neither inspection nor requesting a plan performs the proposed actions.

The existing full tutorial test still expected the older detailed resource-card layout despite the current compact layout. Assertions now verify the actual before/after totals, health loss and remaining energy, and open the existing cost details to verify the distraction's two-energy cost. New assertions check hidden Milo rescue evidence and unchanged revision for AI previews.

## Checks

- TypeScript, ESLint and whitespace checks passed.
- Full PC/small-iPhone tutorial and room-preview browser suite passed (12 cases, two minutes). Includes report-route comparison, Echo attack comparison, both room views, inspection, preserved expedition storage, optional AI failure and a late reply after restart.
- Desktop and small-iPhone checked-rescue screenshots visually inspected: full health remains 40, Rook energy changes 16 → 14, no guard/scribe sees the rescue, no rescue report delivered. Approval remains separate.
- Shared evidence logic already passed the entire 465-test suite in milestone 15; this change only wires that checked UI into the tutorial. No rules, save format, scenario, AI instructions or network contract changed.

Code d1cae8e. Production Ready: dpl_4wFoB7Rxhb69XgtTCd3G6bV85NFw, https://delveworn-i6v4f1v2p-crypto-mickle.vercel.app. delveworn.app alias verified. Read-only original-save check: chamber 1, dark, turn 13, Milo free, health 40/40, energy 14, potions 3, trust 5. No actions taken.
