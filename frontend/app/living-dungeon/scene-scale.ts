/** Painted-world units, independent of viewport and transparent image margins. */
export const CHARACTER_SCALE = {
  player: { height: 180, aspect: 1060 / 1080 },
  gary: { height: 112, aspect: 363 / 390 },
  milo: { height: 105, aspect: 850 / 1210 },
  kevin: { height: 174, aspect: 575 / 836 },
  witness: { height: 180, aspect: 590 / 1245 },
  nell: { height: 170, aspect: 700 / 1245 },
  "last-witness": { height: 178, aspect: 550 / 1240 },
  echo: { height: 270, aspect: 970 / 885 },
  thud: { height: 205, aspect: 590 / 635 },
  overseer: { height: 198, aspect: 900 / 930 },
  "rune-keeper": { height: 210, aspect: 735 / 637 },
  "safari-crocodile": { height: 112, aspect: 1470 / 973 },
  "safari-wildebeest": { height: 135, aspect: 1208 / 1267 },
  "court-king": { height: 225, aspect: 1206 / 1245 },
  "court-queen": { height: 188, aspect: 680 / 910 },
} as const;
// Keep CHARACTER_SCALE's historic placement footprint for saved walking routes.
// Artwork can have a different silhouette without rearranging the room or its obstacles.
export const CHARACTER_ART_SCALE = {
  ...CHARACTER_SCALE,
  witness: { height: 180, aspect: 605 / 887 },
  echo: { height: 270, aspect: 1206 / 1245 },
} as const;
// One mounted silhouette, anchored at the animal's hooves both at rest and on a route.
export const MOUNTED_ART_SCALE = { height: 160, aspect: 678 / 800 };
export type SceneCharacter = keyof typeof CHARACTER_SCALE;
export const PROP_SCALE = {
  jug: { height: 42, aspect: 965 / 1187 },
  bell: { height: 80, aspect: 359 / 437 },
  brazier: { height: 104, aspect: 254 / 379 },
  wallTorch: { height: 94, aspect: 370 / 1400 },
  relay: { height: 155, aspect: 293 / 435 },
  exit: { height: 130, aspect: 379 / 404 },
  cover: { height: 98, aspect: 368 / 424 },
  evidence: { height: 40, aspect: 60 / 65 },
} as const;
export function sceneSize(size: { height: number; aspect: number }, containerWidth = 1000) {
  return { width: `${size.height * size.aspect / containerWidth * 100}%`, aspectRatio: String(size.aspect) };
}

/** Perspective cap for artwork only: tall actors keep their heads inside the room. */
export const visibleActorHeight = (height: number, feetTop: number) => Math.min(height, Math.max(1,feetTop-3)*6.67);
