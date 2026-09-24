import test from "node:test";
import assert from "node:assert/strict";
import { newLivingSave, restoreSave, resolve } from "../app/living-dungeon/journey/engine";
import { roomMaterials, connectedThings } from "../app/living-dungeon/journey/scene-details";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { effect as e, proposal as p } from "./fixtures/journey";

test("every loose object is painted or discoverable without changing the saved navigation layout", () => {
  const world = restoreSave(newLivingSave())!, before = JSON.stringify(world), layout = roomLayout(world);
  const materials = roomMaterials(world, layout);
  assert.ok(materials.overflow.some(t => t.id === "planks"));
  const visible = [...materials.bench, ...materials.floor, ...materials.overflow].map(t => t.id);
  assert.equal(new Set(visible).size, visible.length);
  for (const id of ["planks", "cloth", "rope", "bell", "water-jug"]) assert.ok(visible.includes(id));
  assert.equal(JSON.stringify(world), before);
  assert.deepEqual(roomLayout(world).points, layout.points);
  assert.deepEqual(roomLayout(world).navigationFloor, layout.navigationFloor);
});
test("occupied materials have one visible use and both ends remain inspectable", () => {
  let world = restoreSave(newLivingSave())!;
  world = resolve(world, p([e({ kind: "connect", target: "bell", materials: ["rope"] })]), 0).world;
  world = resolve(world, p([e({ kind: "tag", target: "gary", tag: "bound", enabled: true, materials: ["cloth"] })], { risk: "uncertain" }), 0).world;
  const materials = roomMaterials(world), loose = [...materials.bench, ...materials.floor, ...materials.overflow];
  assert.ok(!loose.some(t => ["rope", "cloth"].includes(t.id)));
  assert.deepEqual(connectedThings(world, "rope").map(t => t.id), ["bell"]);
  assert.deepEqual(connectedThings(world, "bell").map(t => t.id), ["rope"]);
  assert.deepEqual(connectedThings(world, "gary").map(t => t.id), ["cloth"]);
  world = resolve(world, p([e({ kind: "detach", target: "rope" })]), 0).world;
  const after = roomMaterials(world);
  assert.ok(![...after.bench, ...after.floor, ...after.overflow].some(t => t.id === "rope"));
  assert.equal(world.things.find(t => t.id === "rope")!.place, "player");
  assert.deepEqual(connectedThings(world, "bell"), []);
});
