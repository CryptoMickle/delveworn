# Wall-mounted torch — 22 September 2026

The main journey rendered the object named “Wall torch” as a floor brazier. The earlier freeplay used a simplified stick-and-flame symbol. Both now share a painted wall torch with an iron backplate, positioned on the back stone wall. Lit and unlit artwork keep the shaft and mounting aligned. The unlit artwork has a charred head without flame; the old blanket greyscale/dimming filter is removed. Inspection shows the same current state in a larger image. The location reads “Back wall” instead of “Worktable”.

Applies to all four journey rooms, the learning mode, and earlier single-room freeplay. The engine's existing workspace zone, burning state and save formats remain unchanged. Earlier classic floor braziers are unchanged.

## Assets and generation

Built-in imagegen mode. Unlit was generated; lit was edited from that exact image. Original PNGs are 1024×1536 with true alpha and matching coordinates. Only delivery resolution/format optimized with sharp; no painted content edited outside imagegen. Each WebP is 512×768 with alpha preserved.

- Unlit source: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-43e13047-41bd-4e0a-a778-21ec716b90bd.png`
- Lit source: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-e7aadbda-a103-41c1-a746-98d8e9902ff5.png`
- Project: `frontend/public/living-dungeon/items/wall-torch-unlit-v1.webp` (32,324 bytes).
- Project: `frontend/public/living-dungeon/items/wall-torch-lit-v1.webp` (55,546 bytes).

### Final unlit prompt

Use case: stylized-concept. Asset type: transparent-background game prop for Delveworn, a hand-painted dark fantasy dungeon. Make one EXTINGUISHED WALL TORCH in a clearly visible medieval wrought-iron wall mounting, not a floor brazier. A short weathered wooden torch shaft with a thick soot-blackened wrapped cloth head, gripped by an iron ring and a short projecting iron support attached to a narrow vertical diamond-ended backplate with two large rivets. The backplate must make it unmistakable that the torch is fixed to a stone wall. No stand, no feet, no bowl, no candle. Dead black burnt cloth head: absolutely NO flame, glow, sparks, red embers or smoke. Hand-painted fantasy RPG prop, tactile wood, worn dark iron, broad highlights readable as a small sprite; match warm painted dungeon stone, goblins and the recent oak workbench. Front view with subtle three-quarter depth, same scale along entire body, hardware clearly visible beside and behind shaft. Neutral warm-brown and cool blue-grey shading, no illuminated environment. Portrait 1024x1536 PNG canvas. Keep torch including mounting in the middle lower portion of canvas, shaft lower end near y=1420, charred head at y=440, overall width about 460 pixels centered at x=512. Leave the upper 350 pixels EMPTY AND TRANSPARENT to reserve room for a future burning-flame variant. This empty headroom is important: do not crop tightly. Whole hardware and shaft must fit. GENUINELY TRANSPARENT alpha background, no wall or bricks painted into image, no environment, no floor or ground shadow, no text, no labels, no border, no checkerboard pattern. One single prop only.

### Final lit edit prompt

Use case: precise-object-edit. Input image 1 is the EDIT TARGET: the extinguished wall torch sprite. Make the matching LIT variant for a fantasy dungeon game. Keep the exact same 1024x1536 canvas, same camera, exact same shaft, iron mounting, rivets, backplate, coordinates, silhouette and scale. Change only the charred torch head to have an orange-gold flame rising from it into the empty upper area (tip around y=110), with warm light on the existing wood and metal. Hand-painted textured fantasy RPG art, flame readable at a small size. The bracket and shaft must stay pixel-aligned to the original. Preserve genuinely transparent alpha everywhere around the torch, no dark rectangle or painted wall, no floor, no environment, no text, no border. Avoid broad hazy halo; only very tight flame glow. Whole flame must fit on canvas.

## Verification

- TypeScript and focused ESLint passed.
- In-app visual check: the torch rests against the back wall, stays above the floor seam and opens its correct inspection panel.
- Ten existing checks passed on desktop Chromium and small iPhone WebKit: main four-room progression, isolated guide, earlier freeplay rescue/construction, and extinguishing the torch while stopping an archive report.
- State regression checks verify lit artwork before pouring, unlit artwork and matching inspection afterwards, darkness, the back-wall label, and unlit artwork after reload.
- Visually reviewed the desktop lit archive, mobile unlit archive, Watch Room in the in-app browser and Kevin’s Stores. Both states remain on the wall with matching mounting positions. No real AI request or change to the user’s saved expedition.
- Production build passed. Source `53100e5`; deployment `dpl_FA8PT2oM5rMHJFnXaoWPdBypHfZ8`, https://delveworn-75payqirt-crypto-mickle.vercel.app, promoted successfully to https://delveworn.app.
- Public-domain visual check passed: painted torch is mounted on the wall, inspection opens the matching image and says “Back wall · wooden, burning”. No game action or save reset performed.

