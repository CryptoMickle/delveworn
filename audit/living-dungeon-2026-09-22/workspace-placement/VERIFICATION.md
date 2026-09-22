# Workbench placement — 22 September 2026

The bench was anchored at 94% of the room height: its feet overlapped the foreground wall or staircase. It is now anchored at 78%, on the walkable floor, with width reduced from 360 to 300 painted-world units. The bottle and bell retain their own world dimensions and remain attached to the bench’s tabletop coordinate frame.

A soft contact shadow grounds the feet. The wood is less bright/saturated and dims further with the room’s actual darkness. The bench renders in front of the back row, while characters at the entrance render in front of the bench. Character names and states now sit above their heads, where the furniture cannot obscure them. The workspace label follows the bench instead of staying at the bottom edge.

The existing painted asset is reused without raster edits. Changes apply to the four-room journey, learning mode and earlier single-room freeplay. No game mechanics, item locations in the engine, saved possessions or save formats changed.

## Verification

- TypeScript and focused ESLint passed.
- Ten existing desktop Chromium / small iPhone WebKit checks passed: four-room progression, isolated learning mode, old freeplay rescue/construction and the archive’s darkness/report state.
- Four follow-up checks passed after correcting labels/depth ordering, covering all journey rooms and the dark archive on both platforms.
- Visually reviewed the Watch Room, Kevin’s Stores, Echo and dark Archive. The feet clear the front wall/stairs, names remain readable, the tabletop items sit on the surface, and the dark-room bench follows the lighting.
- In-app browser: bottle remains selectable on the repositioned tabletop. No actual AI request or mutation of the user’s expedition.
- Production build passed. Source `924780c`; deployment `dpl_FsivtttTyZEbWTUPJ6hFuqmwN8DG`, https://delveworn-r9e5acc6z-crypto-mickle.vercel.app, promoted successfully to https://delveworn.app.
- Public-domain visual check passed. The bench sits on the floor clear of the front wall, all labels remain visible, and both bottle and bell open the correct inspection information. No gameplay action performed.
