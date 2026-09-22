# Painted water jug

Generated with the built-in imagegen tool on 22 September 2026.

Final source: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-040973aa-5722-4909-8ac1-da2ea44bf76d.png` (1254×1254, genuine alpha). The first design was revised from ceramic to patinated metal to match the existing object's physical properties.

Project asset: `frontend/public/living-dungeon/items/water-jug-v1.webp`. Optimized to 512×512 WebP with alpha preserved. The source image is unchanged. A close SVG viewport excludes empty margins without changing the painted object. The existing height of 42 world units remains.

## Initial generation prompt

Use case: stylized-concept. Asset type: a production-ready transparent-background item sprite for Delveworn, a hand-painted dark-fantasy dungeon game. Primary request: one beautiful, practical adventurer's WATER JUG / water flask to replace a crude flat icon. A squat rounded stoneware flask with a short narrow neck, small natural cork stopper, one clearly visible sturdy loop handle on the right, worn warm tan ceramic at the rim and base, deep desaturated blue-green glazed body, a simple worn leather band around the neck. It must unmistakably read as an everyday portable water vessel, not a magical potion. Style: richly hand-painted fantasy RPG inventory/world prop, tactile chipped pottery, soft brushwork, strong clear silhouette and dimensional shading; crafted to sit alongside painted goblins, gnomes, brass dungeon bells and mossy stone rooms. Three-quarter front view, slightly elevated camera so a little of the top is visible, upright and fully visible. Warm torchlight from upper left and a restrained cool edge highlight on the right. Emphasize broad light/shadow shapes that remain readable when reduced to 32–48 pixels high; minimal tiny decoration. Isolated single object on GENUINELY TRANSPARENT alpha background, no floor or scene, no cast shadow beyond a tiny contact shadow directly under its base, no text, no labels, no frame, no checkerboard pattern, no glow, no sparkles, no water splashing, no extra objects, no modern plastic, no flat vector style, no photorealistic product photography. Center it large with about 6% clear padding around the entire silhouette, keeping handle and stopper inside the image. Deliver a square PNG with true alpha transparency.

## Final material correction prompt

Use case: precise-object-edit. Edit target: the attached transparent water-jug sprite for Delveworn. Change ONLY the material of the jug from glazed stoneware to aged metal. Keep the exact silhouette, handle, cork stopper, leather neck strap, upright three-quarter pose, lighting, composition, scale, and genuinely transparent alpha background. This is an ordinary, slightly dented METAL water vessel, so the material must clearly read as hammered dark copper or pewter with blue-green patina, worn brass-colored highlights around the rim and base, a few small broad dents, subtle hammered facets, and a discreet soldered seam where the metal handle joins the body. Remove all chipped ceramic, clay, sandstone or pottery textures. The blue-green color is weathered metal patina, not glaze or enamel. Warm torchlight upper left, cool restrained edge on right, hand-painted fantasy RPG prop, clean readable small-size silhouette. No magical glow, no extra objects, no symbols or writing. Do not add a background or floor. Preserve transparency. Keep all parts of the object uncropped.

## Integration

Shared art is used for every water container in the free expedition and learning mode, and the jug in earlier freeplay. Selecting a water container shows the larger painting in its inspection panel. Water quantities remain in the existing labels and condition text, including empty containers. No game rules or saved data changed.

## Verification

- TypeScript and focused ESLint passed.
- Six existing desktop Chromium / small iPhone WebKit checks passed: four-room journey, guide, and earlier freeplay rescue. No actual AI requests.
- Room and inspection panel checked visually using the in-app browser; proper transparency, matching quantity text and unchanged proportional height.
- Two additional journey checks passed with the final metal asset, on desktop and iPhone; the final mobile screenshot and desktop inspection panel were visually reviewed. Final WebP size: 75,520 bytes, with alpha preserved.
- Production build passed. Source commit `7704f5f`; deployment `dpl_FExUPR66MzkwzER3MgCzQoE8ZvMw`, https://delveworn-nkrfjab47-crypto-mickle.vercel.app, promoted successfully to https://delveworn.app.
- Public-domain visual check passed in a separate in-app browser tab: selected the jug and confirmed the new metal sprite in the room and larger inspection illustration. No game action or save reset was performed.
