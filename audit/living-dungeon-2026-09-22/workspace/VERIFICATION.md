# Painted workspace — 22 September 2026

The workspace was only a floor label. It now has a painted oak workbench, with the existing water vessels and bell placed on its actual upper surface. Bench and objects share a coordinate frame so their alignment survives the taller mobile room. Their world sizes are unchanged. Loose items leave the tabletop when carried or attached; none are baked into the bench art. The report conduit stands beside the bench instead of overlapping it. The same bench is used in the main journey, learning mode and earlier freeplay.

The bench illustrates the existing worktable location; no new game object or engine behavior is introduced. Saves, inventories and AI rules are unchanged. Other materials retain their existing inventory presentation.

## Asset

Built-in imagegen, transparent PNG source: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-0df6948d-6787-4757-bd1c-8c5464a2bdf3.png` (1942×809, alpha).

Project asset: `frontend/public/living-dungeon/items/workbench-v1.webp` (900×375, alpha preserved, 87,066 bytes). Original image untouched; only delivery format and resolution optimized.

### Final prompt

Use case: stylized-concept. Asset type: a transparent-background environment prop sprite for Delveworn, a hand-painted dark-fantasy dungeon game. Create ONE EMPTY, sturdy medieval wooden workbench, a low wide rectangular trestle table made from old dark honey-brown oak planks, chunky legs, a lower crossbeam, a few small dark forged iron corner brackets and rivets. The tabletop must be COMPLETELY EMPTY, broad and clearly visible, so separately rendered game items can be placed on it. No fixed tools, no loose boards, no bottles, no rope, no cloth, no books, no drawers containing things. Framing: isolated whole table, horizontally oriented, long front edge roughly horizontal with only a very subtle three-quarter angle showing the right end; elevated dungeon-game camera about 35 degrees above the tabletop, clear view of the upper working surface and the front two legs. Wide silhouette about 2.4 times as wide as high. Show all legs fully, no cropped edges. Rich hand-painted fantasy RPG texture and soft brushwork to match painted goblins, adventurers and mossy stone dungeon rooms; broad simple forms readable when reduced to 100–300 pixels wide, avoid glossy photorealism. Warm torchlight from upper left, subtle cool reflected light on the right; worn plank grain, saw cuts and dents but no writing or markings. GENUINELY TRANSPARENT alpha background, no room, no scenery, no ground plane, no floor, no backdrop color, no checkerboard pattern. A restrained contact shadow directly beneath the feet only. Object centered, about 5% padding to left/right silhouette edges, no text, no labels, no border, no glow. Deliver a PNG with true alpha.

## Verification

- TypeScript and focused ESLint passed.
- Ten existing desktop Chromium / small iPhone WebKit checks passed: four-room progression, guide, earlier freeplay rescue, constructed objects and archive report/darkness state.
- In-app visual check: water jug and bell both selectable on the table; correct inspection information shown.
- Visually reviewed mobile Watch Room and desktop dark Archive screenshots. The bench is visible, labels remain readable, carried objects leave the surface, and the conduit stands clear of the bench. No actual AI requests or user save resets.
- Production build passed. Source `686dc7d`; deployment `dpl_2hjA68rikwPPbyTC7bBRSCfj6xzG`, https://delveworn-j1h7l1gi3-crypto-mickle.vercel.app, promoted successfully to https://delveworn.app.
- Public-domain visual check passed: bench and tabletop objects load, both water jug and bell are selectable, and the matching inspection panel opens. No game action or save reset performed.
