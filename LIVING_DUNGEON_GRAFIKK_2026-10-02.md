# Painted props — 2 October 2026

Generated with the built-in imagegen tool, with transparent backgrounds. Packaged as WebP (quality 88, alpha quality 100); original PNGs remain in the Codex generated-images directory. No game rules, collision boundaries or saved positions are encoded in these pictures.

## Final assets and source PNGs

All runtime paths below are relative to `frontend/public/living-dungeon/items/`. Original PNG directory:
`/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/`

| Asset | Original PNG | Runtime dimensions |
| --- | --- | --- |
| loading-ramp-repaired-v1.webp | exec-e403799f-2fa6-4d8b-82ec-66e228356263.png | 640 × 427 |
| loading-ramp-broken-v1.webp | exec-baa27928-d2ab-40c4-9124-68a767363366.png | 640 × 427 |
| gate-wood-closed-v1.webp | exec-34387ab3-8b46-487e-8afc-7ee3110d05f6.png | 512 × 512 |
| gate-iron-closed-v1.webp | exec-40850143-69bd-4e1b-9899-75d78a1a00b9.png | 512 × 512 |
| cord-coil-v1.webp | exec-717b2054-d5e8-408d-b76c-11f07a762e2e.png | 384 × 256 |
| folded-fabric-v1.webp | exec-62dbfb10-24a5-4512-bab9-07faeda1419a.png | 384 × 256 |
| rope-restraint-v1.webp | exec-ffb922ff-e885-4e6e-ac84-54d3fd6fcd6f.png | 512 × 190 |

## Prompt set / art direction

Common direction: isolated, painted fantasy dungeon game prop in Delveworn's established style; material texture, dimensional edges and restrained warm highlights; readable at room scale; transparent background, no text, labels, decorative border or surrounding scene. Style references were the existing painted workbench and the original mind atlas.

1. **Intact loading ramp:** weathered warm oak boards with iron brackets, elevated three-quarter game view, a small sturdy loading platform leading toward an exit. Five substantial planks and credible repair carpentry; preserve a clean silhouette and transparent surrounding space.
2. **Broken ramp, precise edit of 1:** keep camera, frame, outer supports, lighting and dimensions. Snap the central planks with jagged ends and a visible gap. Preserve the intact outer frame so the two states occupy the same room footprint.
3. **Closed wooden gate:** use the original atlas exit arch as the identity reference. Weathered stone arch and bronze keystone emblem, dark timber door, iron bands and ring handle. Transparent surroundings; no flat symbolic door overlay.
4. **Closed iron hatch, precise edit of 3:** preserve the arch, camera, silhouette and lighting. Replace only the inner wooden leaf with worn dark iron plates, rivets, bands and a ring handle.
5. **Spare cord:** a small oval coil of brown hemp cord, twisted fibres and a slightly frayed loose end, lying on the floor in elevated three-quarter view. Match the painted timber props.
6. **Folded fabric:** a compact folded piece of muted olive linen with layered edges, stitched/frayed hems, tangible weave and soft folds. Match the cord's elevated floor view and restrained palette.
7. **Rope restraint, using 5 as the material reference:** a transparent foreground overlay of three closely spaced hemp wraps across a humanoid waist and forearms. Curved front surfaces only, shallow U-shaped wraps, a knot near the right side with short loose ends, broad approximately 2.7:1 framing. Transparent gaps; no person, mannequin, ground, glow or vector bars.

## State and placement

- Ramp art follows actual brace/tether state. A climbing line leaves a broken ramp visible.
- Closed doors use the appropriate timber/iron image; open doors retain the original Delveworn portal.
- A broken ramp no longer paints a crack on its intact doorway or a repair board across that door.
- Cord and fabric use the same art in the room, inspection and transfer animation.
- Rope binding overlays are separate from Milo's locked chain and disappear when the bound condition ends.
- Generic crafted constructions and other schematic props remain candidates for a subsequent art pass.


## S: Iron key (2 October)

Generated with the built-in imagegen tool, not the CLI or game API. One generation. Original: `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/exec-a1104f94-9df4-40eb-a481-0ebb6635ad20.png` (1254 × 1254 RGBA). Runtime asset: `frontend/public/living-dungeon/items/iron-key-v1.webp` (512 × 512, 36,080 bytes, WebP quality 88 / alpha quality 100). The generated transparency, including the opening through the bow, is preserved. No background removal or synthetic redrawing.

The existing shared `LoosePropArt` component uses this exact image for Iron key in the room, inspection, material list and transfer animation. Render dimensions and collision geometry stay unchanged; the Supply key remains a separate item. Actual wet, covered or broken conditions retain their existing overlays. No rules, ownership, lock compatibility or saved game state changed.

Final prompt:
> Use case: stylized-concept. Asset type: one transparent item sprite for the painted dark-fantasy dungeon game Delveworn. Primary request: a convincing old iron key for a prisoner's locked iron shackle. Subject: ONE modest hand-forged medieval warded key, oval open bow with a generous genuinely transparent hole, stout straight shaft, two clearly separated square ward teeth at the far end. Composition: complete key lying diagonally from upper left bow to lower right teeth, slightly elevated three-quarter view, centered, filling about 82 percent of a square canvas, clean readable silhouette even as a small game item. Style: detailed hand-painted fantasy game prop, tactile dimensional beveled edges and hammered iron, like realistic painted medieval dungeon equipment. Materials: dark gunmetal iron with worn pale silver edges, subtle brown oxidation in recesses, restrained warm torchlight from upper left and cooler grey fill. Clearly iron, not gold or brass. Constraints: genuinely transparent background and transparent hole; no floor or wall, no cast shadow outside the key, no frame, no text, no labels, no glow, no gems, no skull decoration, no hands, no chain, no extra objects, no flat vector symbol, no emoji. Preserve readable distinct bow, shaft and functional teeth.


## Q: Kastbar fakkel (2. oktober)

Innebygd imagegen, ikke API/CLI. Kildereferanse: `frontend/public/living-dungeon/items/wall-torch-lit-v1.webp`. Referansen er inspisert før redigering. To genereringer, begge med ekte alfa og dimensjoner 1024 × 1536, kontrollert og konvertert til WebP uten bakgrunnsfjerning. Grafikken viser en løs fakkel uten veggbeslaget. Slukket variant beholder skaft og vikling. Gulvplassering og kastretning gjøres i rendereren.

Filer:
- `frontend/public/living-dungeon/items/hand-torch-lit-v1.webp`
- `frontend/public/living-dungeon/items/hand-torch-unlit-v1.webp`

Originaler i `/Users/mikkelraaholt/.codex/generated_images/01a0c312-e2cf-7410-ab38-fdd6c3401e1d/`:
- `exec-3bec37bb-24c0-4df0-8178-799fd4b4bd51.png`
- `exec-4e07fbff-c953-40b9-a6dd-1c5560627776.png`

Prompt tent fakkel:
> Use case: precise-object-edit. Asset type: transparent fantasy game prop sprite for Delveworn. Input image is the edit target. Remove ALL iron wall mounting plate, rivets and holding bracket from this torch, leaving only the complete wooden handheld torch with its wrapped combustible head and orange flame. Preserve the painterly realistic dark-fantasy style, scale, vertical orientation, full wooden shaft, warm fire and textured wood. Center the single handheld torch on a genuinely transparent canvas, isolated with generous margins. No wall, no hand, no text, no ground, no iron hardware. One torch only.

Prompt slukket variant (tent løs fakkel som redigeringsreferanse):
> Use case: precise-object-edit. Asset type: transparent fantasy game sprite. Edit only the flame state of the reference handheld torch: extinguish every flame, glow and spark. Preserve precisely the wooden shaft, wrapped head, position, dimensions, painterly texture and framing. Charred dark cloth head with faint neutral highlights, no ember glow. Absolutely no wall bracket or other hardware. Transparent background with preserved alpha. Single complete unlit handheld torch, no text.


## AB: Painted materials and machinery (3 October)

42 new transparent WebP assets replace schematic material, tool, construction and machine drawings in the shared room/inspection/transfer renderer. Generated using the built-in imagegen tool; existing painted workbench art established the style. State variants used their preceding asset as an edit reference. Source PNGs and exact final prompts are recorded in `audit/living-dungeon-painted-machines-2026-10-03/asset-prompts.json`. Runtime images have a maximum edge of 640 pixels, quality 86 and alpha quality 100. Packaging only resized/compressed; transparency was supplied by image generation.

Materials follow actual material tags and validated functions. Arbitrary player names stay unchanged. A self-named heat protector uses the heat-protector family; a wooden barrier does not borrow a cloth screen image. The shared renderer also covers inspection and material transfer. Door supports, muffling fabric and locked chains now use painted overlays. Broken loose items retain a readable condition badge instead of a cartoon crack. Existing good rope, fabric, iron key, jug, bell, gates and torch art are retained.

Machine images and visible room labels distinguish physical condition from actual readiness: repaired pump versus flowing water power; open sluice; manual winch versus water-powered lift; repaired forge versus stored cooling; carried seal versus registered seal; open escape routes versus machinery shutdown; reversible stop versus permanent destruction. Broken cooling basins retain an explicit damaged label without changing historical stored-water rules. Mobile CSS now retains these fixed-machine labels, which were previously hidden as if they were small loose-material captions. World rules, collision geometry, saved locations and saved history are unchanged.

| Material / construction family | Runtime asset stem |
| --- | --- |
| Timber planks | `timber-planks-v1.webp` |
| Smith hammer | `smith-hammer-v1.webp` |
| Improvised screen | `improvised-screen-v1.webp` |
| Improvised brace | `improvised-brace-v1.webp` |
| Timber barrier | `timber-barrier-v1.webp` |
| Smith tongs | `smith-tongs-v1.webp` |
| Iron stock | `iron-stock-v1.webp` |
| Repair plate | `repair-plate-v1.webp` |
| Pry bar | `pry-bar-v1.webp` |
| Leather harness | `leather-harness-v1.webp` |
| Salvage gear | `salvage-gear-v1.webp` |
| Control seal | `control-seal-v1.webp` |
| Heat guard | `heat-guard-v1.webp` |
| Ration cheese | `ration-cheese-v1.webp` |
| Chalk stick | `chalk-stick-v1.webp` |
| Material bundle | `material-bundle-v1.webp` |
| Improvised lever | `improvised-lever-v1.webp` |
| Bell lure | `bell-lure-v1.webp` |
| Supply key | `supply-key-v1.webp` |
| Locked chain | `locked-chain-v1.webp` |
| Door brace beam | `door-brace-beam-v1.webp` |
| Muffling cloth | `muffling-cloth-v1.webp` |

| Machine | Available painted states |
| --- | --- |
| Water pump | Broken, repaired/idle, water power flowing |
| Sluice | Closed, open, broken |
| Lift winch | Intact/manual, broken |
| Foundry forge | Cracked, repaired |
| Cooling basin | Empty, filled |
| Emergency register | Empty, seal fitted/active, broken |
| Escape manifold | Closed, open |
| Heart governor | Running, stopped/restartable, broken/permanent stop |

Verification and publication evidence: package AB in `LIVING_DUNGEON_VEIEN_VIDERE_2026-09-29.md`. Physical iPhone and VoiceOver are not tested.
