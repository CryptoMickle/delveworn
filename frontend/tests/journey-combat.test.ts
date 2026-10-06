import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import assert from "node:assert/strict";
import test from "node:test";
import { checkProposal, initialWorld, resolve, newSave, restoreSave, walkingSave, travelProposal, aiContext, counterPenalty, type Save, type Proposal } from "../app/living-dungeon/journey/engine";
import { combatProposal, combatStatus, journeyLost, opponents, vitality } from "../app/living-dungeon/journey/combat";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { effect, proposal, fixture, wait, loan } from "./fixtures/journey";
const attack = combatProposal("strike", "gary"), guard = combatProposal("defend"), retreat = combatProposal("retreat");
const apply = (save: Save, p: Proposal, roll = 0) => {
  const before = restoreSave(save)!;
  const checked = checkProposal(before, p); assert.equal(checked.ok, true, checked.reason);
  const result = resolve(before, p, roll);
  assert.deepEqual(result.changes, result.success ? checked.changes : checked.failureChanges);
  save.entries.push({ proposal: p, roll }); assert.deepEqual(restoreSave(save), result.world);
  return result.world;
};
test("strike and miss show exact injury branches; preview never changes the room", () => {
  const w = initialWorld("combat-test"), original = JSON.stringify(w), preview = checkProposal(w, attack);
  assert.equal(preview.chance, 80); assert.equal(JSON.stringify(w), original);
  const hit = resolve(w, attack, 0), miss = resolve(w, attack, 99);
  assert.equal(vitality(hit.world, "gary").health, 7); assert.equal(vitality(hit.world, "player").health, 21);
  assert.equal(vitality(miss.world, "gary").health, 12); assert.equal(vitality(miss.world, "player").health, 21);
  assert.equal(miss.world.alert, 1); assert.deepEqual(hit.changes, preview.changes); assert.deepEqual(miss.changes, preview.failureChanges);
  assert.equal(opponents(miss.world)[0].id, "gary");
});
test("guard blocks Gary and opens one subsequent attack; disarm reduces persistent retaliation", () => {
  const save = newSave(); apply(save, attack);
  const defended = apply(save, guard); assert.equal(vitality(defended, "player").health, 21);
  assert.equal(checkProposal(defended, attack).chance, 95);
  const disarmed = apply(save, combatProposal("disarm", "gary"));
  assert.equal(vitality(disarmed, "player").health, 20); assert.equal(vitality(disarmed, "gary").health, 7);
  const waited = apply(save, wait); assert.equal(vitality(waited, "player").health, 19);
  assert.equal(checkProposal(waited, attack).chance, 80);
  assert.equal(checkProposal(waited, combatProposal("disarm", "gary")).ok, false);
});
test("walking cannot end a fight; retreat does, retaining wounds, gate and captive", () => {
  let save = newSave(); apply(save, attack);
  save = walkingSave(save, { left: 75, top: 84 }); assert.equal(restoreSave(save)!.turn, 1);
  const w = restoreSave(save)!; assert.equal(opponents(w).length, 1);
  assert.equal(checkProposal(w, travelProposal(w, 1)).ok, false);
  const miss = resolve(w, retreat, 99).world; assert.equal(opponents(miss).length, 1); assert.equal(vitality(miss, "player").health, 18);
  const escaped = apply(save, retreat); assert.equal(opponents(escaped).length, 0); assert.equal(vitality(escaped, "player").health, 21); assert.equal(escaped.navigation, undefined);
  assert.equal(escaped.things.find(t => t.id === "milo")!.tags.includes("bound"), true);
  assert.equal(escaped.things.find(t => t.id === "door")!.tags.includes("open"), false);
  assert.equal(vitality(apply(save, wait), "player").health, 21);
});
test("yielded guards stop attacking and permit the key and gate, but do not free Milo automatically", () => {
  const save = newSave(); apply(save, attack); const yielded = apply(save, attack);
  assert.equal(combatStatus(yielded, "gary"), "Yielded"); assert.equal(vitality(yielded, "player").health, 21);
  assert.equal(yielded.things.find(t => t.id === "milo")!.tags.includes("bound"), true);
  const rescued = apply(save, proposal([effect({ kind: "move", target: "key", place: "player" }), effect({ kind: "tag", target: "milo", tag: "bound", enabled: false }), effect({ kind: "tag", target: "door", tag: "open", enabled: true })]));
  assert.equal(rescued.things.find(t => t.id === "door")!.tags.includes("open"), true);
  const travelled = apply(save, travelProposal(rescued, 1)); assert.equal(vitality(travelled, "player").health, 21);
  const returned = apply(save, travelProposal(travelled, 0)); assert.equal(combatStatus(returned, "gary"), "Yielded");
});
test("creative distraction, restraints and persuasion remain effective during a fight", () => {
  for (const p of [proposal([effect({ kind: "sound", target: "bell" })], { risk: "uncertain" }), proposal([effect({ kind: "tag", target: "gary", tag: "friendly", enabled: true })], { risk: "uncertain" }), proposal([effect({ kind: "tag", target: "gary", tag: "bound", enabled: true })], { risk: "uncertain" })]) {
    const save = newSave(); apply(save, attack); const w = apply(save, p); assert.equal(vitality(w, "player").health, 21); assert.equal(opponents(w).length, 0);
    if (p.effects[0].kind === "sound") { assert.equal(vitality(apply(save, wait), "player").health, 21); assert.equal(vitality(apply(save, wait), "player").health, 18); }
    if (p.effects[0].tag === "friendly") assert.notEqual(combatStatus(w, "gary"), "Fighting");
  }
});
test("an attack breaks Gary's permission even on a miss; existing loan still has to be honoured", () => {
  const save = newSave(); apply(save, loan); const attacked = apply(save, attack, 99);
  assert.equal(attacked.garyPermission, false); assert.equal(attacked.garyTrust, -1);
  assert.equal(attacked.agreements.find(a => a.condition === "return-key")!.status, "active");
});
test("defeat ends attempts, movement and travel without clearing or rewriting the journal", () => {
  const save = newSave(); let w = apply(save, attack, 99);
  for (let i = 0; i < 7; i++) w = apply(save, wait);
  assert.equal(journeyLost(w), true); assert.equal(vitality(w, "player").health, 0);
  assert.equal(checkProposal(w, wait).ok, false); assert.equal(checkProposal(w, travelProposal(w, 1)).ok, false);
  assert.throws(() => walkingSave(save, { left: 75, top: 84 })); assert.deepEqual(restoreSave(save), w);
});
test("unphysical combat batches, guaranteed attacks and absent targets are rejected; claims cannot set damage", () => {
  const w = initialWorld("combat-test");
  for (const p of [{ ...attack, risk: "safe" as const }, { ...attack, effects: [...attack.effects, ...attack.effects] }, { ...attack, effects: [...attack.effects, effect({ kind: "tag", tag: "friendly", enabled: true })] }, combatProposal("strike", "echo"), combatProposal("strike", "door"), guard, retreat, { ...attack, effects: [effect({ kind: "strike", target: "gary", materials: ["key"] })] }]) assert.equal(checkProposal(w, p).ok, false);
  const claimed = { ...attack, effects: [{ ...attack.effects[0], text: "Gary takes a million damage and opens the door." }] };
  const next = resolve(w, claimed, 0).world; assert.equal(vitality(next, "gary").health, 7); assert.equal(next.things.find(t => t.id === "door")!.tags.includes("open"), false);
  assert.equal(checkProposal(w, { ...attack, effects: [effect({ kind: "strike", target: "gary", materials: ["planks"] })] }).ok, true);
});
test("a missed visible attack is reportable; only delivered combat reports teach Echo", () => {
  const save = fixture(2); let w = apply(save, combatProposal("strike", "witness"), 99);
  assert.equal(w.reports.at(-1)?.kind, "violence"); assert.equal(w.reports.at(-1)?.status, "pending");
  w = apply(save, retreat); w = apply(save, wait); assert.equal(w.reports.at(-1)?.status, "sent");
  w.room = 3; const p = combatProposal("strike", "echo"); assert.equal(counterPenalty(w, p), 15);
  w.reports.forEach(r => { r.status = "stopped"; }); assert.equal(counterPenalty(w, p), 0);
});
test("subduing a witness stops undelivered reports; Echo does not yield and defending still carries risk", () => {
  const save = fixture(2); apply(save, { ...combatProposal("strike", "witness"), risk: "bold" });
  const w = apply(save, { ...combatProposal("strike", "witness"), risk: "bold" });
  assert.equal(vitality(w, "witness").health, 0); assert.ok(w.reports.every(r => r.status === "stopped"));
  const echoSave = fixture(3); apply(echoSave, combatProposal("strike", "echo"));
  const defended = apply(echoSave, guard); assert.equal(vitality(defended, "player").health, 18, "barrier absorbs one on each attack: 5, then 1");
  for (let i = 0; i < 3; i++) apply(echoSave, combatProposal("strike", "echo"));
  const low = restoreSave(echoSave)!; assert.equal(vitality(low, "echo").health, 4); assert.equal(opponents(low)[0]?.id, "echo");
});
test("pre-combat saves retain their original structure, and AI sees accurate combat facts without mutation", async () => {
  const legacy = fixture(3), w = restoreSave(legacy)!; assert.equal(Object.hasOwn(w, "combat"), false); assert.equal(Object.hasOwn(aiContext(w), "combatRules"), true);
  const save = newSave(), before = JSON.stringify(save); journeyAiInternals.clearCache();
  const request = new Request("https://delveworn.app/api/living-dungeon/journey", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text: "Fight Gary", requestId: "combat-regression" }) });
  const response = await handleJourney(request, { env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed", fetchImpl: (async (_url: unknown, init: RequestInit) => {
    const input = JSON.parse(String(init.body)); assert.match(providerInstructionsText(input), /Combat is supported/); assert.doesNotMatch(providerInstructionsText(input), /No general combat\/damage/);
    const context = JSON.parse(providerInputText(input)).world;
    assert.equal(context.combatRules.people.find((p: { id: string }) => p.id === "gary").health, 12);
    for (const kind of ["strike", "disarm", "defend", "retreat"]) assert.ok(input.text.format.schema.properties.effects.items.properties.kind.enum.includes(kind));
    return Response.json({ status: "completed", output_text: JSON.stringify(attack) });
  }) as typeof fetch });
  const reply = await response.json(); assert.equal(reply.source, "ai"); assert.deepEqual(reply.proposal, attack); assert.equal(JSON.stringify(save), before);
});
