import test from "node:test";
import assert from "node:assert/strict";
import { aiContext, newSave, restoreSave, walkingSave, resolveWalk, resolve, travelProposal } from "../app/living-dungeon/journey/engine";
import { walkRoute } from "../app/living-dungeon/journey/navigation";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { fixture, proposal, effect, wait } from "./fixtures/journey";

test("walking preserves old saves and all timers, records the real position and coalesces repeated steps", () => {
  const old = fixture(2), raw = JSON.stringify(old), before = restoreSave(old)!;
  const route = walkRoute(before, { left: 75, top: 84 }); assert.ok(route);
  const next = walkingSave(old, { left: 75, top: 84 }), after = restoreSave(next)!;
  assert.equal(next.version, 2); assert.equal(JSON.stringify(old), raw);
  assert.deepEqual(next.entries.slice(0, -1), old.entries);
  assert.equal(after.turn, before.turn); assert.deepEqual(after.reports, before.reports);
  assert.deepEqual(after.memories, before.memories); assert.deepEqual(after.agreements, before.agreements);
  assert.deepEqual(after.navigation?.point, { left: 75, top: 84 });
  assert.equal(aiContext(after).things.find(t => t.id === "player")?.place, "gate");
  const again = walkingSave(next, { left: 24, top: 84 });
  assert.equal(again.entries.length, next.entries.length);
  const back = walkingSave(again, roomLayout(before).pointFor("player"));
  assert.equal(back.entries.length, old.entries.length); assert.deepEqual(restoreSave(back), before);
});

test("paths go around the workbench, reject walls and furniture, and exist in every room", () => {
  for (const room of [0, 1, 2, 3]) {
    const world = restoreSave(fixture(room))!;
    assert.ok(walkRoute(world, { left: 75, top: 84 }));
    assert.equal(walkRoute(world, { left: 44, top: 47 }), null);
    assert.equal(walkRoute(world, { left: 50, top: 9 }), null);
    assert.equal(walkRoute(world, { left: NaN, top: 80 }), null);
    assert.equal(walkRoute(world, roomLayout(world).pointFor(room === 0 ? "gary" : room === 1 ? "kevin" : room === 2 ? "witness" : "echo")), null);
  }
  const world = resolveWalk(restoreSave(newSave())!, { left: 20, top: 61 });
  const route = walkRoute(world, { left: 72, top: 37 })!;
  assert.ok(route.length > 2, "the straight line would cut through the workbench");
  for (let i = 1; i < route.length; i++) for (let step = 0; step <= 100; step++) {
    const x = route[i-1].left + (route[i].left-route[i-1].left)*step/100;
    const y = route[i-1].top + (route[i].top-route[i-1].top)*step/100;
    assert.ok(!(x > 26 && x < 62 && y > 39 && y < 57), "a walking segment must not pass through the bench");
  }
});

test("free movement cannot release Milo, open a gate, leave a room or move a bound player", () => {
  const world = restoreSave(newSave())!;
  const moved = resolveWalk(world, { left: 85, top: 69 });
  assert.equal(moved.room, 0); assert.equal(moved.won, false);
  assert.deepEqual(moved.things.filter(t => t.id !== "player"), world.things.filter(t => t.id !== "player"));
  world.things.find(t => t.id === "player")!.tags.push("bound");
  assert.throws(() => resolveWalk(world, { left: 85, top: 69 }));
  world.things.find(t => t.id === "player")!.tags = []; world.won = true;
  assert.throws(() => resolveWalk(world, { left: 85, top: 69 }));
});

test("the open floor extends to the back and sides in every room without invalidating old saves", () => {
  for (const room of [0, 1, 2, 3]) {
    const save = fixture(room), world = restoreSave(save)!, raw = JSON.stringify(save);
    for (const point of [{left:50,top:22},{left:7,top:60},{left:93,top:75},{left:50,top:88}]) {
      assert.ok(walkRoute(world, point), `Room ${room}: floor at ${JSON.stringify(point)}`);
      const next = walkingSave(save, point);
      assert.deepEqual(restoreSave(next)?.navigation?.point, point);
      assert.equal(restoreSave(next)?.turn, world.turn);
    }
    assert.equal(walkRoute(world, {left:50,top:9}), null);
    assert.equal(walkRoute(world, {left:3,top:60}), null);
    assert.equal(JSON.stringify(save), raw);
  }
});

test("a changed destination routes from the visible position and keeps only the newest destination", () => {
  const first = walkingSave(newSave(), {left:80,top:85}), world = restoreSave(first)!;
  const from = {left:37,top:83}, target = {left:12,top:65};
  const route = walkRoute(world, target, from)!;
  assert.deepEqual(route[0], from);
  assert.deepEqual(route.at(-1), target);
  const changed = walkingSave(first, target, from);
  assert.deepEqual(changed.entries, [{walk:target}]);
  assert.equal(restoreSave(changed)?.turn, 0);
  // Clicking the old destination is valid while still on the way to it.
  assert.doesNotThrow(() => walkingSave(first, {left:80,top:85}, from));
  assert.equal(walkRoute(world, {left:44,top:48}, from), null);
  assert.equal(walkRoute(world, target, {left:NaN,top:80}), null);
});

test("later attempts retain or reset position correctly and the old sound stays at its origin", () => {
  const save = fixture(1), before = restoreSave(save)!;
  const p = proposal([effect({ kind: "sound", target: "bell" })]);
  save.entries.push({proposal:p,roll:0});
  const sounded = restoreSave(save)!, sound = roomLayout(sounded).soundPoint;
  const walked = walkingSave(save, {left:75,top:84}), world = restoreSave(walked)!;
  assert.deepEqual(roomLayout(world).soundPoint, sound);
  assert.equal(world.turn, before.turn+1);
  const waited = resolve(world, wait, 0).world;
  assert.deepEqual(waited.navigation, world.navigation);
  const moved = resolve(world, proposal([effect({kind:"move",target:"player",place:"table"})]), 0).world;
  assert.equal(moved.navigation, undefined);
  const nextRoom = resolve(world, travelProposal(world, 2), 0).world;
  assert.equal(nextRoom.navigation, undefined); assert.equal(nextRoom.room, 2);
  assert.equal(restoreSave({...walked,version:1}), null);
  assert.equal(restoreSave({...walked,entries:[...walked.entries,{walk:{left:50,top:0}}]}), null);
});
