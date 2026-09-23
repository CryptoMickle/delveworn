import { test } from "node:test";
import assert from "node:assert/strict";
import { initialWorld, resolve, restoreSave, type World } from "../app/living-dungeon/journey/engine";
import { roomTurn } from "../app/living-dungeon/journey/room-events";
import { combatProposal } from "../app/living-dungeon/journey/combat";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { effect, proposal, loan, rescue, fixture, open, wait } from "./fixtures/journey";
const run = (w: World, p: ReturnType<typeof proposal>, roll = 0) => roomTurn(w, p, resolve(w, p, roll));

test("only committed dialogue appears; failed deals cannot speak or hand over the key", () => {
  const w = initialWorld("receipts"), raw = JSON.stringify(w);
  const success = run(w, loan), failed = run(w, loan, 99);
  assert.equal(success.beats.find(b => b.kind === "speech")?.text, loan.effects[0].text);
  const key = success.beats.find(b => b.kind === "transfer" && b.target === "key")!;
  assert.deepEqual(key.from, roomLayout(w).pointFor("gary"));
  assert.deepEqual(key.point, roomLayout(w).pointFor("player"));
  assert.ok(!failed.beats.some(b => ["speech", "transfer", "friendly"].includes(b.kind)));
  assert.ok(failed.beats.some(b => b.kind === "miss"));
  assert.equal(JSON.stringify(w), raw);
});
test("freeing Milo and opening the gate produce different visual events", () => {
  const w = resolve(initialWorld("rescue"), loan, 0).world;
  const turn = run(w, rescue);
  assert.ok(turn.beats.some(b => b.kind === "free" && b.target === "milo"));
  assert.ok(turn.beats.some(b => b.kind === "open" && b.target === "door"));
});
test("a construction uses the real created object and remains at its actual location", () => {
  const w = initialWorld("craft");
  const p = proposal([effect({ kind: "craft", materials: ["planks", "cloth"], name: "Cloaked screen", text: "A wooden screen.", traits: ["wooden", "cloth", "barrier", "portable"], place: "entry" })]);
  const out = resolve(w, p, 0), turn = roomTurn(w, p, out), made = out.world.things.find(t => t.id.startsWith("made-"))!;
  assert.ok(made);
  const beat = turn.beats.find(b => b.kind === "craft")!;
  assert.equal(beat.item?.id, made.id);
  assert.deepEqual(beat.point, roomLayout(out.world).pointFor(made.id));
});
test("failed attacks show real retaliation, never invented damage to the target", () => {
  const w = initialWorld("fight"), p = combatProposal("strike", "gary");
  const failed = run(w, p, 99), success = run(w, p);
  assert.ok(!failed.beats.some(b => b.kind === "damage" && b.target === "gary"));
  assert.ok(failed.beats.some(b => b.kind === "damage" && b.target === "player" && b.text.startsWith("−3")));
  assert.ok(success.beats.some(b => b.kind === "damage" && b.target === "gary" && b.text.startsWith("−5")));
});
test("the room explains a gate that the guard closes again within the same turn", () => {
  const w = resolve(initialWorld("closed"), open("door"), 0).world;
  const turn = run(w, wait);
  assert.ok(turn.beats.some(b => b.kind === "closed" && b.text.includes("again")));
  assert.ok(!turn.beats.some(b => b.kind === "open"));
});
test("reports reflect actual queued and stopped states", () => {
  let w = restoreSave(fixture(2))!;
  const p = proposal([effect({ kind: "craft", materials: ["archive-boards"], name: "Lever", text: "A wooden lever.", traits: ["wooden", "tool", "portable"], place: "player" })]);
  const out = resolve(w, p, 0);
  assert.ok(roomTurn(w, p, out).beats.some(b => b.kind === "report" && b.text.includes("queued")));
  w = out.world;
  const stop = proposal([effect({ kind: "tag", target: "conduit", tag: "open", enabled: false })]);
  assert.ok(run(w, stop).beats.some(b => b.kind === "report" && b.text === "Report stopped"));
});

test("water and extinguishing show only actual changes to the target", () => {
  const w = initialWorld("water");
  const p = proposal([effect({kind:"pour",target:"torch",materials:["water-jug"]})],{risk:"bold"});
  const done = run(w,p), failed = run(w,p,99);
  assert.ok(done.beats.some(b=>b.kind==="wet" && b.target==="torch"));
  assert.ok(done.beats.some(b=>b.kind==="dark" && b.target==="torch"));
  assert.ok(!failed.beats.some(b=>b.kind==="wet" || b.kind==="dark"));
});

test("a person keeping quiet is not described as physically wrapped", () => {
  const turn=run(initialWorld("quiet"),proposal([effect({kind:"tag",target:"player",tag:"quiet",enabled:true})]));
  assert.equal(turn.beats.find(b=>b.kind==="quiet")?.text,"Keeping quiet");
});
