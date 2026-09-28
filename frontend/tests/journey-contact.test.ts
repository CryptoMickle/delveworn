import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import historical from "./fixtures/journey-v5-worlds.json";
import { checkProposal, newLivingSave, restoreSave, resolve, upgradeLivingSave, walkingSave, travelProposal, type World, type Save } from "../app/living-dungeon/journey/engine";
import { contactRoute, clearContact } from "../app/living-dungeon/journey/physical-contact";
import { floorDistance } from "../app/living-dungeon/journey/navigation";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { combatProposal, retaliation, vitality } from "../app/living-dungeon/journey/combat";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { hasUnsupportedOutcomeClaim } from "../app/living-dungeon/journey/dialogue";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { effect as e, proposal as p, loan, rescue, wait } from "./fixtures/journey";
const fresh = () => restoreSave(newLivingSave())!;
const thing = (w: World, id: string) => w.things.find(t => t.id === id)!;
const gap = (w: World, a: string, b: string) => floorDistance(roomLayout(w).pointFor(a), roomLayout(w).pointFor(b));
const take = (target: string, place: "player" | "milo" = "player") => p([e({ kind: "move", target, place })]);
const touch = (target: string, name = "handshake") => p([e({ kind: "contact", target, name })]);
function stores() { let w = resolve(fresh(), loan, 0).world; w = resolve(w, rescue, 0).world; return resolve(w, travelProposal(w, 1), 0).world; }

for (const f of historical) test(`v5 historical replay remains exact: ${f.name}`, () => {
  const w = restoreSave(f.save); assert.ok(w);
  assert.equal(createHash("sha256").update(JSON.stringify(w)).digest("hex"), f.worldHash);
  assert.deepEqual(restoreSave(compactSave(f.save as Save)), w);
});

test("v5 continuation preserves both rule boundaries, archives and an old final walk", () => {
  const old = historical.find(f => f.name === "v5-free-walk")!.save as Save, raw = JSON.stringify(old), before = restoreSave(old)!;
  const upgraded = upgradeLivingSave(old), after = restoreSave(upgraded)!;
  assert.equal(upgraded.version, 11); assert.equal(upgraded.legacyEntries, old.legacyEntries); assert.equal(upgraded.contactEntries, old.entries.length);
  assert.deepEqual(after, { ...before, living: { ...before.living!, rules:11 } }); assert.equal(JSON.stringify(old), raw);
  const walked = walkingSave(upgraded, { left: 18, top: 83 });
  assert.equal(walked.entries.length, old.entries.length + 1); assert.equal(walked.contactEntries, upgraded.contactEntries);
  assert.deepEqual(restoreSave(compactSave(walked)), restoreSave(walked));
  for (const boundary of [-1, .5, 9999, undefined]) assert.equal(restoreSave({ ...upgraded, contactEntries: boundary }), null);
  assert.equal(restoreSave({ ...upgraded, legacyEntries: upgraded.contactEntries! + 1 }), null);
  assert.equal(restoreSave({ ...old, contactEntries: 0 }), null);
});

test("a packed v5 journal switches to contact rules only after its archived history", () => {
  const old: Save = structuredClone(historical.find(f => f.name === "v5-fresh")!.save) as Save;
  for (let i = 0; i < 55; i++) old.entries.push({ proposal: wait, roll: 0 });
  const packed = compactSave(old), before = restoreSave(packed)!;
  assert.ok(packed.archive!.events.length > 0);
  const upgraded = upgradeLivingSave(packed);
  assert.equal(upgraded.contactEntries, 55); assert.equal(upgraded.legacyEntries, 0);
  assert.deepEqual(restoreSave(upgraded), { ...before, living: { ...before.living!, rules:11 } });
  upgraded.entries.push({ proposal: loan, roll: 0 });
  assert.ok(gap(restoreSave(upgraded)!, "player", "gary") <= 12.1);
  assert.deepEqual(restoreSave(compactSave(upgraded)), restoreSave(upgraded));
});

test("Gary's key and Kevin's hammer require a checked approach before ownership changes", () => {
  for (const [w, q, npc, item] of [[fresh(), loan, "gary", "key"], [stores(), take("hammer"), "kevin", "hammer"]] as const) {
    const raw = JSON.stringify(w), out = resolve(w, q, 0), staged = stageRoomTurn(w, q, out);
    const transfer = staged.beats.find(b => b.kind === "transfer" && b.target === item)!;
    assert.ok(transfer); assert.ok(staged.beats.findIndex(b => b.kind === "approach") < staged.beats.indexOf(transfer));
    assert.equal(thing(staged.beats[0].frame!, item).place, npc);
    assert.equal(thing(transfer.frame!, item).place, "player"); assert.ok(gap(transfer.frame!, "player", npc) <= 12.1);
    assert.ok(gap(out.world, "player", npc) <= 12.1); assert.equal(JSON.stringify(w), raw);
  }
});

test("hands cannot meet through the bench; a free actor walks around it first", () => {
  const w = fresh(); thing(w, "gary").tags.push("friendly"); w.actors = { player: { left: 44, top: 58 }, gary: { left: 44, top: 40 } };
  assert.ok(gap(w, "player", "gary") < 12.1); assert.equal(clearContact(w, "player", "gary", w.actors.player), false);
  const route = contactRoute(w, "player", "gary")!; assert.ok(route.length > 2);
  const out = resolve(w, touch("gary"), 0); assert.ok(clearContact(out.world, "player", "gary", out.world.actors!.player));
  assert.ok(gap(out.world, "player", "gary") <= 12.1);
  const staged = stageRoomTurn(w, touch("gary"), out); assert.equal(staged.beats[0].kind, "approach");
  assert.ok(out.changes.some(s => s === "You shake hands with Gary."));
});

test("being bound prevents distant pickup and contact but does not prevent ordinary speech", () => {
  const w = stores(); thing(w, "player").tags.push("bound"); const raw = JSON.stringify(w);
  assert.equal(contactRoute(w, "player", "kevin"), null);
  for (const q of [take("hammer"), touch("kevin")]) { assert.equal(checkProposal(w, q).ok, false); assert.throws(() => resolve(w, q, 0)); }
  const reply = resolve(w, p([e({ target: "kevin", text: "I can hear you." })]), 0);
  assert.equal(reply.world.turn, w.turn + 1); assert.equal(thing(reply.world, "hammer").place, "kevin");
  assert.equal(JSON.stringify(w), raw);
});

test("a blocked target stops a transfer before any turn or inventory change", () => {
  const w = stores(); w.actors = { player: { left: 20, top: 82 }, kevin: { left: 44, top: 49 } };
  // A legacy position inside furniture is not an excuse to transfer through it.
  const before = JSON.stringify(w); assert.equal(contactRoute(w, "player", "kevin"), null);
  assert.match(checkProposal(w, take("hammer")).reason, /cannot reach.*Clear a path/);
  assert.equal(JSON.stringify(w), before);
  w.actors.kevin = { left: 52, top: 40 }; const out = resolve(w, take("hammer"), 0);
  assert.equal(thing(out.world, "hammer").place, "player"); assert.equal(out.world.turn, w.turn + 1);
});

test("a failed melee attack still reaches its target, while unreachable attackers cannot hit back", () => {
  const w = fresh(), q = combatProposal("strike", "gary"), out = resolve(w, q, 99);
  assert.equal(vitality(out.world, "gary").health, 12); assert.ok(vitality(out.world, "player").health < 24);
  assert.ok(gap(out.world, "player", "gary") <= 12.1);
  const staged = stageRoomTurn(w, q, out); assert.ok(staged.beats.findIndex(b => b.kind === "approach") < staged.beats.findIndex(b => b.kind === "miss"));
  const blocked = fresh(); blocked.combat = { health: {}, disarmed: [], engaged: ["gary"], surrendered: [], openingTurn: null };
  blocked.actors = { player: { left: 44, top: 49 }, gary: { left: 70, top: 52 } };
  const changes: string[] = []; retaliation(blocked, wait, true, changes, []);
  assert.equal(vitality(blocked, "player").health, 24); assert.match(changes.join(" "), /cannot reach you.*No blow lands/);
  blocked.actors.player = { left: 84, top: 80 }; retaliation(blocked, wait, true, changes, []);
  assert.equal(vitality(blocked, "player").health, 21); assert.ok(gap(blocked, "player", "gary") <= 12.1);
});

test("Milo must be able to approach Kevin before receiving a gift", () => {
  const w = stores(), q = take("hammer", "milo"); thing(w, "milo").tags.push("bound");
  assert.equal(checkProposal(w, q).ok, false); thing(w, "milo").tags = thing(w, "milo").tags.filter(t => t !== "bound");
  const out = resolve(w, q, 0); assert.equal(thing(out.world, "hammer").place, "milo"); assert.ok(gap(out.world, "milo", "kevin") <= 12.1);
});

test("a line to Milo during melee does not pull the player away before the blow is shown", () => {
  const w = fresh(); w.actors = { player: { left: 20, top: 80 }, gary: { left: 84, top: 30 }, milo: { left: 10, top: 80 } };
  const q = combatProposal("strike", "gary"); q.effects.push(e({ target: "milo", text: "Stay there while I deal with Gary!" }));
  const out = resolve(w, q, 0), staged = stageRoomTurn(w, q, out);
  const hit = staged.beats.find(b => b.kind === "damage" && b.target === "gary")!;
  assert.ok(hit); assert.ok(gap(hit.frame!, "player", "gary") <= 12.1);
});

test("contact records a fact, not permanent cooperation; dialogue cannot fabricate it", () => {
  const save = newLivingSave(); save.runId = "contact-fact-test";
  for (const q of [loan, rescue, travelProposal(resolve(resolve(fresh(), loan, 0).world, rescue, 0).world, 1), touch("kevin")]) {
    const w = restoreSave(save)!, out = resolve(w, q, 0), staged = stageRoomTurn(w, q, out);
    save.entries.push({ proposal: q, roll: 0, scene: staged.positions });
  }
  const replay = readJourney(save)!;
  assert.ok(replay.memory.events.some(e => e.text === "You shake hands with Quartermaster Kevin."));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(save)))), replay.world);
  const w = fresh(), fake = p([e({ target: "gary", text: "I am holding your hand." })]);
  assert.equal(hasUnsupportedOutcomeClaim(w, fake), true);
  assert.equal(checkProposal(w, touch("gary")).ok, false);
  assert.equal(checkProposal(stores(), touch("kevin", "toString")).ok, false);
  const beforeTrust = w.garyTrust, out = resolve(w, { ...touch("gary"), risk: "uncertain" }, 0);
  assert.equal(out.world.garyTrust, beforeTrust); assert.equal(out.world.garyPermission, false);
});
