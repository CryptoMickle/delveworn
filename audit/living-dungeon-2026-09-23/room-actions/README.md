# Consequences in the room

User: too little happens in the painted room compared with conversations with Tilly.

Implemented in the current four-room journey and its separate learning mode:

- Committed NPC/player speech appears at the speaker. Proposals and failed effects cannot produce fictional dialogue or successful handovers.
- Actual object transfers, construction, wetting, extinguishing, opening/closing, release/restraint, injuries and report changes produce short visual reactions at the affected character/object. Pause, advance, dismiss and replay only affect presentation.
- Persistent health bars, ropes, material coverings and changed gates remain after the transient reaction. Loose cloth/rope/materials and constructed items use material-based native SVG silhouettes instead of a generic diamond. These are reusable silhouettes, not bespoke generated artwork for every possible player idea.
- Confirming an action closes the phone sheet and minimizes the voice portrait so the room can show the result. If spoken replies are enabled, Tilly continues speaking from a small animated portrait. Full details and voice controls remain available.
- No saved turn or rule format changed. New small loose materials are walkable; historical floor-object placements and navigation obstacles remain identical so existing recorded walks still restore. Production user storage is never accessed by the checks.

The authoritative engine resolves once before presentation. This is a visual playback of the committed outcome, not a new intermediate simulation or lip-synced character rig.

## Verification

- 39 engine/event/navigation/combat tests passed; TypeScript and ESLint passed.
- Broad desktop Chromium + iPhone WebKit coverage: 110 distinct cases across expedition, placement, walking, combat, mobile, voice and new room reactions. Failures found and resolved: ambiguous test labels, outdated test navigation to short-phone guidance, an overlong speech fixture, Safari promoting tiny loose-material hit areas over a walking tap, and Safari scrolling away during a smooth automatic room scroll.
- The broad run passed 106 cases; subsequent targeted runs verified the corrected cases. Final room/voice release suite: 24/24 passed. Final targeted walking and guide checks passed in the preceding 32-case run (31 passed; its sole room-visibility failure was then fixed and passed in the final release suite). Logs preserve this history rather than presenting it as one clean broad run.
- On phone screens, material captions stay hidden until selected, small material art has precise hit areas, and those small objects do not intercept taps while walking. They remain available through the large Things controls.
- Automatic focus on the room waits for the sheet to close and uses an instant scroll, avoiding a Safari race with the next tap. The full painted room is explicitly checked in the viewport after confirmation. Long dialogue fits inside a 320px room, including reduced motion.
- Retained local screenshots were visually checked for NPC speech, release, construction, combat and minimized streamed voice.

Browser scenarios use isolated saves and simulated AI/audio responses; no additional live provider request is required for this renderer change. No physical iPhone test was performed. Deployment verification follows below.


## Published

Production build and diff checks passed. Published source: `39d3b14`.

Ready deployment: `dpl_2RT6QpBDq2nKaPtpNZSr6mRbUunv`, https://delveworn-cw4tfrkvt-crypto-mickle.vercel.app. The staged learning page returned HTTP 200 before promotion to https://delveworn.app.

**10/10 public checks passed** in desktop Chromium and iPhone WebKit: committed dialogue/key transfer/Milo rescue/construction, replay without mutation, persistence after reload, failed attack and real retaliation, long speech on a 320px screen with reduced motion, streaming voice continuing with the room exposed, and changing walking direction under the moving sprite. Public screenshots retained and visually inspected. These checks use isolated practice data and mocked interpretation/audio endpoints; they do not alter the user's expedition or exercise a new model/provider.
