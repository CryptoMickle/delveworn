import test, { type TestContext } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkProposal, newLivingSave, resolve, restoreSave, travelProposal, type Proposal, type Save } from "../app/living-dungeon/journey/engine";
import { combatProposal } from "../app/living-dungeon/journey/combat";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { narratedPickupBatch } from "../app/living-dungeon/journey/pickup-narration";
import { itemOwner } from "../app/living-dungeon/journey/item-agreements";
import { companyProposal } from "../app/living-dungeon/journey/milo-company";
import { placementStep } from "./fixtures/object-placement";
import { holdProposal } from "../app/living-dungeon/journey/milo-help";
import { buildScreen, craftSave } from "./fixtures/craft-sequence";
import { openingAgendaSave } from "./fixtures/opening-agenda";
import { reportSave } from "./fixtures/report-delivery";
import { holdSave } from "./fixtures/milo-hold";
import { effect as e, proposal as p, loan, rescue, wait } from "./fixtures/journey";

const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const collect = (ids = ["water-jug", "bell", "rope"]) => p(ids.map(target => e({ kind: "move", target, place: "player" })));

/** Resolve and stage actual accepted actions; classification must never edit the
 * exact saved journal, its replayed world, or the captured accepted timeline. */
function receipt(t: TestContext, save: Save, proposal: Proposal, expected: boolean, roll = 0) {
  const rawSave = JSON.stringify(save), before = restoreSave(save)!;
  assert.ok(before);
  const beforeHash = hash(before), checked = checkProposal(before, proposal);
  assert.equal(checked.ok, true, checked.reason);
  const outcome = resolve(before, proposal, roll), moment = stageRoomTurn(before, proposal, outcome);
  const captured = JSON.stringify({ before, proposal, outcome, moment }), momentHash = hash(moment);
  const stored = { ...save, entries: [...save.entries, { proposal, roll, scene: moment.positions }] };
  const rawStored = JSON.stringify(stored), savedHash = hash(stored), restoredHash = hash(restoreSave(stored));
  const classified = narratedPickupBatch(moment);
  assert.equal(JSON.stringify({ before, proposal, outcome, moment }), captured, "classification preserves the accepted receipt byte for byte");
  assert.equal(hash(moment), momentHash);
  assert.equal(JSON.stringify(save), rawSave, "synthetic source save remains untouched");
  assert.equal(hash(restoreSave(save)), beforeHash, "journal replay remains exact");
  assert.equal(JSON.stringify(stored), rawStored);
  assert.equal(hash(stored), savedHash);
  assert.equal(hash(restoreSave(JSON.parse(rawStored))), restoredHash, "saved accepted action survives serialization exactly");
  t.diagnostic(JSON.stringify({ classified, expected, stagedSha256: momentHash, saveSha256: savedHash, restoredSha256: restoredHash, beats: moment.beats.map(b => ({ kind: b.kind, target: b.target, gesture: b.interaction?.gesture, preparation: b.preparation })) }));
  assert.equal(classified, expected);
  return { before, outcome, moment };
}

test("actual three-item collection can start with its spoken receipt", t => {
  const { outcome, moment } = receipt(t, newLivingSave(), collect(), true);
  assert.equal(outcome.success, true);
  for (const id of ["water-jug", "bell", "rope"]) assert.equal(outcome.world.things.find(x => x.id === id)!.place, "player");
  assert.equal(new Set(moment.beats.filter(b => b.kind === "transfer").map(b => b.target)).size, 3);
});

test("one actual pickup retains the immediate timeline", t => {
  const { moment } = receipt(t, newLivingSave(), collect(["bell"]), false);
  assert.equal(moment.beats.filter(b => b.kind === "transfer").length, 1);
});

test("rescuing Milo does not exclude a later pure collection", t => {
  const { before, outcome } = receipt(t, craftSave(), collect(), true);
  assert.equal(before.things.find(x => x.id === "milo")!.tags.includes("bound"), false);
  assert.equal(outcome.success, true);
});

test("Milo's explicitly agreed following route does not exclude a pure collection", t => {
  let save = newLivingSave();
  for (const plan of [loan, rescue, companyProposal("follow")]) save = placementStep(save, plan);
  const { before, outcome, moment } = receipt(t, save, collect(["water-jug", "bell"]), true);
  assert.equal(before.company?.status, "following");
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.some(b => b.kind === "approach" && b.target === "milo" && b.route?.length && b.frame?.company?.status === "following" && !b.interaction), "actual agreed companion walking is present");
});

test("an actual NPC gift mixed with loose pickups keeps its own presentation", t => {
  const plan = p([e({ kind: "agreement", target: "gary", name: "gift", materials: ["key"] }), ...collect(["bell", "water-jug"]).effects], { risk: "uncertain" });
  const { outcome, moment } = receipt(t, newLivingSave(), plan, false);
  assert.equal(outcome.success, true);
  assert.equal(itemOwner(outcome.world, "key"), "player");
  assert.ok(moment.beats.some(b => b.kind === "transfer" && b.interaction?.actor === "gary"));
});

test("taking an NPC-held key is not treated as an ordinary batch pickup", t => {
  const plan = p([...collect(["key", "bell", "water-jug"]).effects], { risk: "bold" });
  const { outcome, moment } = receipt(t, newLivingSave(), plan, false);
  assert.equal(outcome.world.things.find(x => x.id === "key")!.place, "player");
  assert.equal(itemOwner(outcome.world, "key"), "gary", "taking the key does not gift it");
  assert.ok(moment.beats.some(b => b.kind === "transfer" && b.interaction?.actor === "gary"));
});

test("material gathering and a constructed screen preserve preparation order", t => {
  const { outcome, moment } = receipt(t, craftSave(), buildScreen(), false);
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.filter(b => b.preparation).length >= 2);
  assert.ok(moment.beats.some(b => b.kind === "craft"));
});

test("dialogue following two actual pickups is not delayed by a collection latch", t => {
  const plan = p([...collect(["water-jug", "bell"]).effects, e({ target: "gary", text: "I am looking at the bell." })]);
  const { outcome, moment } = receipt(t, newLivingSave(), plan, false);
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.some(b => b.kind === "speech"));
});

test("a real repair with gathered tools retains its consequence timeline", t => {
  const plan = p([e({ kind: "repair", target: "stores-door", materials: ["stores-boards"] })]);
  const save = placementStep(craftSave(1), collect(["hammer"]));
  const { outcome, moment } = receipt(t, save, plan, false);
  assert.equal(outcome.success, true);
  assert.ok(outcome.world.things.find(x => x.id === "stores-door")!.tags.includes("open"));
  assert.ok(moment.beats.some(b => b.interaction?.gesture === "repair"));
});

test("actual courier delivery cannot wait behind pickup narration", t => {
  const { outcome, moment } = receipt(t, reportSave(true), wait, false);
  assert.equal(outcome.world.reports[0].status, "sent");
  assert.ok(moment.beats.some(b => b.kind === "report"));
});

test("a fight and its actual injury keep immediate consequences", t => {
  const { outcome, moment } = receipt(t, newLivingSave(), combatProposal("strike", "gary"), false);
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.some(b => b.kind === "damage" && b.target === "player"));
});

test("a real room departure cannot use a pickup narration latch", t => {
  const save = craftSave(), before = restoreSave(save)!;
  const { outcome, moment } = receipt(t, save, travelProposal(before, 1), false);
  assert.equal(outcome.world.room, 1);
  assert.notEqual(outcome.world.room, before.room);
  assert.ok(moment.beats.some(b => b.kind === "notice" && b.text.includes("enter")));
});

test("completed pickups before an interrupted gate attempt remain immediate", t => {
  const plan = p([...collect(["water-jug", "bell"]).effects, e({ kind: "tag", target: "door", tag: "open", enabled: true })], { risk: "bold" });
  const { outcome, moment } = receipt(t, openingAgendaSave(), plan, false, 99);
  assert.equal(outcome.success, false);
  assert.ok(moment.interruption);
  assert.ok(moment.beats.filter(b => b.kind === "transfer").length >= 2, "both completed pickups exist before the later failed action");
});

test("Milo performing a requested material task is distinct from ordinary following", t => {
  const { outcome, moment } = receipt(t, holdSave(true), holdProposal("archive-boards", "archive-door"), false);
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.some(b => b.interaction?.actor === "milo"));
});


test("a guard investigating a sound after collection keeps the whole consequential timeline", t => {
  const plan = p([...collect(["water-jug", "bell"]).effects, e({ kind: "sound", target: "bell" })], { risk: "uncertain" });
  const { outcome, moment } = receipt(t, newLivingSave(), plan, false);
  assert.equal(outcome.success, true);
  assert.ok(moment.beats.some(b => b.kind === "sound"));
  assert.ok(moment.beats.some(b => b.kind === "approach" && b.target === "gary"));
});
