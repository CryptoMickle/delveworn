# Visual inspection: all rooms and the Thud-home mobile overlap

Reviewed 4 October 2026. The contact sheets combine the original `2474fcb` gallery with the 14 corrected Alcove/Archive/Lift captures from the `d2dfe5e` local tree. They are a diagnostic overview of rendered UI, not new source artwork. The originals were not modified. [Manifest](contact-manifest.json) records all 48 source paths, dimensions, SHA-256 hashes and which captures were rechecked.

- [Desktop: 24 checkpoints](desktop-contact-sheet.png)
- [Small iPhone WebKit: 24 checkpoints](iphone-contact-sheet.png)

Both sheets were visually inspected. They cover all eleven configured rooms, distinct existing environments and relevant before/after checkpoints: repaired Stores, stopped Archive conduit, powered Works, freed/absent Thud, ready Lift, ready Foundry, Office authority, open Heart manifold and two completed journey states. The surface checkpoints deliberately preserve the room from which the escape occurred; the separate ending view is covered by the campaign browser tests. The sheets are not proof of every touch target, every possible item placement or physical-device accessibility.

## Specific findings

1. The original `gallery/...lift-small-iphone-webkit/lift.png` did not make the route plate discernible; the desktop counterpart also gave poor separation from the exit. The corrected `gallery-final/...lift-*/lift.png` renders a visible plate and its name left of the lift. Full-size corrected mobile and desktop captures were checked. The Archive sheet is visible on the table in the corrected source captures. This is a verified correction, not an outstanding missing object.
2. In `gallery/...thud-home-small-iphone-webkit/thud-home.png`, the fixed action dock crosses the current-goal line at the screenshot's scroll position. A targeted isolated WebKit check on `d2dfe5e` distinguishes overlap from inaccessible content. At room scroll position 272, the goal spans y=476–527 in a 568 px viewport; the dock covers its centre/bottom. At ordinary bottom scroll position 385, the entire goal spans y=363–414, and top/centre/bottom hit tests all belong to the goal. The emergency-route button remains visible. No page errors occurred. See [room scroll](thud-home-room-scroll.png), [bottom scroll](thud-home-bottom-scroll.png) and [measured geometry](mobile-overlap.json). No runtime CSS change was needed to make the content accessible.
3. No further blocker was identified from the overview and the full-size follow-ups. This does not certify every overlap or character shadow at contact-sheet scale. Human readability, physical iPhone operation, VoiceOver, microphone and audible Marin remain untested.

The diagnostic browser used a fresh synthetic `thud-home` fixture; all Living Dungeon API routes were blocked. It neither read nor changed a user's saved journey, executed world actions, nor made AI or TTS calls. [Check source](mobile-overlap-check.ts) and [contact-sheet script](make-contact-sheets.py) are retained for method review. The geometry metadata identifies the measured commit; the script's original generic runtime label is preserved as written.
