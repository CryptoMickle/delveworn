import type { Point, Room } from "./types";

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
