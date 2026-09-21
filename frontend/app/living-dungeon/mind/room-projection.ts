import type { Entity, Point, Room } from "./types";

/** One orthographic floor for art, hit targets, walls, paths and sight. */
export const ROOM_FLOOR = { x: 80, y: 132, width: 840, height: 476 };
export function roomCellSize(room: Pick<Room, "width" | "height">) {
  return { width: ROOM_FLOOR.width / (room.width - 2), height: ROOM_FLOOR.height / (room.height - 2) };
}
export function roomFootpoint(room: Pick<Room, "width" | "height">, point: Point): Point {
  const cell = roomCellSize(room);
  return { x: ROOM_FLOOR.x + (point.x - .5) * cell.width, y: ROOM_FLOOR.y + (point.y - .5) * cell.height };
}
/** Boundaries stay outside the walkable floor; callers still check passability. */
export function roomPointAt(room: Pick<Room, "width" | "height">, point: Point): Point | null {
  if (point.x < ROOM_FLOOR.x || point.y < ROOM_FLOOR.y || point.x >= ROOM_FLOOR.x + ROOM_FLOOR.width || point.y >= ROOM_FLOOR.y + ROOM_FLOOR.height) return null;
  const cell = roomCellSize(room);
  return { x: Math.floor((point.x - ROOM_FLOOR.x) / cell.width) + 1, y: Math.floor((point.y - ROOM_FLOOR.y) / cell.height) + 1 };
}

/** Shared internal edges disappear; the masonry follows actual collision cells. */
export function wallEdges(room: Room, at: Point) {
  const wall = (dx: number, dy: number) => room.walls.some(p => p.x === at.x + dx && p.y === at.y + dy);
  return { north: !wall(0, -1), east: !wall(1, 0), south: !wall(0, 1), west: !wall(-1, 0) };
}

/** The rules allow shared cells. Separate portraits within that same cell so the
 * player and a chasing guard remain recognisable without moving either actor. */
export function roomEntityFootpoint(room: Room, entity: Entity): Point {
  const base = roomFootpoint(room, entity);
  const sharing = room.entities.filter(e => (e.active || ["light", "relay"].includes(e.role)) && e.x === entity.x && e.y === entity.y).sort((a, b) => a.id.localeCompare(b.id));
  if (sharing.length < 2) return base;
  const index = sharing.findIndex(e => e.id === entity.id);
  if (index < 0) return base;
  const cell = roomCellSize(room);
  return { x: base.x + (index / (sharing.length - 1) - .5) * cell.width * .72, y: base.y + (index % 2 ? 1 : -1) * cell.height * .12 };
}
