import assert from "node:assert/strict";
import test from "node:test";
import { checkProposal, initialWorld, itemCondition, preparation, resolve, restoreSave, roomConditions, upgradeLegacy, type Proposal, type World } from "../app/living-dungeon/freeplay/v3/engine";
import { handleFreeplay, freeplayAiInternals } from "../app/living-dungeon/freeplay/v3/ai.server";
import { fresh as v2Fresh, loan } from "./fixtures/freeplay-agreements";
import { fresh as v1Fresh, conversation } from "./fixtures/freeplay";
import { restoreSave as restoreV2 } from "../app/living-dungeon/freeplay/v2/engine";
import { brace, darken, effect, fire, fresh, muffle, proposal, ring, steal, wait } from "./fixtures/freeplay-materials";
const start = () => initialWorld(fresh().runId);
const act = (w: World, p: Proposal, roll = 0) => {
  const raw = JSON.stringify(w); const checked = checkProposal(w, p); assert.equal(checked.ok, true, checked.reason);
  const result = resolve(w, p, roll); assert.deepEqual(result.changes, result.success ? checked.changes : checked.failureChanges);
  assert.equal(JSON.stringify(w), raw, "preview and resolution do not mutate input"); return result.world;
};
test("soak + smother spends one water measure, reserves the cloth and changes the next theft chance", () => {
  const w = act(start(), darken); assert.equal(roomConditions(w).dark, true); assert.equal(roomConditions(w).water, 1);
  assert.deepEqual(w.attachments, [{ material: "cloth", target: "torch", mode: "smother" }]);
  assert.equal(checkProposal(start(), steal).chance, 55); assert.equal(checkProposal(w, steal).chance, 70);
  assert.equal(checkProposal(w, { ...steal, risk: "uncertain" }).ok, false);
  assert.equal(w.things.find(t => t.id === "gary")!.tags.includes("distracted"), false);
  assert.equal(checkProposal(w, proposal([effect({ kind: "craft", materials: ["cloth"], name: "Bandage", traits: ["cloth"], text: "Folded cloth." })])).ok, false);
  assert.equal(checkProposal(w, proposal([effect({ kind: "move", target: "cloth", place: "player" })])).ok, false);
  assert.match(itemCondition(w, w.things.find(t => t.id === "cloth")!), /Attached to Wall torch/);
});
test("water is finite, a damp cloth is not an infinite source, and failure does not spend a measure", () => {
  let w = act(start(), proposal([effect({ kind: "pour", target: "cloth", materials: ["water-jug"] })]));
  w = act(w, proposal([effect({ kind: "pour", target: "torch", materials: ["water-jug"] })])); assert.equal(roomConditions(w).water, 0);
  for (const source of ["water-jug", "cloth"]) assert.equal(checkProposal(w, proposal([effect({ kind: "pour", target: "planks", materials: [source] })])).ok, false);
  const fail = act(start(), { ...darken, risk: "bold" }, 99); assert.equal(roomConditions(fail).water, 2); assert.equal(fail.attachments.length, 0); assert.equal(roomConditions(fail).dark, false);
});
test("muffling reserves cloth, moving a wrapped bell carries the wrapping and detaching restores its sound", () => {
  let w = act(start(), muffle); assert.equal(w.things.find(t => t.id === "cloth")!.place, "entry"); assert.equal(checkProposal(w, ring).ok, false);
  w = act(w, proposal([effect({ kind: "detach", target: "cloth" })])); w = act(w, ring);
  assert.equal(w.things.find(t => t.id === "gary")!.place, "entry"); assert.equal(w.lastSound!.place, "entry");
  assert.equal(checkProposal(w, { ...steal, risk: "safe" }).ok, true);
  w = act(w, { ...steal, risk: "safe" }); assert.equal(w.things.find(t => t.id === "key")!.place, "player");
  assert.equal(w.things.find(t => t.id === "gary")!.place, "gate"); assert.equal(w.lastSound, null);
});
test("bracing prevents a real automatic closure; detaching restores the material and lets Gary close it", () => {
  const open = proposal([effect({ kind: "tag", target: "door", tag: "open", enabled: true })], { risk: "bold" });
  const unbraced = act(act(start(), open), wait); assert.equal(unbraced.things.find(t => t.id === "door")!.tags.includes("open"), false);
  let w = act(start(), brace); w = act(w, wait); assert.equal(w.things.find(t => t.id === "door")!.tags.includes("open"), true);
  assert.equal(checkProposal(w, proposal([effect({ kind: "consume", target: "planks" })])).ok, false);
  w = act(w, proposal([effect({ kind: "detach", target: "planks" })])); assert.equal(roomConditions(w).braced, false);
  assert.equal(w.things.find(t => t.id === "door")!.tags.includes("open"), false); assert.equal(w.things.find(t => t.id === "planks")!.tags.includes("broken"), false);
});
test("loose fire yields smoke, burns out after two further attempts and cannot be reused as intact material", () => {
  let w = act(start(), fire); assert.equal(roomConditions(w).smoke, true); assert.equal(checkProposal(w, steal).chance, 75);
  w = act(w, wait); assert.equal(roomConditions(w).smoke, true);
  w = act(w, { ...steal, risk: "bold" }, 99); assert.equal(roomConditions(w).smoke, false);
  assert.equal(w.things.find(t => t.id === "planks")!.tags.includes("broken"), true);
  assert.match(w.memories.at(-1)!, /burns out/);
  assert.equal(checkProposal(w, fire).ok, false);
  assert.equal(checkProposal(w, proposal([effect({ kind: "craft", materials: ["planks"], name: "Good plank", traits: ["wooden"], text: "Repaired magically." })])).ok, false);
});
test("quenching a loose fire saves its material and smoke bonus is not stacked with other preparations", () => {
  let w = act(start(), fire); w = act(w, proposal([effect({ kind: "pour", target: "planks", materials: ["water-jug"] })]));
  w = act(w, wait); assert.equal(w.things.find(t => t.id === "planks")!.tags.includes("broken"), false); assert.equal(roomConditions(w).smoke, false);
  const smoky = act(start(), fire); smoky.things.push({ id: "extra-screen", name: "Test screen", kind: "object", place: "player", tags: ["barrier"], description: "A fixture." });
  assert.equal(preparation(smoky, steal).bonus, 20);
});
test("new material effects obey promises, preserve ownership and cannot forge resources or arbitrary tags", () => {
  const w = act(start(), { ...loan, agreements: ["no-fire"] }); const burnt = act(w, fire);
  assert.equal(burnt.agreements[0].status, "broken"); assert.equal(burnt.garyPermission, false);
  for (const p of [
    proposal([effect({ kind: "tag", target: "torch", tag: "burning", enabled: false })]),
    proposal([effect({ kind: "tag", target: "cloth", tag: "wet", enabled: true })]),
    proposal([effect({ kind: "tag", target: "bell", tag: "quiet", enabled: true })]),
    proposal([effect({ kind: "smother", target: "torch", materials: ["cloth"] })]),
    proposal([effect({ kind: "muffle", target: "key", materials: ["cloth"] })]),
    proposal([effect({ kind: "brace", target: "door", materials: ["planks"] })]),
    proposal([effect({ kind: "sound", target: "bell" })]),
  ]) assert.equal(checkProposal(start(), p).ok, false);
});
test("attached or damaged cloth cannot be reused as restraints or a disguise", () => {
  const bind = proposal([effect({ kind: "tag", target: "gary", tag: "bound", enabled: true })], { risk: "bold" });
  const costume = proposal([effect({ kind: "tag", target: "player", tag: "disguised", enabled: true })]);
  let w = act(start(), muffle);
  w = act(w, proposal([effect({ kind: "consume", target: "rope" }), effect({ kind: "move", target: "bell", place: "player" })]));
  assert.equal(checkProposal(w, bind).ok, false);
  assert.equal(checkProposal(w, costume).ok, false);
  assert.equal(w.attachments.length, 1);
  const unwrapped = act(w, proposal([effect({ kind: "detach", target: "cloth" })]));
  assert.equal(checkProposal(unwrapped, bind).ok, true);
  assert.equal(checkProposal(unwrapped, costume).ok, true);
  const damaged = act(unwrapped, proposal([effect({ kind: "tag", target: "cloth", tag: "broken", enabled: true })]));
  assert.equal(checkProposal(damaged, bind).ok, false);
  assert.equal(checkProposal(damaged, costume).ok, false);
});
test("v3 preserves a v2 loan and its historical world, without conjuring a water jug into an old room", () => {
  const old = { ...v2Fresh(), entries: [{ proposal: loan, roll: 0 }] }; const raw = JSON.stringify(old);
  const next = upgradeLegacy(old)!; const w = restoreSave(next)!;
  assert.deepEqual(w.things, restoreV2(old)!.things); assert.equal(w.garyPermission, true); assert.deepEqual(next.base, old);
  assert.equal(JSON.stringify(old), raw); assert.equal(roomConditions(w).water, 0);
  assert.equal(upgradeLegacy(v1Fresh())!.base!.version, 2); assert.equal(restoreSave({ ...next, runId: "wrong-identity" }), null);
  const saved = { ...fresh(), entries: [darken, steal].map(proposal => ({ proposal, roll: 0 })) };
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))), act(act(start(), darken), steal));
});
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" };
const http = (save: unknown) => new Request("https://delveworn.app/api/living-dungeon/freeplay", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text: "Use what is in the room", requestId: "materials-request" }) });
test("current API dispatches three released journal shapes and gives AI actual water, attachments and darkness", async () => {
  freeplayAiInternals.clearCache(); let i = 0;
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    const body = JSON.parse(String(init?.body)); const world = JSON.parse(body.input[0].content[0].text).world;
    const proposals = [conversation, loan, steal];
    if (i === 2) { assert.equal(roomConditions(world).dark, true); assert.equal(world.attachments[0].material, "cloth"); assert.match(body.instructions, /not an infinite|NOT a water source/); }
    return Response.json({ status: "completed", output_text: JSON.stringify(proposals[i++]) });
  }) as typeof fetch };
  for (const save of [v1Fresh("dispatch"), v2Fresh("dispatch"), { ...fresh("dispatch"), entries: [{ proposal: darken, roll: 0 }] }]) {
    const reply = await (await handleFreeplay(http(save), options)).json(); assert.equal(reply.source, "ai"); assert.ok(reply.proposal);
  }
  assert.equal(i, 3);
});
