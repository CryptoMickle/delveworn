import test from "node:test";
import assert from "node:assert/strict";
import { fastAction } from "../app/living-dungeon/journey/fast-action";
import { emptyConversation } from "../app/living-dungeon/journey/conversation";
import { checkProposal, restoreSave, resolve, validProposal, type Proposal, type World } from "../app/living-dungeon/journey/engine";
import { newCampaignSave, newHeartSave } from "../app/living-dungeon/journey/side-trip";
import { vitality } from "../app/living-dungeon/journey/combat";
import { effect, proposal } from "./fixtures/journey";

const fresh = () => restoreSave(newCampaignSave())!;
function ready(world: World, text: string): Proposal {
  const plan = fastAction(world, text);
  assert.ok(plan, text);
  assert.equal(validProposal(plan), true, text);
  assert.equal(plan.status, "ready", text);
  assert.equal(checkProposal(world, plan).ok, true, text);
  return plan;
}

test("explicit waiting advances exactly one turn with a standard saveable proposal and no new consent", () => {
  for (const text of ["Wait one turn", "Wait for one turn.", "Watch for 1 turn!", "please wait one turn", "  WAIT ONE TURN  "]) {
    const world = fresh(), before = JSON.stringify(world), plan = ready(world, text);
    assert.deepEqual(plan.effects.map(e => e.kind), ["wait"]);
    assert.equal(plan.risk, "safe");
    assert.deepEqual(plan.agreements, []);
    assert.equal(plan.garyDecision, "none");
    const out = resolve(world, plan, 99);
    assert.equal(out.success, true);
    assert.equal(out.world.turn, world.turn + 1);
    assert.equal(out.world.garyPermission, world.garyPermission);
    assert.deepEqual(out.world.agreements, world.agreements);
    assert.equal(out.world.things.find(t => t.id === "key")!.place, "gary");
    assert.ok(out.world.things.find(t => t.id === "milo")!.tags.includes("bound"));
    assert.equal(JSON.stringify(world), before);
  }
});

test("each own-sword stance preserves real ownership, items and NPC permission", () => {
  for (const text of ["Sheathe my sword", "Put away my sword.", "please SHEATHE my sword!"]) {
    const world = fresh(), before = JSON.stringify(world), sheathe = ready(world, text);
    const sheathed = resolve(world, sheathe, 0).world;
    assert.equal(sheathed.swordSheathed, true);
    assert.equal(sheathed.turn, world.turn + 1);
    assert.equal(sheathed.garyPermission, false);
    assert.equal(sheathed.garyTrust, world.garyTrust);
    assert.deepEqual(sheathed.agreements, world.agreements);
    assert.deepEqual(sheathed.things.map(t => [t.id, t.place, t.tags]), world.things.map(t => [t.id, t.place, t.tags]));
    for (const drawText of ["Draw my sword", "Unsheathe my sword."]) {
      const draw = ready(sheathed, drawText), drawn = resolve(sheathed, draw, 99).world;
      assert.equal(drawn.swordSheathed, undefined);
      assert.equal(drawn.turn, sheathed.turn + 1);
      assert.equal(drawn.things.some(t => t.id === "equipped-sword"), false);
    }
    assert.equal(JSON.stringify(world), before);
  }
});

test("a recognized unavailable or already satisfied sword command changes no state and offers no substitute", () => {
  for (const kind of ["bound", "disarmed", "dropped", "already", "old"]) {
    let world = kind === "old" ? restoreSave(newHeartSave())! : fresh();
    if (kind === "bound") world.things.find(t => t.id === "player")!.tags.push("bound");
    if (kind === "disarmed") world.combat = { health: {}, engaged: [], disarmed: ["player"], surrendered: [], openingTurn: null };
    if (kind === "dropped") world = resolve(world, proposal([effect({ kind: "sword", target: "player", name: "drop", materials: ["equipped-sword"] })]), 0).world;
    if (kind === "already") world.swordSheathed = true;
    const before = JSON.stringify(world), plan = fastAction(world, "Sheathe my sword")!;
    assert.equal(validProposal(plan), true, kind);
    assert.equal(plan.status, "clarify", kind);
    assert.deepEqual(plan.effects, [], kind);
    assert.deepEqual(plan.agreements, [], kind);
    assert.ok(plan.reason, kind);
    assert.equal(checkProposal(world, plan).ok, false, kind);
    assert.equal(JSON.stringify(world), before, kind);
  }
  const drawn = fresh(), plan = fastAction(drawn, "Draw my sword")!;
  assert.equal(plan.status, "clarify");
  assert.match(plan.reason, /already drawn/);
});

test("normal ongoing fires and retaliation still happen on a fast waiting turn", () => {
  const world = fresh();
  const cloth = world.things.find(t => t.id === "cloth")!;
  cloth.tags.push("burning"); cloth.litAt = world.turn - 1;
  world.combat = { health: {}, engaged: ["gary"], disarmed: [], surrendered: [], openingTurn: null };
  const before = JSON.stringify(world), out = resolve(world, ready(world, "Wait one turn"), 0);
  const afterCloth = out.world.things.find(t => t.id === "cloth")!;
  assert.equal(out.world.turn, world.turn + 1);
  assert.ok(afterCloth.tags.includes("broken"));
  assert.ok(!afterCloth.tags.includes("burning"));
  assert.ok(vitality(out.world, "player").health < vitality(world, "player").health);
  assert.equal(JSON.stringify(world), before);
});

test("a fast stance during combat grants no peace and still permits retaliation", () => {
  const world = fresh();
  world.combat = { health: {}, engaged: ["gary"], disarmed: [], surrendered: [], openingTurn: null };
  const out = resolve(world, ready(world, "Sheathe my sword"), 0);
  assert.equal(out.world.swordSheathed, true);
  assert.ok(out.world.combat!.engaged.includes("gary"));
  assert.ok(vitality(out.world, "player").health < vitality(world, "player").health);
  assert.equal(out.world.garyPermission, false);
});

test("standard fast proposals save and replay without transport metadata", () => {
  const save = newCampaignSave(), before = JSON.stringify(save), world = restoreSave(save)!;
  const plan = ready(world, "Sheathe my sword");
  const continued = { ...save, entries: [...save.entries, { proposal: plan, roll: 0 }] };
  const reloaded = restoreSave(JSON.parse(JSON.stringify(continued)))!;
  assert.equal(reloaded.swordSheathed, true);
  assert.equal(reloaded.turn, world.turn + 1);
  assert.equal("queuedActions" in plan, false);
  assert.equal("firstAction" in plan, false);
  assert.equal(JSON.stringify(save), before);
});

test("a queued exact step is self-contained, but an unresolved contextual exchange remains with the interpreter", () => {
  const world = fresh();
  assert.equal(fastAction(world, "Wait one turn", { selected: "gary", turns: [] })!.status, "ready");
  const conversation = { selected: "gary", turns: [{ attempt: "Ask Gary for his key.", question: "What do you offer in exchange?", selected: "gary" }] };
  const before = JSON.stringify(conversation);
  for (const text of ["Wait one turn", "Sheathe my sword", "Yes", "Do that"]) assert.equal(fastAction(world, text, conversation), null);
  assert.equal(JSON.stringify(conversation), before);
  assert.equal(fastAction(world, "Sheathe my sword", emptyConversation())!.status, "ready");
});

test("creative, compound, quoted, hypothetical, negated and social requests retain their full original interpretation", () => {
  const world = fresh();
  const requests = [
    "Take Gary’s key, free Milo and exit with Milo", "Sheathe my sword and ask Gary for the key", "Draw my sword, then strike Gary",
    "Wait one turn; then free Milo", "Wait one turn. Then leave", "Wait one turn if Gary agrees", "Wait one turn unless Gary attacks",
    "Wait one turn before drawing my sword", "Sheathe my sword but keep the key", "Do not sheathe my sword", "Never draw my sword",
    "Can I sheathe my sword?", "Sheathe my sword?", "What happens if I wait one turn?", "I already drew my sword",
    '"Sheathe my sword"', 'Say "wait one turn" to Gary', "Ask Gary to draw his sword", "Draw Gary’s sword", "Sheathe the sword",
    "Give my sword to Gary", "Take the key", "Pick up the rope", "Inspect Milo", "Free Milo", "Wait", "Wait for Gary", "Wait for 2 turns",
    "Wait one turn\nSheathe my sword", "Sheathe my sword\nthen talk to Gary", "Watch for one turn and count the guard’s steps",
    "Wait one turn, please", "Hey Tilly, sheathe my sword", "Take Gary’s key so I can free Milo",
  ];
  const before = JSON.stringify(world);
  for (const text of requests) assert.equal(fastAction(world, text), null, text);
  assert.equal(JSON.stringify(world), before);
});
