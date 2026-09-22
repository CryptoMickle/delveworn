import assert from "node:assert/strict";
import test from "node:test";
import { SAVE_KEY, checkProposal, initialWorld, resolve, restoreSave, validProposal, type Save } from "../app/living-dungeon/freeplay/engine";
import { handleFreeplay, freeplayAiInternals } from "../app/living-dungeon/freeplay/ai.server";
import { bargain, conversation, effect, escape, fresh, proposal, screen } from "./fixtures/freeplay";

test("construction consumes actual materials and its lasting traits can be reused", () => {
  const world = initialWorld("test-run"); const before = JSON.stringify(world);
  const built = resolve(world, screen, 0).world;
  assert.equal(JSON.stringify(world), before);
  assert.ok(!built.things.some(t => ["planks", "cloth"].includes(t.id)));
  const item = built.things.find(t => t.name === "Cloaked screen")!;
  assert.deepEqual(item.tags, ["wooden", "cloth", "portable", "barrier"]);
  const carried = resolve(built, proposal([effect({ kind: "move", target: item.id, place: "player" })]), 0).world;
  assert.equal(carried.things.find(t => t.id === item.id)!.place, "player");
  assert.ok(!checkProposal(built, screen).ok);
  assert.match(carried.memories.join(), /Build a screen/);
});
test("atomic failed barter costs a turn and suspicion, not cheese or a phantom key", () => {
  const world = initialWorld("test-run");
  const failed = resolve(world, bargain, 99);
  assert.equal(failed.success, false); assert.equal(failed.world.turn, 1); assert.equal(failed.world.alert, 1);
  assert.deepEqual(failed.world.things, world.things);
  assert.ok(!failed.changes.some(s => s.includes("Lunch for")));
  assert.equal(checkProposal(failed.world, bargain).chance, 75);
});
test("conversation, barter, escape persist and replay without touching legacy save keys", () => {
  const save: Save = { ...fresh(), entries: [conversation, bargain, escape].map(proposal => ({ proposal, roll: 0 })) };
  const w = restoreSave(JSON.parse(JSON.stringify(save)))!;
  assert.equal(w.won, true); assert.equal(w.turn, 3);
  assert.ok(!w.things.some(t => t.id === "cheese"));
  assert.equal(w.things.find(t => t.id === "key")!.place, "player");
  assert.equal(SAVE_KEY, "delveworn:freeplay:v1");
  assert.ok(!checkProposal(w, conversation).ok);
});
test("distraction lasts for the next attempt and expiry is part of real history", () => {
  const distract = proposal([effect({ kind: "tag", target: "gary", tag: "distracted", enabled: true })], { risk: "uncertain" });
  const w = resolve(initialWorld("test-run"), distract, 0).world;
  const take = proposal([effect({ kind: "move", target: "key", place: "player" })]);
  assert.equal(checkProposal(w, take).ok, true);
  const after = resolve(w, take, 0);
  assert.ok(!after.world.things.find(t => t.id === "gary")!.tags.includes("distracted"));
  assert.match(after.changes.join(), /attention back/);
});
test("no free resources, duplicate crafting, guaranteed consent, ownership bypass or stale unlock", () => {
  const w = initialWorld("test-run");
  const cases = [
    proposal([effect({ kind: "craft", materials: [], name: "Free gold", traits: ["metal"] })]),
    proposal([effect({ kind: "craft", materials: ["cloth", "cloth"], name: "Two cloaks", text: "duplicated" })]),
    proposal([effect({ kind: "craft", materials: ["cloth"], name: "Metal key", traits: ["metal"], text: "transmuted" })]),
    proposal([effect({ kind: "tag", target: "gary", tag: "friendly", enabled: true })]),
    proposal([effect({ kind: "move", target: "key", place: "player" })]),
    proposal([effect({ kind: "tag", target: "milo", tag: "bound", enabled: false })]),
    proposal([effect({ kind: "tag", target: "cheese", tag: "burning", enabled: true })]),
    proposal([effect({ kind: "move", target: "gary", place: "player" })]),
  ];
  for (const p of cases) assert.equal(checkProposal(w, p).ok, false, JSON.stringify(p.effects));
  assert.equal(validProposal({ ...conversation, win: true }), false);
  assert.equal(restoreSave({ ...fresh(), entries: [{ proposal: bargain, roll: -1 }] }), null);
  assert.equal(restoreSave({ ...fresh(), entries: [{ proposal: escape, roll: 0 }] }), null);
});
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", LIVING_DUNGEON_AI_MODEL: "test-model" };
const http = (body: unknown, origin = "https://delveworn.app") => new Request("https://delveworn.app/api/living-dungeon/freeplay", { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify(body) });
const body = (suffix: string) => ({ save: fresh(suffix), text: "Ask Gary why he is hungry", requestId: "request-test-123" });
const provider = (p: unknown) => Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(p) }] }] });
test("real request contract binds replies, includes factual memories and reuses successful interpretation", async () => {
  freeplayAiInternals.clearCache(); let calls = 0;
  const b = body("api"); b.save.entries = [{ proposal: conversation, roll: 0 }];
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: (async (_url, init) => {
    calls++; const payload = JSON.parse(String(init?.body));
    assert.equal(payload.store, false); assert.equal(payload.text.format.strict, true);
    assert.match(payload.input[0].content[0].text, /I've missed lunch/);
    return provider(bargain);
  }) as typeof fetch };
  const response = await handleFreeplay(http(b), options); const reply = await response.json();
  assert.equal(reply.source, "ai"); assert.equal(reply.revision, 1); assert.equal(reply.requestId, b.requestId);
  assert.equal(reply.proposal.risk, "uncertain");
  await handleFreeplay(http(b), options); assert.equal(calls, 1);
});
test("cross-origin, corrupt saves and free-success payloads never authorize a provider call", async () => {
  let calls = 0; const options = { env, authorize: async () => { calls++; return "allowed" as const; } };
  assert.equal((await handleFreeplay(http(body("bad"), "https://evil.example"), options)).status, 403);
  assert.equal((await handleFreeplay(http({ ...body("bad"), save: { won: true } }), options)).status, 400);
  assert.equal((await handleFreeplay(http({ ...body("bad"), text: "x".repeat(1001) }), options)).status, 400);
  assert.equal(calls, 0);
});
test("provider inventions, timeout and rate limits return no usable proposal or world mutation", async () => {
  const bad = await handleFreeplay(http(body("invented")), { env, authorize: async () => "allowed", fetchImpl: (async () => provider(escape)) as typeof fetch });
  assert.equal((await bad.json()).proposal, null);
  const slow = await handleFreeplay(http(body("slow")), { env, timeoutMs: 5, authorize: async () => "allowed", fetchImpl: (() => new Promise(() => {})) as typeof fetch });
  assert.equal((await slow.json()).source, "unavailable");
  let calls = 0;
  const limited = await handleFreeplay(http(body("limited")), { env, authorize: async () => "limited", fetchImpl: (async () => { calls++; return provider(conversation); }) as typeof fetch });
  assert.equal((await limited.json()).proposal, null); assert.equal(calls, 0);
});

test("a crafted carried screen improves a later theft, not just its description", () => {
  const w = initialWorld("test-run");
  const theft = proposal([effect({ kind: "move", target: "key", place: "player" })], { risk: "bold" });
  assert.equal(checkProposal(w, theft).chance, 55);
  const made = resolve(w, screen, 0).world;
  const carried = resolve(made, proposal([effect({ kind: "move", target: "made-1-0", place: "player" })]), 0).world;
  assert.equal(checkProposal(carried, theft).chance, 70);
  assert.equal(resolve(w, theft, 60).success, false);
  assert.equal(resolve(carried, theft, 60).success, true);
});

test("a real food-for-key exchange differs from stealing or creating a lifelong friendship", () => {
  const exchange = proposal([
    effect({ kind: "move", target: "cheese", place: "gary" }),
    effect({ kind: "move", target: "key", place: "player" }),
  ], { risk: "uncertain" });
  const before = initialWorld("test-run");
  const after = resolve(before, exchange, 0).world;
  assert.equal(after.things.find(t => t.id === "key")!.place, "player");
  assert.equal(after.things.find(t => t.id === "cheese")!.place, "gary");
  assert.ok(!after.things.find(t => t.id === "gary")!.tags.includes("friendly"));
  assert.equal(checkProposal(before, { ...exchange, risk: "safe" }).ok, false);
  assert.equal(checkProposal(before, { ...exchange, effects: exchange.effects.toReversed() }).ok, false);
});
test("restraints reserve their material and an unwilling NPC cannot be moved for free", () => {
  const w = initialWorld("test-run");
  assert.equal(checkProposal(w, proposal([effect({ kind: "move", target: "gary", place: "entry" })])).ok, false);
  const bound = resolve(w, proposal([effect({ kind: "tag", target: "gary", tag: "bound", enabled: true })], { risk: "bold" }), 0);
  assert.ok(!bound.world.things.some(t => t.id === "rope"));
  assert.match(bound.changes.join(), /used as restraints/);
});

test("redundant movement in a real rescue is harmless, but an all-no-op attempt costs nothing", () => {
  const first = resolve(initialWorld("test-run"), bargain, 0).world;
  const exit = { ...escape, effects: [...escape.effects, effect({ kind: "move", target: "player", place: "entry" })] };
  assert.equal(resolve(first, exit, 0).world.won, true);
  assert.equal(checkProposal(initialWorld("test-run"), proposal([effect({ kind: "move", target: "player", place: "entry" })])).ok, false);
});
