import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { checkProposal, resolve, restoreSave, type Proposal, type Save, type World } from "../app/living-dungeon/journey/engine";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { requestedOperatorIssue } from "../app/living-dungeon/journey/npc-operation";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { effect, proposal } from "./fixtures/journey";
import captured from "./fixtures/opening-gate-sequence-live.json";

const world = () => restoreSave(captured.save as Save)!;
const gateOpen = (w: World) => w.things.find(t => t.id === "door")!.tags.includes("open");
const operation = effect({ kind: "operate", name: "gary", target: "door", tag: "open", enabled: true });
const original = captured.reply.proposal as Proposal;
const complete = proposal([...original.effects, operation], {
  understanding: "Borrow the key, free Milo, return the key, and ask Gary to open the gate.",
  reason: "Gary opens the gate after the promised key is returned.",
});

test("the captured rescue can end with Gary operating the gate, preserving each physical step and actor", () => {
  const before = world(), raw = JSON.stringify(before);
  const checked = checkProposal(before, complete);
  assert.ok(checked.ok, checked.reason);
  assert.equal(JSON.stringify(before), raw);
  const result = resolve(before, complete, 0);
  assert.ok(result.success);
  assert.ok(gateOpen(result.world));
  assert.equal(result.world.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(result.world.things.find(t => t.id === "milo")!.tags.includes("bound"), false);
  assert.equal(result.world.agreements.find(a => a.condition === "return-key")!.status, "kept");
  assert.equal(result.world.room, 0, "Asking to open a gate does not authorize travel.");
  assert.deepEqual(result.segments!.map(s => s.proposal.effects[0].kind), ["move", "unshackle", "move", "say", "operate"]);
  const last = result.segments!.at(-1)!;
  assert.deepEqual(roomLayout(last.result.world).pointFor("player"), roomLayout(last.before).pointFor("player"));
  const staged = stageRoomTurn(before, complete, result);
  assert.equal(staged.beats.find(b => b.kind === "open")?.text, "Gary opened the gate");
  const saved = { ...captured.save, entries: [...captured.save.entries, { proposal: complete, roll: 0 }] } as Save;
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))), result.world);
});

test("accepted gate cooperation stays safe despite risk carried from earlier negotiation", () => {
  const p = { ...complete, risk: "uncertain" as const };
  const result = resolve(world(), p, 99);
  assert.ok(result.success);
  assert.ok(gateOpen(result.world));
  assert.equal(result.segments!.at(-1)!.proposal.risk, "safe");
  assert.equal(result.world.agreements.find(a => a.condition === "return-key")!.status, "kept");
});

test("an actually unwilling gate operator can refuse after earlier preparation without inventing completion dialogue", () => {
  const before = resolve(world(), proposal(complete.effects.slice(0, 3)), 0).world;
  before.garyPermission = false;
  before.things.find(t => t.id === "gary")!.tags = before.things.find(t => t.id === "gary")!.tags.filter(t => t !== "friendly");
  const p = { ...complete, risk: "uncertain" as const, effects: [effect({kind:"move",target:"bell",place:"player"}), operation,
    effect({ kind: "say", target: "gary", text: "I've opened the gate." })] };
  const result = resolve(before, p, 99);
  assert.equal(result.success, false);
  assert.equal(gateOpen(result.world), false);
  assert.equal(result.world.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(result.world.things.find(t => t.id === "milo")!.tags.includes("bound"), false);
  assert.equal(result.world.agreements.find(a => a.condition === "return-key")!.status, "kept");
  assert.equal(result.world.things.find(t => t.id === "bell")!.place, "player", "Earlier successful preparation is kept.");
  const last = result.segments!.at(-1)!;
  assert.equal(last.proposal.risk, "uncertain");
  assert.deepEqual(roomLayout(last.result.world).pointFor("gary"), roomLayout(last.before).pointFor("gary"));
  assert.equal(stageRoomTurn(before, p, result).beats.some(b => b.kind === "speech" && b.target === "gary"), false);
});

test("a failed earlier maneuver stops before the requested NPC operation", () => {
  const p = proposal([effect({ kind: "sound", target: "bell" }), operation], { risk: "uncertain" });
  const result = resolve(world(), p, 99);
  assert.equal(result.success, false);
  assert.equal(gateOpen(result.world), false);
  assert.equal(result.segments!.length, 1);
  assert.equal(result.segments![0].proposal.effects[0].kind, "sound");
});

test("an explicitly requested final departure follows Gary's completed gate operation", () => {
  const p = { ...complete, effects: [...complete.effects, effect({kind:"travel",target:"1"})] };
  const result = resolve(world(), p, 0);
  assert.ok(result.success);
  assert.equal(result.world.room, 1);
  assert.equal(result.world.things.find(t => t.id === "key")!.place, "gary");
  assert.equal(result.world.things.find(t => t.id === "milo")!.room, "party");
  assert.equal(result.segments!.at(-1)!.proposal.effects[0].kind, "travel");
});

test("compound operation preserves prerequisites, consent, operator reach and route safety", () => {
  const wrongOrder = { ...complete, effects: [complete.effects[1], complete.effects[0], ...complete.effects.slice(2)] };
  assert.equal(checkProposal(world(), wrongOrder).ok, false, "Rescue cannot precede obtaining its key.");
  const unpermitted = world(); unpermitted.garyPermission = false;
  assert.equal(checkProposal(unpermitted, complete).ok, false);
  const p = proposal([effect({ kind: "move", target: "bell", place: "player" }), operation]);
  for (const alter of [
    (w: World) => w.things.find(t => t.id === "gary")!.tags.push("bound"),
    (w: World) => { w.things.find(t => t.id === "gary")!.room = 1; },
    (w: World) => w.things.find(t => t.id === "door")!.tags.push("broken"),
    (w: World) => {
      w.actors = { ...w.actors, gary: { left: 50, top: 50 } };
      for (const [i, position] of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())
        w.things.push({id:`block-${i}`,kind:"object",name:"Screen",description:"Tall screen.",room:0,place:"table",position,tags:["portable","barrier","wooden"]});
    },
  ]) {
    const blocked = world(); alter(blocked); const raw = JSON.stringify(blocked);
    assert.equal(checkProposal(blocked, p).ok, false);
    assert.equal(JSON.stringify(blocked), raw);
  }
  const twoOperators = proposal([effect({ kind: "move", target: "bell", place: "player" }), operation, operation]);
  assert.equal(checkProposal(world(), twoOperators).ok, false);
});

test("the captured saved omission stays omitted on replay, and older journeys reject new compound operation", () => {
  const before = world(), originalResult = resolve(before, original, 0);
  // Hashes generated by the pre-change HEAD engine and npc-operation modules.
  const hash = (value: World) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  assert.equal(hash(before), "dc7338fc809efff00ca3e07aaf4ce655b3422af7a25756ce6449e184bdbaabfb");
  assert.equal(hash(resolve(before, original, 32).world), "1bc14952f16934638b40fe7eb468a0b607b4b977870a27a8101708a81b18aa81");
  assert.equal(gateOpen(originalResult.world), false);
  assert.equal(originalResult.world.turn, before.turn + 4);
  assert.equal(originalResult.world.things.find(t => t.id === "key")!.place, "gary");
  const historical = { ...captured.save, entries: [...captured.save.entries, { proposal: original, roll: 0 }] } as Save;
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(historical))), originalResult.world);
  const older = world(); delete older.opening;
  assert.equal(checkProposal(older, complete).ok, false);
  assert.equal(requestedOperatorIssue(older, original, captured.text), "");
});

test("the final-step guard does not turn a mentioned, negated or hypothetical opening into an action", () => {
  const w = world();
  assert.match(requestedOperatorIssue(w, original, captured.text), /explicitly asks Gary/);
  assert.equal(requestedOperatorIssue(w, complete, captured.text), "");
  for (const text of [
    "I return the key. I do not ask Gary to open the gate.",
    "I return the key. If Milo wants to, I ask Gary to open the gate.",
    "I return the key. Should I ask Gary to open the gate?",
    "I return the key, remembering how I used to ask Gary to open the gate.",
    "I return the key. I ask Gary to open the chest.",
  ]) assert.equal(requestedOperatorIssue(w, original, text), "", text);
  w.things.find(t => t.id === "door")!.tags.push("open");
  assert.equal(requestedOperatorIssue(w, original, captured.text), "", "An already-open gate needs no duplicate operation.");
});

test("the captured omitted final gate request receives one interpretation repair with real effects", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const response = await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey", {
    method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
    body: JSON.stringify({ save: captured.save, text: captured.text, requestId: "opening-gate-sequence-captured" }),
  }), {
    env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed",
    fetchImpl: (async (_url, init) => {
      calls++; const request = JSON.parse(String(init?.body));
      assert.match(providerInstructionsText(request), /Keep every requested step; do not require a separate gate request/);
      if (calls === 2) assert.match(providerInstructionsText(request), /explicitly asks Gary to open the gate after the earlier actions/);
      return Response.json({ status: "completed", output_text: JSON.stringify(calls === 1 ? original : complete) });
    }) as typeof fetch,
  });
  const body = await response.json();
  assert.equal(calls, 2);
  assert.equal(body.source, "ai");
  assert.deepEqual(body.proposal, complete);
  assert.ok(gateOpen(resolve(world(), body.proposal, 0).world));
});

test("a second omitted gate interpretation is not exposed as an executable partial plan", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const response = await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey", {
    method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" },
    body: JSON.stringify({ save: captured.save, text: captured.text, requestId: "opening-gate-sequence-rejected" }),
  }), {
    env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test" }, authorize: async () => "allowed",
    fetchImpl: (async () => {
      calls++;
      return Response.json({ status: "completed", output_text: JSON.stringify(original) });
    }) as typeof fetch,
  });
  const body = await response.json();
  assert.equal(calls, 2);
  assert.equal(body.proposal.status, "clarify");
  assert.deepEqual(body.proposal.effects, []);
  assert.deepEqual(body.proposal.agreements, []);
});
