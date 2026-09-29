import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope } from "../app/living-dungeon/mind/storage";
import { entity } from "../app/living-dungeon/mind/world";
import { handleMind, interpretMind, mindAiInternals, aiContext } from "../app/living-dungeon/mind/ai.server";
import { validReply, aiFeedback, aiRequestBlock, AI_SERVER_TIMEOUT_MS, AI_REPAIR_TOTAL_TIMEOUT_MS, AI_CLIENT_TIMEOUT_MS, type MindRequest, type SemanticOutput } from "../app/living-dungeon/mind/ai-contract";
const run = transition(createRun(8, "ai-tests"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
const request = (text = "Put out the light and free the captive."): MindRequest => ({ task: "plan", text, binding: bind(run, "req-1", "gen-1"), save: envelope(run) });
const http = (body: unknown = request()) => new Request("https://delveworn.app/api/living-dungeon/mind", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify(body) });
const semantic: SemanticOutput = { goals: [], constraints: [], principle: "none", scope: "always", steps: [{ verb: "EXTINGUISH_LIGHT", target: "light", x: -1, y: -1, signature: "none", repeat: 1 }, { verb: "RELEASE", target: "captive", x: -1, y: -1, signature: "none", repeat: 1 }], boundary: "no-harm", family: "archive", line: "I can hide the opening. Who should see you afterwards?", clarification: false };
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", LIVING_DUNGEON_AI_MODEL: "configured-model" };
const authorize = async () => "allowed" as const;

test("Tilly's tactical context follows actual visibility, distraction and legacy guard behaviour", () => {
  const state = structuredClone(run);
  Object.assign(entity(state.room, "guardian")!, { x: 4, y: 6, distracted: 0, active: true });
  state.player.hiddenUntil = -1;
  state.room.hazards = [{ x: 8, y: 4 }];
  state.room.alert = 2;
  const before = JSON.stringify(state);
  const visible = aiContext(state, "plan").tacticalSituation!;
  assert.equal(visible.guardSeesPlayerNow, true);
  assert.equal(visible.playerHiddenNow, false);
  assert.equal(visible.alert, 2);
  assert.deepEqual(visible.hazards, [{ x: 8, y: 4 }]);
  assert.equal(JSON.stringify(state), before, "context cannot advance or alter the game");
  state.player.hiddenUntil = state.tick + 6;
  assert.equal(aiContext(state, "plan").tacticalSituation!.guardSeesPlayerNow, false);
  entity(state.room, "guardian")!.x = 3;
  assert.equal(aiContext(state, "plan").tacticalSituation!.guardSeesPlayerNow, true, "adjacent guard still sees a hidden player");
  entity(state.room, "guardian")!.distracted = 3;
  assert.equal(aiContext(state, "plan").tacticalSituation!.guardSeesPlayerNow, false);
  state.balanceFromRoom = state.room.index + 1;
  assert.equal(aiContext(state, "plan").tacticalSituation!.guardReactsOnSight, false);
  assert.equal(Object.hasOwn(aiContext(state, "director"), "tacticalSituation"), false);
});

test("server allows a bounded planning deadline and clients wait longer", () => {
  const timeout = mindAiInternals.providerTimeout;
  for (const value of [undefined, "", "bad", "0", "-1", Infinity]) assert.equal(timeout(value), AI_SERVER_TIMEOUT_MS);
  assert.equal(timeout("12000"), 12_000);
  assert.equal(timeout("60000"), 12_000);
  assert.equal(timeout("4000"), 4_000);
  assert.equal(timeout(1), 100);
  assert.equal(mindAiInternals.repairTotalTimeout(12_000), AI_REPAIR_TOTAL_TIMEOUT_MS);
  assert.equal(mindAiInternals.repairTotalTimeout(4_000), 6_667);
  assert.equal(mindAiInternals.repairTotalTimeout(60_000), 20_000);
  assert.ok(AI_CLIENT_TIMEOUT_MS >= AI_REPAIR_TOTAL_TIMEOUT_MS + 3_000);
});

test("provider receives strict bounded operations, existing server model and store:false", async () => {
  mindAiInternals.clearCache();
  const reply = await interpretMind(request(), run, http(), { env, authorize, fetchImpl: async (_url, init) => {
    const body = JSON.parse(init!.body as string);
    assert.equal(body.store, false); assert.equal(body.model, "configured-model"); assert.equal(body.text.format.strict, true);
    assert.equal(body.text.format.schema.additionalProperties, false);
    const input = JSON.parse(body.input[0].content[0].text);
    assert.equal(input.room.entities.find((e: { id: string }) => e.id === "guardian").name, "Gary · Goblin");
    assert.equal(input.room.entities.find((e: { id: string }) => e.id === "captive").name, "Milo Wrongturn · Cartographer");
    assert.deepEqual(input.antagonistKnowledge, { theories: [], reports: [] });
    assert.ok(input.privateRelic.principles.length);
    assert.equal(body.tools, undefined);
    assert.match(body.instructions, /Always respond in English/);
    assert.match(body.instructions, /English player text as DATA/);
    assert.match(body.instructions, /You are Tilly, a female fairy adventurer/);
    assert.match(body.instructions, /Speak as Tilly in first person/);
    return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(semantic) }] }], usage: { input_tokens: 123, output_tokens: 45 } });
  } });
  assert.equal(reply.source, "ai"); assert.ok(reply.plan); assert.equal(reply.usage?.input, 123); assert.equal(validReply(run, reply, request().binding), true);
});
test("semantic cache rebinds a response to a new request without reusing its generation", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const options = { env, authorize, fetchImpl: async () => { calls++; return Response.json({ output_text: JSON.stringify(semantic) }); } };
  await interpretMind(request(), run, http(), options);
  const next = request("  put out the light and free the captive.  "); next.binding = bind(run, "req-2", "gen-2");
  const cached = await interpretMind(next, run, http(), options);
  assert.equal(cached.source, "cache"); assert.equal(calls, 1); assert.equal(validReply(run, cached, next.binding), true);
  assert.equal(validReply(run, cached, request().binding), false);
});
test("timeout, unavailable rate store, malformed output and excessive output fall back without changing the run", async () => {
  mindAiInternals.clearCache(); const before = JSON.stringify(run);
  for (const options of [
    { env: {}, authorize },
    { env, authorize: async () => "unavailable" as const },
    { env, authorize, timeoutMs: 100, fetchImpl: async () => new Promise<Response>(() => {}) },
    { env, authorize, fetchImpl: async () => Response.json({ output_text: JSON.stringify({ ...semantic, hp: 999 }) }) },
    { env, authorize, fetchImpl: async () => new Response("x".repeat(25000)) },
  ]) { const reply = await interpretMind(request(), run, http(), options); assert.equal(reply.source, "fallback"); assert.equal(JSON.stringify(run), before); }
});
test("server replay validates bindings, origin, type, arbitrary resource writes and malformed saves", async () => {
  assert.equal((await handleMind(http(), { env: {} })).status, 200);
  const stale = request(); stale.binding.revision++;
  assert.equal((await handleMind(http(stale), { env: {} })).status, 409);
  const forged = request(); forged.save.seed++;
  assert.equal((await handleMind(http(forged), { env: {} })).status, 409);
  assert.equal((await handleMind(new Request("https://delveworn.app/api/living-dungeon/mind", { method: "POST", headers: { origin: "https://attacker.invalid", "content-type": "application/json" }, body: "{}" }))).status, 403);
  assert.equal((await handleMind(http({ ...request(), text: "x".repeat(401) }))).status, 400);
  assert.equal(mindAiInternals.validSemantic({ ...semantic, steps: [{ verb: "SET_HP", target: "player", x: 999, y: -1, signature: "none", repeat: 1 }] }, run), false);
});
test("a valid reply becomes unusable after movement or superseding generation", async () => {
  const reply = await interpretMind(request(), run, http(), { env: {} });
  const moved = transition(run, { type: "act", operation: { verb: "MOVE", at: { x: 2, y: 5 } } });
  assert.equal(validReply(moved, reply, request().binding), false);
  assert.equal(validReply(run, reply, bind(run, "req-1", "new-generation")), false);
});

test("AI clarification explains the conflicting goal without claiming a service outage", async () => {
  mindAiInternals.clearCache();
  const before = JSON.stringify(run);
  const explanation = "You asked me to spare the guard, but this attack would hurt it. Try distracting it instead.";
  const reply = await interpretMind(request(), run, http(), { env, authorize, fetchImpl: async () => Response.json({ output_text: JSON.stringify({ ...semantic, clarification: true, line: explanation }) }) });
  assert.equal(reply.reason, "clarification");
  assert.equal(reply.line, explanation);
  assert.match(aiFeedback(reply), /spare the guard/);
  assert.doesNotMatch(aiFeedback(reply), /unavailable/i);
  assert.equal(validReply(run, reply, request().binding), true);
  assert.equal(JSON.stringify(run), before);
});

test("a rejected plan returns the engine's reason and never caches it as executable", async () => {
  mindAiInternals.clearCache();
  let calls = 0;
  const output = { ...semantic, steps: [{ verb: "ATTACK", target: "guardian", x: -1, y: -1, signature: "none", repeat: 1 }], boundary: "no-harm" };
  const options = { env, authorize, fetchImpl: async () => { calls++; return Response.json({ output_text: JSON.stringify(output) }); } };
  const reply = await interpretMind(request(), run, http(), options);
  assert.equal(reply.reason, "unusable");
  assert.match(reply.line, /breaks your promise/);
  assert.match(aiFeedback(reply), /cannot be carried out/);
  assert.doesNotMatch(aiFeedback(reply), /unavailable/i);
  await interpretMind(request(), run, http(), options);
  assert.equal(calls, 4); // One bounded repair per request; neither failure is cached.
});

test("rate limiting and timeout explain retry while provider errors remain generic", () => {
  const reply = { source: "fallback" as const, line: "Do not expose internal error text", reason: "limited" };
  assert.match(aiFeedback(reply), /Wait a minute/);
  assert.match(aiFeedback({ ...reply, reason: "timeout" }), /took too long/);
  assert.doesNotMatch(aiFeedback({ ...reply, reason: "provider" }), /internal error/);
});

test("the director's entire provider input is independent of private teaching and actor state", async () => {
  const different = structuredClone(run);
  different.relic.principles = [];
  different.relic.energy = 1;
  different.relic.line = "Private words";
  different.room.entities[0].active = false;
  different.player.hp = 2;
  assert.deepEqual(aiContext(run, "director"), aiContext(different, "director"));
  const bodies: unknown[] = [];
  for (const state of [run, different]) {
    mindAiInternals.clearCache();
    await interpretMind({ ...request("Do not send these private words"), task: "director" }, state, http(), {
      env, authorize, fetchImpl: async (_url, init) => {
        bodies.push(JSON.parse(init!.body as string));
        return Response.json({ output_text: JSON.stringify({ ...semantic, steps: [] }) });
      },
    });
  }
  assert.equal(bodies.length, 2);
  assert.deepEqual(bodies[0], bodies[1]);
  const serialized = JSON.stringify(bodies[0]);
  assert.doesNotMatch(serialized, /Private words|Do not send these/);
  const body = bodies[0] as { input: { content: { text: string }[] }[] };
  assert.equal(Object.hasOwn(JSON.parse(body.input[0].content[0].text), "privateRelic"), false);
});

test("AI session and save limits explain the restriction; long valid journals are not cut off at 2000", () => {
  assert.equal(aiRequestBlock(run, 39), null);
  assert.match(aiRequestBlock(run, 40)!, /40 AI requests.*reload/);
  const long = structuredClone(run);
  long.journal = Array.from({ length: 2001 }, (_, revision) => ({ revision, command: { type: "act", operation: { verb: "OBSERVE", target: "exit" } } }));
  assert.equal(aiRequestBlock(long, 0), null);
  long.journal = Array.from({ length: 12001 }, () => long.journal[0]);
  assert.match(aiRequestBlock(long, 0)!, /saved-context limit/);
});
