import test from "node:test";
import assert from "node:assert/strict";
import { checkProposal, resolve, restoreSave, validProposal, type Save } from "../app/living-dungeon/journey/engine";
import { itemOwner } from "../app/living-dungeon/journey/item-agreements";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { EQUIPPED_SWORD, equippedSwordAvailable } from "../app/living-dungeon/journey/unshackle";
import captured from "./fixtures/player-roles-recheck-live.json";

function replay(name: string) {
  const record = captured.cases.find(c => c.name === name)!;
  const original = JSON.stringify(record), save = record.save as Save;
  const before = restoreSave(save)!;
  assert.ok(before);
  const proposal = record.proposal;
  assert.ok(validProposal(proposal), "The actual recorded reply must retain its executable schema.");
  const checked = checkProposal(before, proposal);
  assert.ok(checked.ok, checked.reason);
  const result = resolve(before, proposal, record.roll);
  assert.ok(result.success, "The actual recorded roll succeeds.");
  const playback = stageRoomTurn(before, proposal, result);
  const replayOnly: Save = { ...save, entries: [...save.entries, { proposal, roll: record.roll }] };
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(replayOnly))), result.world);
  const saved: Save = { ...save, entries: [...save.entries, { proposal, roll: record.roll, scene: playback.positions }] };
  assert.deepEqual(saved.entries.slice(0, -1), save.entries, "The request's prior history is preserved.");
  // The UI scene also serializes NPCs still standing at their default points.
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))), {
    ...result.world, actors: { ...result.world.actors, ...playback.positions },
  });
  assert.equal(JSON.stringify(record), original, "The captured request and reply are immutable.");
  assert.deepEqual(result.world.things.map(t => t.id).sort(), before.things.map(t => t.id).sort(), "No item or person is duplicated or invented.");
  return { record, before, result, after: result.world, playback };
}

test("the actual sword-lever reply uses equipped equipment, frees Milo and reloads without an inventory sword", () => {
  const { record, before, after, playback } = replay("equipped-sword");
  assert.equal(record.proposal.risk, "bold");
  assert.deepEqual(record.proposal.effects.map(e => [e.kind, e.target, e.materials]), [["unshackle", "milo", [EQUIPPED_SWORD]]]);
  assert.ok(equippedSwordAvailable(before));
  assert.ok(equippedSwordAvailable(after));
  assert.equal(after.things.some(t => t.id === EQUIPPED_SWORD), false);
  assert.equal(after.things.find(t => t.id === "milo")!.tags.includes("bound"), false);
  assert.equal(after.turn, before.turn + 1);
  assert.equal(after.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(itemOwner(after, "key"), itemOwner(before, "key"));
  assert.deepEqual(after.combat?.disarmed, before.combat?.disarmed);
  assert.equal(after.things.find(t => t.id === "door")!.tags.includes("open"), false);
  assert.match(playback.beats.find(b => b.kind === "free" && b.target === "milo")!.text, /equipped sword/i);
});

test("the actual Gary reply borrows, rescues, returns and delegates gate opening in order before reload", () => {
  const { before, after, result, playback } = replay("gary-gate-sequence");
  const steps = result.segments!;
  assert.deepEqual(steps.map(s => s.proposal.effects[0].kind), ["move", "unshackle", "move", "say", "operate"]);
  assert.equal(steps[0].result.world.things.find(t => t.id === "key")!.place, "player");
  assert.equal(steps[0].result.world.things.find(t => t.id === "milo")!.tags.includes("bound"), true);
  assert.equal(steps[1].result.world.things.find(t => t.id === "milo")!.tags.includes("bound"), false);
  assert.equal(steps[1].result.world.things.find(t => t.id === "key")!.place, "player");
  assert.equal(steps[2].result.world.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(steps[2].result.world.agreements.find(a => a.condition === "return-key")!.status, "kept");
  assert.equal(steps[2].result.world.things.find(t => t.id === "door")!.tags.includes("open"), false);
  const gate = steps.at(-1)!;
  assert.equal(gate.proposal.effects[0].name, "gary");
  assert.equal(gate.proposal.risk, "safe");
  assert.deepEqual(roomLayout(after).pointFor("player"), roomLayout(gate.before).pointFor("player"), "Gary operates the gate without substituting player movement.");
  assert.equal(after.things.find(t => t.id === "door")!.tags.includes("open"), true);
  assert.equal(itemOwner(after, "key"), "gary");
  assert.equal(after.things.find(t => t.id === "key")!.place, "gary");
  assert.ok(equippedSwordAvailable(after));
  assert.equal(after.room, before.room, "Opening the gate does not add unrequested travel.");
  assert.equal(after.turn, before.turn + 5);
  const gateBeat = playback.beats.findIndex(b => b.kind === "open");
  assert.equal(playback.beats[gateBeat].text, "Gary opened the gate");
  assert.ok(playback.beats.findIndex(b => b.kind === "speech" && b.target === "gary") > gateBeat, "Gary announces completion after the gate opens.");
});
