import assert from "node:assert/strict";
import test from "node:test";
import { checkProposal, initialWorld, resolve, restoreSave, upgradeLegacy, validProposal, type World } from "../app/living-dungeon/freeplay/v2/engine";
import { handleFreeplay, freeplayAiInternals } from "../app/living-dungeon/freeplay/v2/ai.server";
import { restoreSave as restoreLegacy } from "../app/living-dungeon/freeplay/engine";
import { fresh as oldFresh, conversation, bargain } from "./fixtures/freeplay";
import { effect, fire, fresh, honour, loan, proposal } from "./fixtures/freeplay-agreements";
const start = () => initialWorld(fresh().runId);
const agree = (conditions: typeof loan.agreements) => resolve(start(), { ...loan, agreements: conditions }, 0).world;
const checkAndAct = (world: World, p: typeof loan) => {
  const before = JSON.stringify(world); const checked = checkProposal(world, p); assert.equal(checked.ok, true, checked.reason);
  const after = resolve(world, p, 0); assert.equal(JSON.stringify(world), before);
  for (const c of checked.changes) assert.ok(after.changes.includes(c), `preview missing: ${c}`);
  return after.world;
};
test("review does not bind a promise; refusal leaves no agreement or key transfer", () => {
  const w = start(); const before = JSON.stringify(w); assert.equal(checkProposal(w, loan).chance, 80);
  assert.equal(JSON.stringify(w), before);
  const failed = resolve(w, loan, 99); assert.equal(failed.world.agreements.length, 0); assert.equal(failed.world.garyPermission, false);
  assert.equal(failed.world.things.find(t => t.id === "key")!.place, "gary"); assert.equal(failed.world.alert, 1);
  assert.equal(checkProposal(w, { ...loan, risk: "safe" }).ok, false);
});
test("loan permission enables a safe complete rescue and actually returning the key fulfils the promise", () => {
  const w = checkAndAct(start(), loan); assert.equal(w.agreements[0].status, "active"); assert.equal(w.garyPermission, true);
  assert.ok(!w.things.find(t => t.id === "gary")!.tags.includes("friendly"));
  assert.equal(checkProposal(w, honour).chance, 100);
  const out = checkAndAct(w, honour); assert.equal(out.won, true); assert.equal(out.agreements[0].status, "kept");
  assert.equal(out.things.find(t => t.id === "key")!.place, "gary"); assert.equal(out.garyTrust, 1); assert.equal(out.alert, 0);
});
test("deliberately leaving with the key is possible, recorded as betrayal and shown before acting", () => {
  const w = agree(["return-key"]); const betray = { ...honour, risk: "bold" as const, effects: honour.effects.filter(e => e.target !== "key") };
  const next = checkAndAct(w, betray); assert.equal(next.won, true); assert.equal(next.agreements[0].status, "broken");
  assert.equal(next.garyPermission, false); assert.equal(next.alert, 1); assert.match(next.memories.join(), /Promise broken/);
});
test("new fire breaks a promise even when put out in the same attempt, removing later permission", () => {
  const w = agree(["no-fire"]); const next = checkAndAct(w, { ...fire, effects: [...fire.effects, effect({ kind: "tag", target: "planks", tag: "burning", enabled: false })] });
  assert.equal(next.agreements[0].status, "broken"); assert.equal(next.garyPermission, false);
  assert.equal(checkProposal(next, proposal([effect({ kind: "tag", target: "door", tag: "open", enabled: true })])).ok, false);
  assert.equal(checkProposal(next, proposal([effect({ kind: "tag", target: "door", tag: "open", enabled: true })], { risk: "bold" })).ok, true);
  assert.equal(next.things.find(t => t.id === "planks")!.tags.includes("burning"), false);
});
test("already burning torch is not a new fire, and failed attempts do not break terms", () => {
  const w = agree(["no-fire"]);
  const next = checkAndAct(w, proposal([effect({ text: "The torch was already lit." }), effect({ kind: "tag", target: "torch", tag: "burning", enabled: true })]));
  assert.equal(next.agreements[0].status, "active");
  const failed = resolve(w, { ...fire, risk: "bold" }, 99).world; assert.equal(failed.agreements[0].status, "active"); assert.equal(failed.garyPermission, true);
});
test("binding then releasing Gary still breaks spare-gary and consumes real restraints", () => {
  const w = agree(["spare-gary"]);
  const next = checkAndAct(w, proposal([effect({ kind: "tag", target: "gary", tag: "bound", enabled: true }), effect({ kind: "tag", target: "gary", tag: "bound", enabled: false })], { risk: "bold" }));
  assert.equal(next.agreements[0].status, "broken"); assert.ok(!next.things.some(t => t.id === "rope")); assert.equal(next.garyPermission, false);
});
test("loan cannot be erased by consuming, crafting, breaking or reborrowing its key", () => {
  for (const e of [effect({ kind: "consume", target: "key" }), effect({ kind: "tag", target: "key", tag: "broken", enabled: true }), effect({ kind: "craft", materials: ["key"], name: "Bent pick", traits: ["metal", "tool"], text: "The old key bent into a pick." })]) {
    const next = checkAndAct(agree(["return-key"]), proposal([e])); assert.equal(next.agreements[0].status, "broken");
  }
  let w = agree(["return-key"]);
  w = checkAndAct(w, proposal([effect({ kind: "move", target: "key", place: "gary" })])); assert.equal(w.agreements[0].status, "kept");
  w = checkAndAct(w, proposal([effect({ kind: "move", target: "key", place: "player" })])); assert.equal(w.agreements[0].status, "active");
  w = checkAndAct(w, { ...honour, effects: honour.effects.filter(e => e.target !== "key") }); assert.equal(w.agreements[0].status, "broken");
});
test("cooperation does not give ownership of other belongings, and duplicate/imaginary terms are rejected", () => {
  const w = agree(["return-key"]); w.things.find(t => t.id === "cheese")!.place = "gary";
  assert.equal(checkProposal(w, proposal([effect({ kind: "move", target: "cheese", place: "player" })])).ok, false);
  assert.equal(checkProposal(w, loan).ok, false);
  assert.equal(validProposal({ ...loan, agreements: ["return-key", "return-key"] }), false);
  assert.equal(validProposal({ ...loan, agreements: ["become-god"] }), false);
});
test("new versions replay a frozen v1 prefix, preserve its data and validate the complete combined journal", () => {
  const old = { ...oldFresh(), entries: [{ proposal: bargain, roll: 0 }] }; const raw = JSON.stringify(old);
  const save = upgradeLegacy(old)!; assert.deepEqual(save.base, old); assert.equal(JSON.stringify(old), raw);
  const oldWorld = restoreLegacy(old)!; const upgraded = restoreSave(save)!;
  assert.deepEqual(upgraded.things, oldWorld.things); assert.deepEqual(upgraded.memories, oldWorld.memories);
  const p = proposal([effect({ text: "Please bring that key back." })], { agreements: ["return-key"], risk: "uncertain" });
  save.entries.push({ proposal: p, roll: 0 }, { proposal: honour, roll: 0 });
  assert.equal(restoreSave(save)!.won, true); assert.equal(restoreSave(save)!.agreements[0].status, "kept");
  assert.equal(restoreSave({ ...save, runId: "different-run" }), null);
  assert.equal(restoreSave({ ...save, entries: [{ proposal: loan, roll: 100 }] }), null);
  assert.equal(upgradeLegacy({ ...old, version: 8 }), null);
});
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" };
const http = (save: unknown, text = "Lend me your key; I promise to return it.") => new Request("https://delveworn.app/api/living-dungeon/freeplay", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text, requestId: "agreements-request" }) });
const provider = (p: unknown) => Response.json({ status: "completed", output_text: JSON.stringify(p) });
test("current API accepts v1 clients and v2 agreements, sending actual commitments on follow-ups", async () => {
  freeplayAiInternals.clearCache(); let calls = 0;
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++; const input = JSON.parse(String(init?.body)); const data = JSON.parse(input.input[0].content[0].text);
    if (calls === 1) { assert.equal(data.world.agreements, undefined); return provider(conversation); }
    assert.equal(data.world.agreements[0].status, "active"); assert.equal(data.world.garyPermission, true);
    assert.match(input.instructions, /COUNTEROFFER/); return provider(honour);
  }) as typeof fetch };
  const legacy = await (await handleFreeplay(http(oldFresh("api-legacy")), options)).json(); assert.equal(legacy.source, "ai");
  const current = await (await handleFreeplay(http({ ...fresh("api"), entries: [{ proposal: loan, roll: 0 }] }), options)).json();
  assert.equal(current.source, "ai"); assert.equal(current.revision, 1); assert.equal(current.proposal.effects.length, 4); assert.equal(calls, 2);
});
test("old failed requests and fabricated permission cannot become a current valid save", async () => {
  let authorized = false;
  const response = await handleFreeplay(http({ ...fresh(), garyPermission: true }), { env, authorize: async () => { authorized = true; return "allowed"; } });
  assert.equal(response.status, 400); assert.equal(authorized, false);
});

test("a counteroffer is conversation only: it cannot create terms, transfer the key or manufacture consent", () => {
  const counter = proposal([effect({ text: "Only if you also promise no fires. Do you agree?" })], { garyDecision: "counteroffer" });
  const w = checkAndAct(start(), counter);
  assert.equal(w.agreements.length, 0); assert.equal(w.garyPermission, false); assert.equal(w.things.find(t => t.id === "key")!.place, "gary");
  for (const changed of [
    { ...loan, garyDecision: "counteroffer" },
    { ...counter, effects: [...counter.effects, effect({ kind: "move", target: "key", place: "player" })] },
    { ...loan, garyDecision: "none" },
    { ...counter, garyDecision: "accepts-deal" },
  ]) assert.equal(validProposal(changed), false);
});
