# Combat in the free expedition

Status: combat and the mobile refinement are published and checked on delveworn.app.

- 41 journey unit/API tests passed, including 11 combat regressions: preview/actual parity on hits and misses, defence opening expiry, disarming, retaliation, retreat, surrender, defeat, non-combat alternatives, ownership, legacy replay and report/Echo consequences.
- 30 browser tests passed on desktop Chromium and iPhone SE WebKit: combat and defeat, full four-room journey, existing saves, mobile panels, free movement and redirection. Screenshots in `e2e/`; visually inspected iPhone preview and after-retreat scene.
- TypeScript and focused ESLint passed. Also fixed an existing function-order lint error in the touched client without changing dictation behaviour.
- Independent replay check compared eight v1/v2 journals (all four rooms, with and without free walking) against the prior source engine at HEAD. All exact world comparisons passed.
- No player production save was opened. Browser tests have isolated contexts and preserve a separately seeded main expedition while exercising practice.

First iteration uses turn-based combat with engine-controlled damage, existing character artwork and explicit previews; no new sword-swing animation or healing system. Walking itself remains free exploration and does not disengage combat. Sword is equipped gear, not an infinite crafting resource or a substitute for Milo's key.


## Real AI and production checks

- Combat engine source: `cdaa631`. First deployment: `dpl_6dKGZGqdeYSMmFTNsYLUnpLWbF3E` (`delveworn-qwxnwkugv-crypto-mickle.vercel.app`). Vercel production build and staged page returned successfully before promotion.
- Three real AI interpretations against the staged deployment use one isolated journal: sword attack → disarm → retreat. Every returned proposal validated and was replayed using a controlled test roll. Gary health12→7; player24→21→20; successful retreat leaves player20, Milo bound, gate closed and no active enemy. See `ai-request-*`, `ai-response-*`, `ai-proof-*`.
- Public check: five tests passed on delveworn.app (four desktop/iPhone combat and defeat checks plus one real-AI iPhone interaction); one duplicate live-AI desktop case was deliberately skipped. `public-tests.txt`. The real public AI returned a playable strike; no practice save changed before approval, approved damage persisted after reload. Public screenshots were visually inspected.
- Visual QA identified that combat shortcuts could sit behind the mobile dock. Follow-up source `9c5b1b0` moves the four choices (Strike/Guard/Disarm/Retreat) to the top of the mobile Tilly panel. A compact health row stays with the room. Four focused browser checks passed, including explicit iPhone viewport assertions for both top and bottom button rows. See `mobile-fix/`.
- Live AI browser checks are opt-in only (`LIVING_DUNGEON_LIVE_AI=1`); normal test runs incur no provider requests.


Final published source: `9c5b1b0`; deployment `dpl_9yTQXesjMfXmrLfBBKPfYRGNc1vD` (`delveworn-j8ounia4x-crypto-mickle.vercel.app`). Production build passed, staged `/living-dungeon/learn` returned HTTP200, then the exact deployment was promoted. Four final public browser checks passed on desktop/iPhone, including visible combat choices without extra scrolling, unchanged seeded main expedition and explicit restart confirmation after defeat. See `public-final-tests.txt` and `public-final/`.

All development changes are local commits on `codex/mind-beneath`; no external messages or competition submissions were made. Existing user-owned browser storage was never accessed. Reload an already-open tab to load the new client rules.
