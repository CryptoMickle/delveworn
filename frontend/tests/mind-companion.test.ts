import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan } from "../app/living-dungeon/mind/planning";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope, restore } from "../app/living-dungeon/mind/storage";
import { companionMemory, REFLECT_PROMPT, REMEMBERED_PLAN_PROMPT } from "../app/living-dungeon/mind/companion-memory";
import { aiContext, handleMind, interpretMind, mindAiInternals } from "../app/living-dungeon/mind/ai.server";
import type { MindRequest, SemanticOutput } from "../app/living-dungeon/mind/ai-contract";
import type { Operation, Run } from "../app/living-dungeon/mind/types";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key", LIVING_DUNGEON_AI_MODEL: "configured-model" };
const authorize = async () => "allowed" as const;
const output: SemanticOutput = { goals: [], constraints: [], principle: "no-harm", scope: "always", steps: [], boundary: "no-harm", family: "archive", line: "I think leaving Gary unharmed mattered to you. Should that guide our next rescue?", clarification: false };
const requestFor = (run: Run, task: MindRequest["task"] = "reflect"): MindRequest => ({ task, text: task === "reflect" ? REFLECT_PROMPT : REMEMBERED_PLAN_PROMPT, binding: bind(run, "memory-request", "memory-generation"), save: envelope(run) });
const http = (run: Run) => new Request("https://delveworn.app/api/living-dungeon/mind", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify(requestFor(run)) });
function act(run: Run, operations: Operation[]) {
  run = transition(run, { type: "commit", plan: compilePlan(run, operations) });
  assert.ok(run.activePlan);
  for (let i = 0; run.activePlan && i < 49; i++) { assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" }); }
  assert.equal(run.activePlan, null); return run;
}
const rescue = () => act(transition(createRun(901, "companion-memory"), { type: "teach", principle: "protect", scope: "innocent-at-risk" }), [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }]);

test("private experience contains real events, not hypothetical plans or inferred motives", () => {
  const fresh = createRun(901, "fresh-memory");
  compilePlan(fresh, [{ verb: "STORM", target: "guardian" }]);
  assert.equal(companionMemory(fresh).lastRescue, null);
  assert.deepEqual(companionMemory(fresh).observedEvents, []);
  const run = rescue(), memory = companionMemory(run);
  assert.match(memory.lastRescue!.summary, /Milo.*darkness.*Gary unharmed/);
  assert.ok(memory.observedEvents.some(event => event.action === "RELEASE"));
  assert.ok(memory.observedEvents.every(event => run.facts.some(fact => fact.id === event.id && !fact.private)));
  assert.equal(memory.confirmedRules.some(rule => rule.id === "no-harm"), false, "sparing a guard does not automatically teach a moral rule");
});

test("reflection without experience never calls a paid model", async () => {
  const run = createRun(1, "nothing-to-remember"); let called = false;
  const reply = await interpretMind(requestFor(run), run, http(run), { env, authorize, fetchImpl: async () => { called = true; return Response.json({}); } });
  assert.equal(reply.reason, "clarification"); assert.equal(called, false); assert.equal(reply.teaching, null);
});

test("reflection is a proposal; only confirmation changes the replayed lesson", async () => {
  mindAiInternals.clearCache(); const run = rescue(), before = envelope(run);
  const response = await handleMind(http(run), { env, authorize, fetchImpl: async (_url, init) => {
    const body = JSON.parse(init!.body as string), context = JSON.parse(body.input[0].content[0].text);
    assert.equal(context.task, "reflect"); assert.match(context.privateExperience.lastRescue.summary, /Milo/);
    assert.equal(body.text.format.schema.properties.steps.maxItems, 0);
    return Response.json({ output_text: JSON.stringify(output) });
  } });
  const reply = await response.json(); assert.equal(reply.source, "ai"); assert.equal(reply.plan, null); assert.equal(reply.teaching.principle, "no-harm");
  assert.deepEqual(envelope(run), before);
  const confirmed = transition(run, { type: "teach", principle: "no-harm", scope: "innocent-at-risk" });
  assert.deepEqual(restore(envelope(confirmed)), confirmed);
  assert.equal(companionMemory(confirmed).confirmedRules.find((rule: { id: string }) => rule.id === "no-harm")!.scope, "innocent-at-risk");
  assert.equal(confirmed.reports.length, 0);
});

test("a correction survives the next room, changes the AI context/cache, and stays private from the director", async () => {
  mindAiInternals.clearCache();
  let run = transition(rescue(), { type: "teach", principle: "no-harm", scope: "always" });
  run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]); run = transition(run, { type: "descend" });
  assert.equal(run.room.index, 1);
  const corrected = transition(run, { type: "correct", principle: "no-harm", scope: "innocent-at-risk" });
  assert.deepEqual(restore(envelope(corrected)), corrected);
  const memory = companionMemory(corrected);
  assert.equal(memory.lastRescue!.chamber, 1); assert.equal(memory.confirmedRules.find((rule: { id: string }) => rule.id === "no-harm")!.scope, "innocent-at-risk");
  assert.ok(memory.recentCorrections.length); assert.ok(memory.confirmedRules.find((rule: { id: string }) => rule.id === "no-harm")!.evidence.some(event => /Corrected/.test(event.text)));
  assert.deepEqual(aiContext(run, "director"), aiContext(corrected, "director"));
  const scopes: string[] = [];
  const options = { env, authorize, fetchImpl: async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(init!.body as string), context = JSON.parse(body.input[0].content[0].text);
    scopes.push(context.privateExperience.confirmedRules.find((rule: { id: string }) => rule.id === "no-harm")!.scope);
    return Response.json({ output_text: JSON.stringify({ ...output, principle: "none", steps: [{ verb: "EXTINGUISH_LIGHT", target: "light", x: -1, y: -1, signature: "none", repeat: 1 }, { verb: "RELEASE", target: "captive", x: -1, y: -1, signature: "none", repeat: 1 }] }) });
  } };
  for (const state of [run, corrected]) {
    const reply = await interpretMind(requestFor(state, "plan"), state, http(state), options);
    assert.equal(reply.source, "ai"); assert.ok(reply.plan);
  }
  assert.deepEqual(scopes, ["always", "innocent-at-risk"], "a corrected rule must not reuse the previous semantic cache entry");
});

test("reflection cannot smuggle actions through a teaching reply", async () => {
  mindAiInternals.clearCache(); const run = rescue();
  const reply = await interpretMind(requestFor(run), run, http(run), { env, authorize, fetchImpl: async () => Response.json({ output_text: JSON.stringify({ ...output, steps: [{ verb: "WAIT", target: "none", x: -1, y: -1, signature: "none", repeat: 1 }] }) }) });
  assert.equal(reply.source, "fallback"); assert.equal(reply.teaching, null); assert.equal(reply.plan, null);
});


test("Tilly's own inferred lesson is not presented as player confirmation", () => {
  const run = rescue();
  run.facts.push({ id: "inferred-survival", tick: run.tick, room: run.room.index, actor: "relic", kind: "learning", at: { x: 2, y: 6 }, cost: 0, value: 0, private: true, sources: [], text: "Tilly worries about your survival." });
  run.relic.principles.push({ id: "survive", scope: "always", interpretation: "I want you to survive.", confidence: .4, examples: ["inferred-survival"], counterexamples: [], corrections: [], conflicts: [], priority: 0 });
  assert.equal(companionMemory(run).confirmedRules.some(rule => rule.id === "survive"), false);
  assert.equal(companionMemory(run).inferredRules[0].id, "survive");
  const confirmed = transition(run, { type: "correct", principle: "survive", scope: "no-one-else-hurt" });
  assert.ok(companionMemory(confirmed).confirmedRules.some(rule => rule.id === "survive"));
  assert.deepEqual(companionMemory(confirmed).inferredRules, []);
});
