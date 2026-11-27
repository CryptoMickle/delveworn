import type { CSSProperties } from "react";
import type { Thing, World } from "./engine";
import manifest from "./room-architecture.json";

type WallState = "open" | "closed" | "broken" | "hidden";
export type PaintedBox = readonly number[];
type WallOpening = { box: PaintedBox; hit?: PaintedBox; states: Partial<Record<WallState, string>> };
type RoomPainting = {
  background: string;
  portals: Record<string, WallOpening>;
  furniture?: {box: PaintedBox; mask: string};
};
const paintings: Record<number, RoomPainting> = manifest;
export const roomPainting = (room: number) => paintings[room];
export const wallOpening = (world: World, id: string) => paintings[world.room]?.portals[id];

export function openingState(world: World, thing: Thing): WallState {
  if (thing.tags.includes("open")) return "open";
  if (thing.tags.includes("broken") && wallOpening(world,thing.id)?.states.broken) return "broken";
  if (thing.id === "hidden-court-door" && !world.discovery?.known.includes("face-inscription")) return "hidden";
  return "closed";
}

export function paintedBox([x,y,w,h]: PaintedBox): CSSProperties {
  return { left: `${x/768*100}%`, top: `${y/512*100}%`, width: `${w/768*100}%`, height: `${h/512*100}%` };
}

export function paintedContact(world: World, id: string) {
  const opening = wallOpening(world,id);
  if (!opening) return;
  const [x,y,w,h] = opening.box;
  return { left:(x+w/2)/768*100, top:(y+h*.64)/512*100 };
}
