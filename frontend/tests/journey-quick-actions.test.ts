import assert from "node:assert/strict";
import test from "node:test";
import { checkProposal, resolve, restoreSave, type Save, type World } from "../app/living-dungeon/journey/engine";
import { newCampaignSave, newOpeningSave } from "../app/living-dungeon/journey/side-trip";
import { quickActions } from "../app/living-dungeon/journey/quick-actions";

const opening = ["gary-release", "open-door", "travel-1", "take-hammer", "repair-stores-door", "travel-2", "open-archive-door", "travel-3", "open-echo-door"];
const thing = (world: World, id: string) => world.things.find(item => item.id === id)!;

function follow(save: Save, path: string[]) {
  let world = restoreSave(save)!;
  for (const id of path) {
    const before: string = JSON.stringify(world);
    const options = quickActions(world);
    assert.equal(JSON.stringify(world), before);
    assert.ok(options.length <= 4, "keep the action tray short");
    const action = options.find(option => option.id === id);
    assert.ok(action, `${id} missing in room ${world.room}: ${options.map(option => option.id).join(", ")}`);
    assert.deepEqual(checkProposal(world, action.proposal).chance, action.chance);
    const result = resolve(world, action.proposal, 0);
    assert.ok(result.success, result.changes.join(" "));
    save.entries.push({ proposal: action.proposal, roll: 0 });
    world = result.world;
  }
  assert.deepEqual(restoreSave(save), world, "local quick actions replay as ordinary turns");
  return world;
}

test("a fresh campaign can rescue Milo and reach the surface with checked local actions", () => {
  const save = newCampaignSave();
  const initial = restoreSave(save)!;
  assert.ok(quickActions(initial).every(action => !action.id.startsWith("travel")));
  assert.equal(quickActions(initial).find(action => action.id === "gary-release")?.chance, 80);
  const threshold = follow(save, opening);
  assert.ok(!thing(threshold, "milo").tags.includes("bound"));
  assert.equal(thing(threshold, "key").place, "gary");
  assert.deepEqual(quickActions(threshold).map(action => action.id), ["travel-4", "travel-6", "travel-7"]);
  assert.equal(follow(save, ["travel-4"]).won, true);
});

test("the key route honours Gary's agreement and hides unsafe departures", () => {
  const save = newCampaignSave();
  const pending = follow(save, ["borrow-key", "unlock-milo", "open-door"]);
  assert.ok(!quickActions(pending).some(action => action.id === "travel-1"), "departing would break the promise");
  assert.equal(thing(pending, "key").place, "player");
  const stores = follow(save, ["return-key", "travel-1"]);
  assert.equal(stores.room, 1);
  assert.equal(stores.agreements[0]?.status, "kept");
});

test("the Works, lift and Foundry react to real materials and unlock an optional local route through the Heart", () => {
  const save = newCampaignSave();
  const beforeMaking = follow(save, [...opening, "travel-6", "turn-sluice", "brace-sluice", "repair-works-pump", "travel-8", "read-lift-route-plan", "travel-9", "repair-foundry-forge"]);
  assert.ok(quickActions(beforeMaking).some(action => action.id === "forge-pry"));
  const heart = follow(save, ["forge-guard", "travel-11", "manifold"]);
  assert.ok(thing(heart, "heart-manifold").tags.includes("open"));
  assert.ok(Object.values(heart.living!.functions).some(functions => functions.includes("heat-guard")));
  assert.equal(follow(save, ["travel-4"]).won, true);
});

test("a fight gets direct combat actions, and historical or defeated campaigns get no misleading choices", () => {
  assert.deepEqual(quickActions(restoreSave(newOpeningSave())!), []);
  const world = restoreSave(newCampaignSave())!;
  world.combat = { health: {}, disarmed: [], engaged: ["gary"], surrendered: [], openingTurn: 0 };
  assert.deepEqual(quickActions(world).map(action => action.id), ["strike", "guard", "retreat"]);
  world.combat.health.player = 0;
  assert.deepEqual(quickActions(world), []);
});
