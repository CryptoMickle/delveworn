import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import history from "./fixtures/journey-v6-worlds.json";
import { newLivingSave, restoreSave, resolve, checkProposal, upgradeLivingSave, walkingSave, travelProposal, type Save, type World } from "../app/living-dungeon/journey/engine";
import { roomLayout, BENCH_POSITION } from "../app/living-dungeon/journey/scene-layout";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { floorDistance } from "../app/living-dungeon/journey/navigation";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { effect as e, proposal as p, loan, rescue, wait } from "./fixtures/journey";
const fresh = () => restoreSave(newLivingSave())!;
const item = (w: World, id: string) => w.things.find(t => t.id === id)!;
const point = (w: World, id = "player") => roomLayout(w).pointFor(id);
const pour = p([e({ kind: "pour", target: "torch", materials: ["water-jug"] })]);
const build = e({ kind: "craft", materials: ["planks", "cloth"], name: "Cloth screen", text: "Wood covered in cloth.", traits: ["wooden", "cloth", "portable", "barrier"], place: "entry" });
function stores() { let w = resolve(fresh(), loan, 0).world; w = resolve(w, rescue, 0).world; return resolve(w, travelProposal(w, 1), 0).world; }

for (const f of history) test(`v6 material history remains exact: ${f.name}`, () => {
  const world = restoreSave(f.save); assert.ok(world);
  assert.equal(createHash("sha256").update(JSON.stringify(world)).digest("hex"), f.worldHash);
  assert.deepEqual(restoreSave(compactSave(f.save as unknown as Save)), world);
});

test("upgrading keeps material boundaries, including packed v6 history and its last walk", () => {
  const old = structuredClone(history[0].save) as unknown as Save;
  for (let i = 0; i < 52; i++) old.entries.push({ proposal: wait, roll: 0 });
  old.entries.push({ walk: { left: 18, top: 84 } });
  const packed = compactSave(old), before = restoreSave(packed)!;
  const upgraded = upgradeLivingSave(packed);
  assert.equal(upgraded.version, 10); assert.equal(upgraded.materialEntries, 53); assert.equal(upgraded.contactEntries, 0);
  assert.deepEqual(restoreSave(upgraded), { ...before, living: { ...before.living!, rules:10 } });
  const walked = walkingSave(upgraded, { left: 12, top: 83 });
  assert.equal(walked.entries.length, packed.entries.length + 1);
  for (const materialEntries of [-1, 99999, .2, undefined]) assert.equal(restoreSave({ ...upgraded, materialEntries }), null);
  assert.equal(restoreSave({ ...upgraded, contactEntries: 54 }), null);
  assert.deepEqual(restoreSave(compactSave(walked)), restoreSave(walked));
});

test("pouring gathers the real bottle before walking to the flame and uses exactly one measure", () => {
  const before = fresh(), raw = JSON.stringify(before), out = resolve(before, pour, 0), staged = stageRoomTurn(before, pour, out);
  assert.equal(item(out.world, "water-jug").place, "player");
  assert.equal(item(out.world, "water-jug").water, item(before, "water-jug").water! - 1);
  const pickup = staged.beats.findIndex(b => b.kind === "transfer" && b.target === "water-jug");
  const dark = staged.beats.findIndex(b => b.kind === "dark");
  assert.ok(pickup >= 0 && dark > pickup); assert.ok(staged.beats.slice(pickup + 1, dark).some(b => b.kind === "approach"));
  assert.ok(item(staged.beats[pickup].frame!, "torch").tags.includes("burning"));
  assert.ok(floorDistance(point(out.world), point(out.world, "torch")) <= 11.1);
  assert.deepEqual(staged.positions!.player, point(out.world)); assert.equal(out.world.turn, 1); assert.equal(JSON.stringify(before), raw);
});

test("building then greeting continues from actual placement without resetting the actor", () => {
  const before = resolve(fresh(), loan, 0).world, q = p([build, e({ kind: "contact", target: "gary", name: "handshake" })]);
  const out = resolve(before, q, 0), first = stageRoomTurn(out.segments![0].before, out.segments![0].proposal, out.segments![0].result);
  const second = out.segments![1];
  assert.deepEqual(first.positions!.player, point(second.before));
  const craft = first.beats.findIndex(b => b.kind === "craft"), placed = first.beats.findIndex(b => b.kind === "transfer" && b.target.startsWith("made-"));
  assert.ok(craft > 0 && placed > craft); assert.ok(floorDistance(point(first.beats[craft].frame!), BENCH_POSITION) <= 11.1);
  assert.ok(first.beats.slice(craft + 1, placed).some(b => b.kind === "approach"));
  assert.equal(first.beats.filter(b => b.kind === "transfer" && ["planks", "cloth"].includes(b.target)).length, 2);
  assert.ok(floorDistance(point(out.world), point(out.world, "gary")) <= 12.1);
});

test("detaching restraints requires the anchor, and a blocked tool prevents material use", () => {
  const bound = resolve(fresh(), p([e({ kind: "tag", target: "gary", tag: "bound", enabled: true, materials: ["rope"] })], { risk: "uncertain" }), 0).world;
  bound.actors = { ...bound.actors, player: { left: 10, top: 85 }, gary: { left: 80, top: 30 } };
  const detach = p([e({ kind: "detach", target: "rope" })]), out = resolve(bound, detach, 0);
  assert.ok(floorDistance(point(out.world), point(out.world, "gary")) <= 12.1);
  const staged = stageRoomTurn(bound, detach, out);
  assert.equal(item(out.world, "rope").place, "player");
  assert.deepEqual(staged.positions!.gary, point(bound, "gary"));
  assert.deepEqual(staged.positions!.player, point(out.world));
  assert.equal(item(out.world, "gary").tags.includes("bound"), false); assert.equal(out.world.living!.links.length, 0);
  const w = fresh(); item(w, "water-jug").place = "milo"; w.actors = { player: { left: 10, top: 85 }, milo: { left: 44, top: 49 } };
  const raw = JSON.stringify(w); assert.equal(checkProposal(w, pour).ok, false); assert.equal(JSON.stringify(w), raw);
});

test("repair collects boards and Milo's tool before approaching the ramp", () => {
  const w = stores(); item(w, "hammer").place = "milo";
  const q = p([e({ kind: "repair", target: "stores-door", materials: ["stores-boards"] })]), out = resolve(w, q, 0);
  const staged = stageRoomTurn(w, q, out);
  assert.equal(item(out.world, "hammer").place, "player"); assert.ok(item(out.world, "stores-door").tags.includes("open"));
  assert.ok(staged.beats.some(b => b.kind === "transfer" && b.target === "hammer"));
  assert.ok(floorDistance(point(out.world), point(out.world, "stores-door")) <= 11.1);
});

test("failed material work keeps gathered supplies, never consumes them, and remembers the distinction", () => {
  const save = newLivingSave(), q = p([e({ kind: "pour", target: "gary", materials: ["water-jug"] })], { risk: "uncertain" });
  const before = restoreSave(save)!, out = resolve(before, q, 99), staged = stageRoomTurn(before, q, out);
  assert.equal(out.success, false); assert.equal(item(out.world, "water-jug").place, "player");
  assert.equal(item(out.world, "water-jug").water, item(before, "water-jug").water); assert.equal(item(out.world, "gary").tags.includes("wet"), false);
  save.entries.push({ proposal: q, roll: 99, scene: staged.positions });
  const history = readJourney(save)!;
  assert.ok(history.memory.events.some(f => /collected.*water/i.test(f.text)));
  assert.ok(history.memory.events.some(f => /Collected materials remain/.test(f.text)));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))), history.world);
});

test("gathered cloth and cord reappear on their anchors during the action, not only after playback", () => {
  for (const effect of [e({ kind: "muffle", target: "bell", materials: ["cloth"] }), e({ kind: "connect", target: "bell", materials: ["rope"] })]) {
    const before = fresh(), out = resolve(before, p([effect]), 0), staged = stageRoomTurn(before, p([effect]), out);
    const action = staged.beats.find(b => b.target === "bell" && ["quiet", "notice"].includes(b.kind))!;
    assert.ok(action);
    assert.equal(item(action.frame!, effect.materials[0]).place, item(out.world, "bell").place);
    assert.deepEqual(action.frame!.attachments, out.world.attachments);
    assert.deepEqual(action.frame!.living!.links, out.world.living!.links);
    const removed = p([e({ kind: "detach", target: effect.materials[0] })]), detached = resolve(out.world, removed, 0);
    assert.equal(item(detached.world, effect.materials[0]).place, "player");
    assert.equal(detached.world.attachments.length + detached.world.living!.links.length, 0);
    const removal = stageRoomTurn(out.world, removed, detached);
    assert.deepEqual(removal.positions!.player, point(detached.world));
    if(effect.kind === "muffle") assert.equal(item(removal.beats.find(b => b.text === "Unwrapped")!.frame!, "bell").tags.includes("quiet"), false);
  }
});
