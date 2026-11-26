import assert from "node:assert/strict";
import test from "node:test";
import { checkProposal, departureProposal, resolve, restoreSave, type Proposal, type Save, type World } from "../app/living-dungeon/journey/engine";
import { newCampaignSave, newOpeningSave } from "../app/living-dungeon/journey/side-trip";
import { actionsForThing } from "../app/living-dungeon/journey/quick-actions";
import { itemOwner, kevinThankYouOffer, thankYouGiftProposal } from "../app/living-dungeon/journey/item-agreements";

const thing = (world: World, id: string) => world.things.find(item => item.id === id)!;

function attempt(save: Save, proposal: Proposal) {
  const world = restoreSave(save)!;
  const checked = checkProposal(world, proposal);
  assert.ok(checked.ok, checked.reason);
  const result = resolve(world, proposal, 0);
  assert.ok(result.success, result.changes.join(" "));
  save.entries.push({ proposal, roll: 0 });
  assert.deepEqual(restoreSave(save), result.world);
  return result.world;
}

function move(save: Save, inspected: string, id: string) {
  const world = restoreSave(save)!;
  const before = JSON.stringify(world);
  const options = actionsForThing(world, inspected);
  assert.equal(JSON.stringify(world), before);
  const action = options.find(option => option.id === id);
  assert.ok(action, `${id} missing when inspecting ${inspected} in room ${world.room}: ${options.map(option => option.id).join(", ")}`);
  assert.equal(checkProposal(world, action.proposal).chance, action.chance);
  return attempt(save, action.proposal);
}

function travel(save: Save, destination: number) {
  return attempt(save, departureProposal(restoreSave(save)!, destination));
}

test("the Watch Room actions belong to the inspected person and never reveal a sequence", () => {
  const save = newCampaignSave();
  const world = restoreSave(save)!;
  for (const id of ["", "missing", "door", "kevin", "hammer"]) {
    assert.deepEqual(actionsForThing(world, id), []);
  }
  assert.ok(!actionsForThing(world, "milo").some(action => action.id === "gary-release"));
  assert.ok(actionsForThing(world, "milo").some(action => action.id === "force-chain"));
  const gary = actionsForThing(world, "gary");
  assert.equal(gary.find(action => action.id === "gary-release")?.chance, 80);
  assert.match(gary.find(action => action.id === "borrow-key")?.consequence ?? "", /Promise to return it/);
  assert.ok(!gary.some(action => action.id.startsWith("travel-")));
});

test("Gary's promise goes through the ordinary engine and the visible cost is grounded", () => {
  const save = newCampaignSave();
  const pending = move(save, "gary", "borrow-key");
  assert.equal(thing(pending, "key").place, "player");
  move(save, "milo", "unlock-milo");
  move(save, "gary", "open-door");
  const returned = move(save, "gary", "return-key");
  assert.equal(returned.agreements[0]?.status, "kept");
  const stores = travel(save, 1);
  assert.equal(stores.room, 1);
  assert.deepEqual(actionsForThing(stores, "door"), []);
});

test("repairing the ramp and keeping a real loan promise earns Kevin’s offer", () => {
  const save = newCampaignSave();
  move(save, "gary", "gary-release");
  move(save, "gary", "open-door");
  const stores = travel(save, 1);
  assert.deepEqual(actionsForThing(stores, "stores-door"), []);
  assert.ok(!actionsForThing(stores, "kevin").some(action => action.id === "return-hammer"));
  const withHammer = move(save, "kevin", "borrow-hammer");
  assert.equal(itemOwner(withHammer, "hammer"), "kevin");
  assert.equal(withHammer.living?.debts.find(debt => debt.item === "hammer")?.status, "active");
  assert.equal(kevinThankYouOffer(withHammer), false);
  assert.deepEqual(actionsForThing(withHammer, "stores-door"), []);
  const ready = move(save, "stores-boards", "take-stores-boards");
  const repair = actionsForThing(ready, "stores-door").find(action => action.id === "repair-stores-door-stores-boards");
  assert.match(repair?.consequence ?? "", /stays here.*keep your tool/);
  const repaired = move(save, "stores-door", "repair-stores-door-stores-boards");
  assert.equal(thing(repaired, "hammer").place, "player");
  assert.equal(kevinThankYouOffer(repaired), false);
  const returned = move(save, "kevin", "return-hammer");
  assert.equal(returned.living?.debts.find(debt => debt.item === "hammer")?.status, "kept");
  assert.equal(itemOwner(returned, "hammer"), "kevin");
  assert.equal(kevinThankYouOffer(returned), true);
  assert.ok(!actionsForThing(returned, "kevin").some(action => action.id === "borrow-hammer"));
  const accepted = attempt(save, thankYouGiftProposal());
  assert.equal(itemOwner(accepted, "hammer"), "player");
  assert.equal(accepted.living?.gifts?.hammer.reason, "ramp-and-return");
  assert.equal(travel(save, 2).room, 2);
});

test("a fight gets direct combat actions only for the inspected opponent", () => {
  assert.deepEqual(actionsForThing(restoreSave(newOpeningSave())!, "gary"), []);
  const world = restoreSave(newCampaignSave())!;
  world.combat = { health: {}, disarmed: [], engaged: ["gary"], surrendered: [], openingTurn: 0 };
  const moves = actionsForThing(world, "gary");
  assert.deepEqual(moves.map(action => action.id), ["strike", "guard", "disarm", "retreat"]);
  assert.match(moves.find(action => action.id === "guard")?.consequence ?? "", /20 percentage points/);
  const disarm = moves.find(action => action.id === "disarm")!;
  assert.ok(disarm.chance < 100);
  const disarmed = resolve(world, disarm.proposal, 0);
  assert.ok(disarmed.success);
  assert.ok(disarmed.world.combat?.disarmed.includes("gary"));
  assert.ok(!actionsForThing(disarmed.world, "gary").some(action => action.id === "disarm"));
  assert.deepEqual(actionsForThing(world, "rope"), []);
  world.combat.health.player = 0;
  assert.deepEqual(actionsForThing(world, "gary"), []);
});
