# Kevin’s room: remove background fire — 22 September 2026

The old borrowed room painting contained four decorative green fires that could not be inspected or extinguished. The new Living Dungeon background removes the two sconces by the back door and the two braziers by the foreground stairs, together with their green glow. Stonework replaces each fixture. The central emblem, door, stairs, chains and other scenery retain their composition.

Only Kevin’s journey-room art reference changes. The separately rendered interactive wall torch retains its lit/unlit states. The original background used by the older Delveworn game is preserved. No engine, save or inventory changes.

## Asset

Built-in imagegen, precise-object-edit mode. Source reference: `frontend/public/dungeon/rooms/original/orc-1-thud.webp`.

Generated original: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-f04afe39-5962-4d8f-8a43-b256a3184820.png`.

Project asset: `frontend/public/living-dungeon/kevin-room-v1.webp`, 1536×1024, 428,692 bytes. Converted to WebP at quality 90; no further raster edits.

### Final prompt

Use case: precise-object-edit. Input image 1 is the EDIT TARGET: the existing empty painted dungeon room background for Kevin's Stores in Delveworn. Remove ALL FOUR green-flame light fixtures that are baked into the scene: two wall-mounted sconces flanking the upper central door (around x=592,y=70 and x=945,y=70), and two foreground braziers beside the lower stairs (around x=549,y=845 and x=979,y=845). Remove their flames, metal holders, pedestals and green light halos/reflections caused by these four fires. Reconstruct continuous matching stone masonry at the back wall, and matching stone floor/front wall beside the stairs where they were. Preserve the exact 1536x1024 canvas, original camera/perspective, positions and proportions, central skull door, large circular floor emblem, stone stairs, cracks, moss, chains, banners, barrels, shields, bones and all other details. Keep the same hand-painted dark fantasy game style and sufficient soft neutral ambient light to clearly read the entire floor. Keep natural dark mossy green stone tones but remove luminous green fire highlights. No new light sources, no torches, no flames, no lamps, no glowing objects, no props added. No characters, no furniture, no labels or interface. Preserve the rest of this scene as closely as possible. Opaque room background, not transparent.

## Verification

- Visually inspected generated background: all four green fires, holders and their green highlights removed, with coherent stonework.
- Focused ESLint passed.
- Existing full four-room progression passed on desktop Chromium and small iPhone WebKit.
- Visually reviewed Kevin’s room on both platforms: no decorative green fires remain, the interactive orange wall torch is still visible, and all characters and the bench remain aligned.
- Production build passed. Source `6ab9815`; deployment `dpl_BWHue6ongj9iZ2ek9yPKcXW2EoKN`, https://delveworn-6nbvu1bzs-crypto-mickle.vercel.app, promoted to https://delveworn.app.
- Opened the actual public-domain WebP in the in-app browser and visually verified that all four decorative fires are absent. The complete room composition was checked in isolated desktop/mobile progression tests; no production gameplay or save changes.

