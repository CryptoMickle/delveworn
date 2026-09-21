import test from "node:test";
import assert from "node:assert/strict";
import { buildRoom, passable } from "../app/living-dungeon/mind/world";
import { ROOM_FLOOR, roomCellSize, roomFootpoint, roomEntityFootpoint, roomPointAt, wallEdges } from "../app/living-dungeon/mind/room-projection";

test("painted floor hits round-trip every playable cell including the room edges", () => {
  const room = buildRoom(812, 0, [], []), cell = roomCellSize(room);
  for (let y = 1; y < room.height - 1; y++) for (let x = 1; x < room.width - 1; x++) {
    const at = { x, y }, center = roomFootpoint(room, at);
    for (const dx of [-.49, 0, .49]) for (const dy of [-.49, 0, .49]) {
      assert.deepEqual(roomPointAt(room, { x: center.x + dx * cell.width, y: center.y + dy * cell.height }), at);
    }
    // Projection does not turn a physical wall into a destination.
    assert.equal(passable(room, roomPointAt(room, center)!), !room.walls.some(w => w.x === x && w.y === y));
  }
  assert.equal(roomPointAt(room, { x: ROOM_FLOOR.x - 1, y: ROOM_FLOOR.y }), null);
  assert.equal(roomPointAt(room, { x: ROOM_FLOOR.x + ROOM_FLOOR.width, y: ROOM_FLOOR.y }), null);
  assert.equal(roomPointAt(room, { x: ROOM_FLOOR.x, y: ROOM_FLOOR.y + ROOM_FLOOR.height }), null);
});

test("Milo's partition is one continuous barrier with no internal end faces", () => {
  const room = buildRoom(812, 0, [], []);
  assert.deepEqual(wallEdges(room, { x: 5, y: 3 }), { north: true, east: true, south: false, west: true });
  assert.deepEqual(wallEdges(room, { x: 5, y: 4 }), { north: false, east: true, south: false, west: true });
  assert.deepEqual(wallEdges(room, { x: 5, y: 5 }), { north: false, east: true, south: true, west: true });
});


test("characters sharing a cell have separate portraits and labels inside their real cell", () => {
  const room = buildRoom(812, 0, [], []);
  const player = room.entities.find(e => e.id === "player")!, guard = room.entities.find(e => e.id === "guardian")!;
  guard.x = player.x; guard.y = player.y;
  const before = structuredClone(room);
  const a = roomEntityFootpoint(room, player), b = roomEntityFootpoint(room, guard);
  assert.ok(Math.abs(a.x - b.x) > 60);
  assert.deepEqual(roomPointAt(room, a), { x: player.x, y: player.y });
  assert.deepEqual(roomPointAt(room, b), { x: guard.x, y: guard.y });
  assert.deepEqual(room, before);
  guard.active = false;
  assert.deepEqual(roomEntityFootpoint(room, player), roomFootpoint(room, player));
});
