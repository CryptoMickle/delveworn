# Nell remains a choice after the record is recovered

ExpeditionChoices previously disappeared as soon as the room was solved. In Nell's archive, reading the record completes the room, so the visible optional rescue disappeared while Nell was still bound. Players could still find RELEASE through inspection, but the promised choice was no longer offered beside the objective.

The completed archive now offers an explicitly optional rescue while Nell is alive and bound. The record remains recovered. Selecting the rescue creates a costed preview; cancelling it keeps the choice available, and executing it frees Nell without changing the completed record objective. The card disappears after rescue, retreat or defeat.

The authored chapter choices are also restricted to the first six rooms. Later generated archive/story rooms no longer inherit Nell-specific copy or first-expedition choice cards. Engine rules, room generation, family-level character identities and saves are unchanged.

## Verification

- TypeScript, ESLint and whitespace checks passed.
- Eight PC/small-iPhone browser checks passed (3.4 minutes): full six rooms through Echo and into continued play; preserved original/separate saves; initial campaign explanation; optional Nell preview, cancellation, execution and replayed reload.
- The full-expedition path intentionally leaves Nell behind after taking the record; the dedicated optional-rescue path frees her afterwards. Both choices preserve the record objective.

Code 4213e46. Desktop and small-iPhone optional-rescue screenshots visually reviewed; desktop conclusion also reviewed. Production Ready: dpl_J9tNkcPfeV9rL7wnKBCgv35U8fEJ, https://delveworn-3xkxoxlxn-crypto-mickle.vercel.app; delveworn.app alias verified. Read-only original-save check: chamber 1, dark, turn 13, Milo free, health 40/40, energy 14, potions 3, trust 5. No actions taken.
