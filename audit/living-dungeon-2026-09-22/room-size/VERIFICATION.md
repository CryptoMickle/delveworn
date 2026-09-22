# Larger Living Dungeon room — 22 September 2026

The room now takes the main share of desktop width, with a bounded decision column. The page can use up to 1680 px; screens below 1100 px place the room above the controls. On phones the free expedition room uses the available width and a taller 4:3 scene, with larger characters and separated workspace/object labels. The earlier tutorial and room preview also receive a wider room.

Only CSS changed. Room geometry, rules, AI, storage and saved expeditions are unchanged.

## Verification

- 14 existing browser checks passed across desktop Chromium and small iPhone WebKit: complete journey, separate learning save, original-save preservation, report consequences, late AI responses, damaged/cross-tab saves, and correct tutorial inspection.
- After adjusting the phone labels, the complete journey check passed again on both browsers (2 checks).
- The first public check revealed the flex parent could shrink the page before a character was inspected. Explicit page width fixes that; the full journey passed again on both browsers (browser-width.log, 2 checks).
- Visually reviewed desktop and phone rooms and the earlier tutorial. Phone labels remain separate; no horizontal page overflow in the browser checks.
- Evidence: browser-local.log, browser-final.log, desktop-room.png and mobile-room.png.

## Publication

Published to https://delveworn.app/living-dungeon and the earlier tutorial.

- Final source: `87f9d7f`.
- Final deployment: `dpl_3VQNXtU3GBvuFnzhDDYwvcRmhn3d` (`https://delveworn-igqwm98xu-crypto-mickle.vercel.app`).
- Production compilation and TypeScript completed successfully; deployment READY and promotion succeeded.
- Public main page visually checked again with nothing inspected: the room now uses the expanded width from initial load. The earlier tutorial was also visually confirmed with the larger room and separate decision column.
- No gameplay actions or AI requests were made in the public-domain visual check.
