# Potion and recovery clarity

Code 9aba775. No engine, scenario, save or AI-contract change.

The action dock now shows the capped potential potion healing, one potion consumed and one turn taken. Full health and empty inventory have explicit disabled labels. The plan explains that its health total includes damage in response. With healing but zero net health change, it says “Health unchanged overall”.

The fallen recovery card is first in the decision column. It explains entrance position, 24 health, 12 Rook energy, no potion refill and preserved room consequences.

## Verification

- 21 audit/campaign unit tests pass, including preservation on recovery and byte-exact historical state fixtures.
- Four browser cases pass across desktop Chromium and small-iPhone WebKit.
- Potion test uses a replayable injured journey at 37 health: potion heals 3, guard deals 3, final health37, potions3→2, one turn spent. Preview does not write the save; explicit execution and reload match.
- Fallen journey returns to entrance (2,6), health24/energy12, unchanged potion inventory, room turn, guard and reports, with one new scar. Reload matches.
- TypeScript, ESLint and git diff checks pass. Both mobile cards visually reviewed without overflow.
- No actual AI request was needed for these changes.

## Production

Ready dpl_384KfLds8hZcAvqs2CShqAc9jUyP, https://delveworn-2k8zqvs3p-crypto-mickle.vercel.app. delveworn.app alias verified. Read-only original journey: Milo free, dark turn13, health40/40, energy14, potions3, trust5. The disabled potion now correctly says “Health full”. No actions taken.
