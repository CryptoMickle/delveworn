# Fallen journeys remain readable, with a clear route back

Code a969df8. Existing engine rules permit only recovery after falling. The UI now explains that restriction, removes unusable plan controls, disables lesson changes and maneuver use, and keeps figure inspection, source details and traces readable. Remaining steps in a fatal plan are hidden until recovery clears that saved plan. Recovery also clears local autoplay and pending teaching. No engine, scenario or journal migration was changed.

The client already guarded askRelic against fallen status; the visible controls had been a silent dead end. The server now also rejects all four AI tasks before cache, rate authorization or provider work. The fallback contains no plan, teaching, family or usage, and gives the same recovery guidance.

## Evidence

- 13 AI/server unit tests passed. All four task kinds submitted through handleMind using a real replayable fallen save: zero authorizer calls and zero provider calls, unchanged input save.
- Six browser scenarios passed on desktop Chromium and small-iPhone WebKit; two additional runs captured the Rook reading state.
- New fixture falls on turn19 during an unfinished 20-step plan. Inspecting Gary and reading Rook/Traces do not rewrite storage. Recovery yields only one new revision, clears the plan, preserves turn19, and stays at24 health after reload. AI interception observes no calls.
- Previous potion/recovery checks continue to pass.
- TypeScript, ESLint and diff checks passed. An initial type command ran from the wrong directory and printed compiler help; the correct frontend run passed.
- Mobile Rook reading screenshot visually reviewed: disabled correction and teaching controls, readable guidance and memory/source information, no overflow.

## Production

Ready dpl_H63XTJPMSbkmYtyU4A8hNSSc39Yu, https://delveworn-gbhzaqjhs-crypto-mickle.vercel.app. delveworn.app alias verified. Read-only user's original journey remains Milo free, dark turn13, health40, energy14, potions3, trust5. Rook reflection remains available in that playing state. No production actions or real AI calls made for this change.
