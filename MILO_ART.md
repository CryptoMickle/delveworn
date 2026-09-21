# Milo Wrongturn and the Echo boss

21 September 2026. Milo replaces the first cartographer's generic presentation in The Living Dungeon and its tutorial. The historical name Ilyr remains in saved simulation state; presentation aliases expose Milo consistently in inspection, operation descriptions, AI entity context, witnesses, facts and his bound echo.

Milo is a gnome cartographer with brass spectacles, a blue coat, an ochre scarf and an overfilled map pack. His opening line is “I’m not lost. The corridor is.” His tutorial introduction explains that Gary caught him measuring the exits. After rescue he says “Thank you. I’m marking this room ‘avoid’.” The board keeps his name visible and shows BOUND/FREE separately.

Milo's introduction and lines are authored character writing. They do not add map rewards, new AI calls, dialogue mechanics or new abilities. Saved identities, rules and game progression are unchanged; other captives keep their identities. The Echo captive uses a faded version of Milo's art, distinct from the boss.

The Echo boss now uses Delveworn's **existing The Chairman Below** artwork through the existing EnemySprite component (type 3, tier 4). This matches the room's existing Chairman Below painting. The player retains the adventurer sprite. The board labels the Echo as BOSS; tutorial and inspection text explain that its defenses adapt to reports of tactics. No new generated Echo image is used.

## Milo artwork

Published application commit `9cbb015` at https://delveworn.app in Vercel deployment `dpl_AHBfPAvycwtxDdJjxRRf9QrqgpXA` (https://delveworn-cqvn9xn7c-crypto-mickle.vercel.app). Local and production builds and TypeScript checks passed. Both public routes returned HTTP 200. Public HTML and the 15 loaded scripts contain the new Milo introduction, rescue message and Echo boss explanation. Both Milo PNGs and the existing Chairman Below WebP returned HTTP 200 and match their local files byte-for-byte.

Verification: all 395 unit/integration tests passed, including historical-save compatibility, preservation of player-authored names, the new AI entity name and Echo identity. Eight browser cases passed on desktop Chromium and small-iPhone WebKit: the complete tutorial, controlled AI approval/cancellation, expedition rescue/reload, and artwork with movement hit targets. The browser checks verify Milo's loaded portrait, sprite, persistent name and bound-to-free status, and the Echo's existing Chairman Below image. Desktop and mobile screenshots of the introduction and boss scene were visually inspected. Focused lint passed. These checks made no new live AI-provider request.

Mode: built-in image generation. Original transparent full-body sprite and a portrait edit preserving its identity. Both PNGs are 1254 × 1254.

- Sprite: `frontend/public/characters/milo-wrongturn-v1.png`
- Portrait: `frontend/public/characters/milo-wrongturn-portrait-v1.png`
- Existing boss source: `frontend/public/monsters/boss-4-chairman-below.webp`
- Original generated sprite: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-436e720e-bb98-4bd0-9868-dc44dd796ae6.png`
- Original generated portrait: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-b2fba79f-9f53-4497-ad02-292bb0e910ab.png`

## Sprite prompt

Use case: stylized-concept.
Asset type: original full-body character sprite for Delveworn, a dark, hand-painted fantasy dungeon game.
Create MILO WRONGTURN, an adult male gnome cartographer. Memorable warm comic personality: overly confident about his maps despite being visibly lost. Short stocky adult proportions, a large expressive face, a prominent rounded nose, bushy russet eyebrows, round brass spectacles with clearly visible eyes, swept-back unruly sandy-grey hair and short scruffy sideburns, clean chin. A slightly indignant, sheepish expression, one eyebrow raised.
He wears a battered dusty-cobalt-blue explorer's coat, an ochre scarf, leather belt, patched trousers, oversized sturdy brown boots. His signature silhouette is an absurdly overpacked leather backpack behind his shoulders, bristling with rolled parchment maps and a crooked brass surveying tool. He holds a folded blank map at his waist, hands close together in front, facing the viewer at a three-quarter angle. The map and pack must not obscure the face or boots. A little brass compass hangs at his belt.
Style: richly hand-painted storybook dark fantasy; softly caricatured adult, tactile fabric and leather, warm torch highlights, cool dungeon shadows, rich brushwork, charming but weathered. Same visual world as a resourceful chestnut-haired fairy with green clothing and teal wings, quirky named goblins, and a portly quartermaster. Distinct strong blue-and-ochre palette, readable at 64 pixels tall.
Composition: single isolated standing character, centered, ENTIRE figure and backpack/scroll tips inside a square canvas with 5% clear padding. Maximize character height, no ground plane or cast floor shadow. Genuinely transparent RGBA alpha background, no black/white fill or baked checkerboard.
Constraints: one character only. No scenery, no text or letters on the map, no captions, logo, watermark, wings or weapons. Not a child, not a goblin. No ropes or chains painted in: the game adds and removes restraints separately. Production-ready clean cutout.

## Portrait prompt

Reference: `frontend/public/characters/milo-wrongturn-v1.png`.

Use case: identity-preserve.
Create a square head-and-shoulders dialogue portrait of MILO WRONGTURN from the supplied full-body image. Preserve this exact adult male gnome's face, round brass spectacles, blue eyes, rounded rosy nose, bushy russet eyebrows, unruly sandy-grey hair, short scruffy sideburns, clean chin, dusty blue coat and ochre scarf. Keep the same richly painted textured fantasy style and warm torchlight. His expression is self-assured with a sheepish raised eyebrow, like an expert insisting the corridor moved.
Recompose to show head, shoulders and upper chest, with a few rolled maps from his enormous backpack visible behind one shoulder. Face fills roughly half the canvas height and is readable at 80 pixels. Look toward the viewer at three-quarter angle. Clean genuinely transparent RGBA background, no floor, scenery or rectangular fill. Comfortable head padding, exactly one person, no text, logo or watermark. Preserve identity, do not redesign him.
