# Rook — fairy companion

Created 21 September 2026 with the built-in image-generation tool. Original full-body artwork and an identity-preserving portrait edit; both are transparent 1254 × 1254 PNGs.

- Character sprite: `frontend/public/characters/rook-fairy-v1.png`
- Dialogue portrait: `frontend/public/characters/rook-fairy-portrait-v1.png`
- Original sprite: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-bb092122-c3c5-4ca5-a8ee-f5d85d973fe6.png`
- Original portrait: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-4e663c8e-e208-4f9e-ad99-93fb184128fb.png`

Rook is an adult female fairy adventurer: short chestnut hair, moss-green clothes, translucent teal wings, observant and curious. She appears beside the player and in the companion portrait in both the tutorial and expedition. Public autonomous-action effects use her sprite too. Interface copy and the existing AI planning persona address her as Rook and use she/her pronouns.

This is a character-art and presentation release. Existing deterministic learning, player-controlled plans, simulation actors and save formats remain intact. Historical authored prose is adapted at display time while player-authored maneuver names stay verbatim. It does not introduce a separate playable character, a new rescue opening, or independent fairy pathfinding.

## Validation

All 394 unit/integration tests passed, including save/replay compatibility, preservation of quoted maneuver names and the provider persona contract. Eight browser cases passed on desktop Chromium and small-iPhone WebKit: complete tutorial, controlled AI response/cancellation, expedition rescue/reload, and painted art with correct movement targets. Rook's portrait loaded and was visible on both layouts; desktop and mobile screenshots were visually inspected. Focused lint and the production build passed. Browser AI responses were controlled; these checks made no new live provider request.

## Publication

Application commit `d6ddf72` was published to https://delveworn.app in Vercel deployment `dpl_A2uXXqnTHkQxXSoozurCmfaVJmha` (https://delveworn-b0ipms2de-crypto-mickle.vercel.app). The production build and TypeScript checks passed. Public verification returned HTTP 200 for both game routes and both PNGs; the tutorial HTML includes Rook's name, fairy identity, portrait and sprite. Both published PNGs match the local originals byte-for-byte.

## Full-body generation prompt

Use case: stylized-concept.
Asset type: production-ready full-body character sprite for Delveworn, a dark, painterly fantasy dungeon game.
Primary request: Create Rook, a FEMALE FAIRY companion, with her own memorable design. She is an adult woman in miniature fairy proportions, clever, curious, a little wary, kind without looking helpless. A readable expressive face, short tousled chestnut hair, pointed ears. Practical worn moss-green and deep teal adventuring clothes, small leather belt and sturdy little boots. Four translucent moth-like wings with fine pale-gold veins and a subtle sea-green glow. A compact, confident hovering pose, knees relaxed, one hand slightly raised as if suggesting a clever plan. Face and torso at a clear three-quarter view toward the viewer. Entire head, boots and all wing tips inside the image.
Style/medium: richly painted storybook dark-fantasy game character, textured brushwork, hand-painted leather and cloth, warm torchlight highlights, cool shadow edges, grounded proportions with a slightly enlarged expressive head for readability at 64 pixels. Cohesive with hand-painted stone dungeons and mischievous goblins; charming but not glossy or cartoon-flat.
Composition: one isolated full-body fairy, centered, close enough to fill roughly 85% of a square canvas with comfortable clear padding. Balanced open wing silhouette; hands anatomically clear. No floor plane, no environment.
Background: genuinely transparent RGBA alpha, no checkerboard baked into the pixels, no black or white backing, no rectangular border. Preserve translucency of wings.
Constraints: exactly one character; no goblin traits, no gemstone/relic body, no crown, no wand, no captions, no text, no logo, no watermark. Original design, not a recognizable existing fairy. She must look like a resourceful dungeon companion, not a princess.

## Portrait edit prompt

Reference: `frontend/public/characters/rook-fairy-v1.png`.

Use case: identity-preserve.
Asset type: square dialogue portrait for the dark fantasy dungeon game Delveworn.
Edit target: the supplied full-body character image of Rook. Preserve exactly this female fairy's identity: adult face, chestnut tousled hair, pointed ears, expressive hazel eyes, practical moss-green cloak over worn leather, pale-gold veined sea-green wings, and rich hand-painted texture.
Change only composition and pose into a head-and-shoulders portrait with upper chest visible, looking toward the player in three-quarter view. Her face should fill about 45% of image height so it remains expressive at 88 pixels. Alert, curious, slightly mischievous closed-mouth smile. Both shoulders and parts of her distinctive wings remain visible framing the face, with comfortable padding around the head.
Genuinely transparent RGBA background, clean silhouette, no baked-in checkerboard. Same torch-warm highlights and cool edges, no setting or frame. Exactly one character, no text, no logos, no watermark. This must clearly be the same Rook as the reference, not a redesigned fairy.
