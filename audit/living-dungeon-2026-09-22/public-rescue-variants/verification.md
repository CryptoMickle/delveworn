# Public rescue variants and tactical context

Code 7b6e0a3. Isolated evaluator accepts an explicit uint32 seed and records current geometry alongside each production response. Existing default and direct evaluation remain unchanged.

## Before this change

The previous staged check (seed 20260922) succeeded with 19 turns, 18 health and zero energy. Two distinct additional expedition states were tested once each on the previous production code:

- Seed 42: altered lantern/scribe positions; stage one 3746 ms, 10 turns, 12 health; stage two 8937 ms, nine turns, three health. Total 15 health, zero energy.
- Seed 43: base lantern/scribe positions but different previous rooms/resources; stage one 9129 ms, 10 turns, 12 health; stage two 7213 ms, nine turns, 12 health. Total 24 health, zero energy.
- All four proposals accepted on first attempt, with actual witnessed RELEASE and actual delivered rescue report; guardian unharmed; preview and replay match.
- These are three seed histories covering two report-room placements, not three distinct report-room geometries. Manual reference validated in all three: 22 turns, nine health, two energy (`references.log`).

## Change

Rook receives current guard visibility using the game's actual visibility function, current hidden state, alert, hazards and the legacy guard reaction boundary. This context is descriptive, never a prediction that future movement is safe. Director requests still receive only public antagonist knowledge and eligible families.

Instructions prefer avoiding repeated guard hits over saving a small amount of energy unless the player specifies otherwise. They suggest considering a nearby distraction while preserving the requested witnessing, and explain that distracting the needed reporter can delay delivery. No fixed seed route or automatic action was introduced; all plans still require goal validation, cost preview and player approval. No engine, save format or scenario geometry changed.

37 relevant tests, TypeScript, ESLint and whitespace checks passed. The new context test covers visible, hidden-but-adjacent and distracted guards, old reaction rules, hazard state, immutability and director separation. UI is unchanged from the previous visually checked delivery.

## After change

Ready dpl_HYJJhnKttUtfhiFmMRkHd1cypeUk, https://delveworn-mtbrj6kcs-crypto-mickle.vercel.app; delveworn.app alias verified. Original production save remains chamber 1, dark, turn 13, health 40/40, energy 14, potions 3, trust 5, Milo free.

One matched evaluation per seed, with no repeated attempts:

- Seed 42 completed both stages: stage one 6082 ms, 11 turns, three health, two energy; stage two 7274 ms, 10 turns, 12 health, zero energy. Actual rescue report delivered, guardian unharmed, preview/replay match. The rescue itself saves nine health, but delivery spends nine more: total health remains 15 and energy rises from zero to two. No overall efficiency improvement is demonstrated.
- Seed 43 first generation timed out at 12001 ms (12038 ms server total); no AI plan executed and no stage two attempted. Failure preserved in seed43-after.json/log. Do not count the fallback as AI or run unchanged requests until they pass.
- Richer factual context is published, but improved overall reliability is not established. Next priorities should include accurate preview evidence and interrupted follow-up flows, rather than further prompt/deadline churn.

Review also found Rook can name a scribe in her sentence even when the actual RELEASE observer is the guardian. Goal validation proves a surviving witness exists, not the identity named in prose. The interface currently only groups all observations under “MAY SEE YOUR ACTIONS”; a future preview should distinguish the actual rescue witnesses/report delivery from model prose.
