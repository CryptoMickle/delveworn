# Romgrafikk — innebygd ImageGen

Begge sluttressursene er laget med den innebygde `image_gen`-funksjonen. Originalene er bevart i Codex. WebP-versjonene er lagret i prosjektet med bevart transparens for veggen. Utsnittet på veggen settes i romvisningen.

- Rom: `frontend/public/living-dungeon/milo-room-v1.webp`
- Vegg: `frontend/public/living-dungeon/milo-partition-v1.webp`
- Stilreferanse: `frontend/public/dungeon/stone-room.webp`

## Romprompt

Create a production game background for Delveworn: a painterly dark-fantasy stone dungeon room, landscape 3:2, matching the reference image's richly illustrated hand-painted medieval masonry, warm brown stone, mossy teal darkness, soft golden bounced light. Reference image is STYLE ONLY, not an edit target.
Camera: mild oblique overhead, orthographic, back wall across the TOP and straight parallel side walls; no vanishing point, not a diamond isometric board. Level rectangular playable floor occupies x=8%-92%, y=19%-92%; all that floor must be empty and traversable. Back wall from y=0%-19%, narrow side walls in outer8%, cropped shallow front lip in bottom8%. Atmospheric wall-carving of a sleeping stone face at top center, but completely sealed solid masonry, NOT a door. No stairs, no entrances or exits painted into background. NO internal walls, pillars, furniture, torches, people, creatures, markers, circles, labels, runes or UI. Floor made of irregular large worn natural flagstones, subtle seams, NOT an equal square grid or chessboard. Low-contrast spacious central play field so character sprites read clearly. Peripheral chains and moss are fine ONLY on outer walls, no objects intruding on traversable floor. Light should be diffuse and moody, no visible light sources because interactive light and other objects will be rendered by the game separately. Rich warm earthy painterly detail like reference, readable at phone size. One single room asset filling entire image, no border, no text, no watermark.

## Første veggprompt

Generate one production 2D game SPRITE on a genuinely TRANSPARENT background: a low medieval stone partition wall extending straight north–south (vertically in the image). Reference image is style reference only. Match its richly painted worn warm-brown/olive-grey dungeon stone, soft amber highlights, moss in joints, illustrative dark fantasy look. Camera is mild oblique overhead orthographic, no vanishing-point taper, NO diamond isometry. Wall silhouette is a straight narrow rectangle roughly 1 unit wide and 2.65 units tall including thickness. Long axis goes from top to bottom, not diagonal. Visible rough stone cap across the entire tall top plane, brick faces showing along the right edge and short bottom edge, a low height, not a tall tower. ONE connected solid masonry partition, with naturally irregular chipped stones and subtle moss but continuous vertical parallel edges. No archway or opening, no torch, no floor, no base platform, no characters, no text. Composition: isolated object centered, fills most of canvas height with modest transparent padding. Perspective must allow it to sit over a narrow north–south obstruction on an overhead game floor. Strong painted volume and texture, not flat geometric vector bricks. Only subtle transparent contact shadow at its foot.

## Endelig veggjustering

Edit this isolated transparent stone wall sprite. Keep the painted stone style, camera angle, moss, lighting and transparent background. Make the wall MUCH SHORTER AND WIDER: exactly THREE large capstones along its north-south length, not ten. The full solid wall silhouette must be 1 unit wide by 2.6 units tall, roughly a 350 pixel wide by 900 pixel tall object on a square canvas. Straight vertical parallel long edges; narrow visible right and bottom faces. Low wall, not a tower. Fill the canvas efficiently with only small TRANSPARENT margins. No environment, floor, labels or extra objects. Output a genuine transparent PNG game sprite.

