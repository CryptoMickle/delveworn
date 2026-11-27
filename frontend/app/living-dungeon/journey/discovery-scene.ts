import type { Thing, World } from "./engine";
import type { Point } from "./scene-layout";
import { SAFARI_ROOM } from "./discovery-rooms";

export const RIVER_BRIDGE_ASSET = "/living-dungeon/discovery/safari-plank-bridge-v1.webp";
export const RIVER_BRIDGE_IMAGE = { width: 960, height: 263, viewBox: "0 0 960 263" };
const bridgeName = /\b(?:bridge|footbridge|gangway|(?:gang|tre|planke)?bro(?:a|en)?|(?:gang|tre|planke)?bru(?:a|en)?)\b/i;

/** New exploration is gated by its saved marker. Historical room footprints
 * and paintings never acquire routes from a later game version. */
export const discoveryRoom = (world: World) => !!world.discovery && world.room >= 12 && world.room <= 15;
export const hasWorkbench = (world: World) => !discoveryRoom(world);

export function discoveryPositions(world: World): Record<string, Point> {
  if (!world.discovery) return {};
  switch (world.room) {
    case 0: return {
      "discovery-stairs": { left: 10, top: 55 },
      "discovery-wall": { left: 12, top: 27 },
      "discovery-face": { left: 57, top: 22 },
    };
    case 12: return {
      "undercroft-return": { left: 13, top: 36 },
      "password-chest": { left: 76, top: 70 },
      "password-plaque": { left: 22, top: 49 },
      "undercroft-hammer": { left: 62, top: 83 },
      "undercroft-line": { left: 87, top: 85 },
      "dawn-medallion": { left: 87, top: 61 },
    };
    case 13: return {
      "safari-return": { left: 13, top: 34 },
      "safari-river": { left: 52, top: 74 },
      "safari-bank": { left: 87, top: 62 },
      "safari-boards": { left: 25, top: 63 },
      "safari-rope": { left: 9, top: 75 },
      "safari-bait": { left: 36, top: 83 },
    };
    case 14: return {
      "face-return": { left: 13, top: 43 },
      "face-inscription": { left: 27, top: 31 },
      "hidden-court-door": { left: 81, top: 41 },
    };
    case 15: return {
      "court-return": { left: 12, top: 41 },
      "court-charter": { left: 20, top: 67 },
      "court-crown": { left: 57, top: 28 },
    };
    default: return {};
  }
}

/** Wall paintings use a visual mount above the floor. Keep discoveryPositions
 * unchanged: those approach points also validate historical saved actions. */
export function discoveryWallMount(world: World, id: string): Point | null {
  if (!world.discovery || world.room !== 0) return null;
  if (id === "discovery-wall") return { left: 12, top: 16.5 };
  if (id === "discovery-face") return { left: 57, top: 16.5 };
  return null;
}

export function discoveryPersonPosition(world: World, thing: Thing): Point | null {
  if (!discoveryRoom(world)) return null;
  const fixed: Record<string, Point> = {
    "rune-keeper": { left: 55, top: 49 },
    "safari-crocodile": { left: 53, top: 56 },
    "safari-wildebeest": world.discovery?.wildebeestPoint ?? { left: 82, top: 35 },
    "court-king": { left: 36, top: 55 },
    "court-queen": { left: 78, top: 60 },
  };
  if (fixed[thing.id]) return fixed[thing.id];
  if (world.room === 13) return world.discovery?.riverSide === "bank"
    ? thing.id === "player" ? { left: 73, top: 76 } : thing.id === "milo" ? { left: 87, top: 85 } : null
    : thing.id === "player" ? { left: 16, top: 82 } : thing.id === "milo" ? { left: 35, top: 85 } : null;
  return thing.id === "player" ? { left: 28, top: 82 } : thing.id === "milo" ? { left: 47, top: 85 } : null;
}

export function discoveryProp(thing: Thing, world?: World): { asset: string; height: number; aspect: number; label?: string } | null {
  if (!world?.discovery) return null;
  if (world.room === SAFARI_ROOM && thing.id.startsWith("made-") &&
      thing.tags.some(tag => tag === "wooden" || tag === "barrier") && bridgeName.test(thing.name)) {
    return { asset: RIVER_BRIDGE_ASSET, height: 38, aspect: RIVER_BRIDGE_IMAGE.width / RIVER_BRIDGE_IMAGE.height };
  }
  const shared = "/living-dungeon/discovery/";
  const open = thing.tags.includes("open");
  switch (thing.id) {
    case "discovery-wall": return { asset: `${shared}weak-wall-${open || thing.tags.includes("broken") ? "broken" : "intact"}-scene-v1.webp`, height: 104, aspect: open || thing.tags.includes("broken") ? 1255/1178 : 1102/1398, label: open ? "WAY DOWN" : thing.tags.includes("broken") ? "LEDGE EXPOSED" : "CRACKED WALL" };
    case "discovery-face": return { asset: `${shared}carved-mouth-scene-v1.webp`, height: 104, aspect: 1227/1282, label: open ? "MOUTH OPEN" : "CARVED MOUTH" };
    case "hidden-court-door": return !world.discovery.known.includes("face-inscription") ? { asset: `${shared}weak-wall-intact-scene-v1.webp`, height: 132, aspect: 1102/1398, label: "WALL SEAM" } : null;
    case "password-chest": return { asset: `${shared}password-chest-${open ? "open" : "closed"}-v1.webp`, height: open ? 109 : 94, aspect: open ? 1263/1226 : 1348/1126, label: open ? "CHEST OPEN" : "PASSWORD CHEST" };
    case "password-plaque": case "face-inscription": return { asset: "/living-dungeon/items/custody-record-v1.webp", height: 62, aspect: 1.1 };
    case "court-charter": return { asset: "/living-dungeon/items/custody-record-v1.webp", height: 65, aspect: 1.1 };
    case "court-crown": return { asset: "/assets/relics/crown-of-ruin.webp", height: 42, aspect: 1, label: world.discovery.crown ? `${world.discovery.crown.toUpperCase()}'S CROWN` : "GUEST CROWN" };
    case "dawn-medallion": return { asset: "/living-dungeon/items/control-seal-v1.webp", height: 40, aspect: 1.1 };
    default: return null;
  }
}

/** Each bank remains a physical place. Walking cannot silently perform the
 * checked river crossing or move an actor through the crocodiles. */
export function discoveryFloorObstacles(world: World) {
  if (!world.discovery || world.room !== 13) return [];
  return [{ id: "safari-water", left: 40, right: 68, top: 19, bottom: 90 }];
}

export const discoveryPortal = (world: World, id: string) => !!world.discovery && ["discovery-stairs", "undercroft-return", "safari-return", "face-return", "hidden-court-door", "court-return"].includes(id);
export const discoveryTerrain = (world: World, id: string) => !!world.discovery && ["safari-river", "safari-bank"].includes(id);
export function discoveryPropLabel(thing: Thing, world: World): string | undefined {
  const label = discoveryProp(thing, world)?.label;
  if (label) return label;
  if (!world.discovery) return undefined;
  const labels: Record<string, string> = {
    "discovery-stairs": "STAIRS DOWN", "undercroft-return": "BACK UP",
    "safari-return": "BACK TO DUNGEON", "safari-river": "RIVER CROSSING", "safari-bank": "DRY LAND",
    "face-return": "BACK THROUGH MOUTH", "hidden-court-door": thing.tags.includes("open") ? "COURT OPEN" : !world.discovery.known.includes("face-inscription") ? "WALL SEAM" : "HIDDEN DOOR",
    "court-return": "BACK TO PASSAGE",
  };
  return labels[thing.id];
}

export function discoveryPersonPlacementAllowed(world: World, id: string, point: Point) {
  if (!world.discovery || world.room !== 13 || !["player", "milo"].includes(id)) return true;
  return world.discovery.riverSide === "bank" ? point.left >= 69 : point.left <= 39;
}

export function discoveryTorchPosition(world: World): Point | null {
  if (!discoveryRoom(world)) return null;
  return world.room === 13 ? { left: 17, top: 20 } : world.room === 14 ? { left: 49, top: 22 } : { left: 8, top: 20 };
}

/** Native alpha bounds control framing only; the generated files stay intact. */
export function discoveryImageGeometry(asset: string) {
  const name = asset.split("/").at(-1)?.replace("-scene-v1.webp", "-v1.webp");
  const geometry: Record<string,{width:number;height:number;viewBox:string}>= {
    "safari-plank-bridge-v1.webp": RIVER_BRIDGE_IMAGE,
    "password-chest-closed-v1.webp": {width:1374,height:1145,viewBox:"0 19 1348 1126"},
    "password-chest-open-v1.webp": {width:1283,height:1226,viewBox:"0 0 1263 1226"},
    "weak-wall-intact-v1.webp": {width:1122,height:1402,viewBox:"0 4 1102 1398"},
    "weak-wall-broken-v1.webp": {width:1312,height:1199,viewBox:"39 21 1255 1178"},
    "carved-mouth-v1.webp": {width:1227,height:1282,viewBox:"0 0 1227 1282"},
  };
  return geometry[name??""] ?? {width:120,height:100,viewBox:"0 0 120 100"};
}
