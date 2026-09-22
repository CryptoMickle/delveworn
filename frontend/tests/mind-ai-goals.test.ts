import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan } from "../app/living-dungeon/mind/planning";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope } from "../app/living-dungeon/mind/storage";
import { interpretMind, mindAiInternals } from "../app/living-dungeon/mind/ai.server";
import { checkAiPlan } from "../app/living-dungeon/mind/ai-plan-check";
import type { MindRequest, SemanticOutput } from "../app/living-dungeon/mind/ai-contract";

const run = transition(createRun(8, "goal-check"), { type: "teach", principle: "no-harm", scope: "always" });
const request: MindRequest = { task: "plan", text: "Free Milo without hurting Gary", binding: bind(run, "goals", "g1"), save: envelope(run) };
const http = new Request("https://delveworn.app/api/living-dungeon/mind");
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" };
const incomplete: SemanticOutput = { goals: ["captive-free"], constraints: ["guard-unharmed"], principle: "none", scope: "always", steps: [{ verb: "WAIT", target: "none", x: -1, y: -1, signature: "none", repeat: 1 }], boundary: "no-harm", family: "archive", line: "I will free Milo without harming Gary.", clarification: false };
const success: SemanticOutput = { ...incomplete, steps: [{ verb: "EXTINGUISH_LIGHT", target: "light", x: -1, y: -1, signature: "none", repeat: 1 }, { verb: "DISTRACT", target: "distraction", x: -1, y: -1, signature: "none", repeat: 1 }, { verb: "RELEASE", target: "captive", x: -1, y: -1, signature: "none", repeat: 1 }] };
const provider = (output: SemanticOutput) => Response.json({ status: "completed", output_text: JSON.stringify(output), usage: { input_tokens: 10, output_tokens: 20 } });

test("legal waiting is not a rescue or a delivered report; partial movement remains valid", () => {
  const before = JSON.stringify(run), wait = compilePlan(run, [{ verb: "WAIT" }]);
  const checked = checkAiPlan(run, wait, ["captive-free", "report-delivered"], []);
  assert.equal(checked.ok, false); assert.deepEqual(checked.unmet, ["captive-free", "report-delivered"]);
  assert.equal(checked.completed["room-complete"], false);
  assert.equal(checkAiPlan(run, wait, [], []).ok, true);
  assert.equal(JSON.stringify(run), before);
});

test("a repair uses actual preview feedback, preserves promises, and sums both provider calls", async () => {
  mindAiInternals.clearCache(); let calls = 0, authorizations = 0;
  const before = JSON.stringify(run);
  const reply = await interpretMind(request, run, http, { env, authorize: async () => { authorizations++; return "allowed"; }, fetchImpl: async (_url, init) => {
    const input = JSON.parse(JSON.parse(init!.body as string).input[0].content[0].text);
    if (calls++ === 0) { assert.equal(input.repair, undefined); return provider(incomplete); }
    assert.deepEqual(input.repair.previous.goals, ["captive-free"]);
    assert.deepEqual(input.repair.feedback.unmet, ["captive-free"]);
    assert.equal(input.repair.feedback.completed["captive-free"], false);
    return provider(success);
  } });
  assert.equal(reply.source, "ai"); assert.ok(reply.plan);
  assert.equal(checkAiPlan(run, reply.plan, ["captive-free"], ["guard-unharmed"]).ok, true);
  assert.equal(calls, 2); assert.equal(authorizations, 2);
  assert.equal(reply.usage?.input, 20); assert.equal(reply.usage?.output, 40);
  assert.equal(JSON.stringify(run), before);
});

test("a second reply cannot make an incomplete plan valid by deleting its goals", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const reply = await interpretMind(request, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => provider(calls++ === 0 ? incomplete : { ...incomplete, goals: [], constraints: [] }) });
  assert.equal(calls, 2); assert.equal(reply.source, "fallback"); assert.equal(reply.reason, "unusable");
  assert.match(reply.line, /do not free the captive/);
});

test("preservation requirements survive repair independently of a completion goal", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const output: SemanticOutput = { ...success, goals: [], constraints: ["captive-stays-bound"] };
  const reply = await interpretMind(request, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => provider(calls++ === 0 ? output : { ...output, constraints: [] }) });
  assert.equal(reply.source, "fallback"); assert.match(reply.line, /leave the captive bound/); assert.equal(calls, 2);
});

test("a repair obeys the rate limit and a bounded total request deadline", async () => {
  mindAiInternals.clearCache(); let calls = 0, authorizations = 0;
  const limited = await interpretMind(request, run, http, { env, authorize: async () => authorizations++ === 0 ? "allowed" : "limited", fetchImpl: async () => { calls++; return provider(incomplete); } });
  assert.equal(limited.reason, "limited"); assert.equal(calls, 1);
  let attempts = 0;
  const timed = await interpretMind(request, run, http, { env, timeoutMs: 100, authorize: async () => "allowed", fetchImpl: async () => attempts++ === 0 ? provider(incomplete) : new Promise<Response>(() => {}) });
  assert.equal(timed.reason, "timeout"); assert.equal(attempts, 2);
});

test("a repaired success is cached, but rebound to the next request", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: async () => provider(calls++ === 0 ? incomplete : success) };
  const first = await interpretMind(request, run, http, options);
  const next = { ...request, binding: bind(run, "next", "g2") };
  const cached = await interpretMind(next, run, http, options);
  assert.equal(first.source, "ai"); assert.equal(cached.source, "cache"); assert.equal(calls, 2);
  assert.deepEqual(cached.binding, next.binding); assert.deepEqual(cached.plan?.binding, next.binding);
});

test("invalid or unknown goal names cannot enter the plan contract", () => {
  assert.equal(mindAiInternals.validSemantic({ ...success, goals: ["invent-a-report"] }, run), false);
  assert.equal(mindAiInternals.validSemantic({ ...success, constraints: "guard-unharmed" }, run), false);
});

test("compact waiting expands into visible certified turns without advancing the real game", async () => {
  mindAiInternals.clearCache();
  const before = JSON.stringify(run);
  const output: SemanticOutput = { ...incomplete, goals: [], constraints: [], steps: [{ ...incomplete.steps[0], repeat: 8 }], line: "I will wait eight turns." };
  const reply = await interpretMind({ ...request, text: "Wait eight turns" }, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => provider(output) });
  assert.equal(reply.source, "ai"); assert.ok(reply.plan);
  assert.deepEqual(reply.plan.steps, Array.from({ length: 8 }, () => ({ verb: "WAIT" })));
  assert.deepEqual(reply.plan.intentions, reply.plan.steps);
  assert.equal(checkAiPlan(run, reply.plan, [], []).turns, 8);
  assert.equal(JSON.stringify(run), before);
});

test("compact waiting cannot exceed the existing action budget or repeat attacks", async () => {
  for (const repeat of [0, 13, 1.5, null, "8"]) {
    assert.equal(mindAiInternals.validSemantic({ ...incomplete, steps: [{ ...incomplete.steps[0], repeat }] }, run), false);
  }
  assert.equal(mindAiInternals.validSemantic({ ...success, steps: [{ ...success.steps[0], repeat: 2 }] }, run), false);
  mindAiInternals.clearCache();
  const excessive: SemanticOutput = { ...incomplete, goals: [], constraints: [], steps: [{ ...incomplete.steps[0], repeat: 12 }, { ...incomplete.steps[0], repeat: 12 }] };
  const reply = await interpretMind(request, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => provider(excessive) });
  assert.equal(reply.source, "fallback"); assert.equal(reply.reason, "unusable");
  assert.match(reply.line, /more than 16 actions/);
});

test("text-free diagnostics distinguish first generation, repair and its timeout", async () => {
  for (const repair of [false, true]) {
    mindAiInternals.clearCache(); let calls = 0;
    const reply = await interpretMind(request, run, http, { env, timeoutMs: 100, authorize: async () => "allowed", fetchImpl: async () => repair && calls++ === 0 ? provider(incomplete) : new Promise<Response>(() => {}) });
    assert.equal(reply.reason, "timeout");
    assert.deepEqual(reply.diagnostics?.attempts.map(a => [a.attempt, a.stage, a.outcome]), repair ? [[1, "validation", "goal-unmet"], [2, "generation", "timeout"]] : [[1, "generation", "timeout"]]);
    assert.ok(reply.diagnostics!.elapsedMs >= 90);
    for (const attempt of reply.diagnostics!.attempts) {
      assert.deepEqual(Object.keys(attempt).sort(), ["attempt", "elapsedMs", "outcome", "stage"]);
      assert.ok(Number.isFinite(attempt.elapsedMs) && attempt.elapsedMs >= 0);
    }
    assert.doesNotMatch(JSON.stringify(reply.diagnostics), /Milo|Gary|test-key|goals|g1|goal-check/);
  }
});

test("diagnostics classify provider failures without exposing provider error text", async () => {
  for (const [response, outcome] of [
    [Response.json({ status: "incomplete", privateError: "SENSITIVE" }), "incomplete"],
    [new Response("SENSITIVE", { status: 500 }), "provider-error"],
    [Response.json({ output_text: "SENSITIVE" }), "invalid-output"],
    [new Response("SENSITIVE".repeat(4000)), "too-large"],
  ] as const) {
    mindAiInternals.clearCache();
    const reply = await interpretMind(request, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => response });
    assert.equal(reply.diagnostics?.attempts[0].outcome, outcome);
    assert.doesNotMatch(JSON.stringify(reply), /SENSITIVE/);
  }
});

test("successful repair reports both attempts; cached replies do not repeat stale timings", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const options = { env, authorize: async () => "allowed" as const, fetchImpl: async () => provider(calls++ === 0 ? incomplete : success) };
  const first = await interpretMind(request, run, http, options);
  assert.deepEqual(first.diagnostics?.attempts.map(a => a.outcome), ["goal-unmet", "accepted"]);
  const cached = await interpretMind(request, run, http, options);
  assert.equal(cached.source, "cache"); assert.equal(cached.diagnostics, undefined);
});


test("only a rejected executable proposal earns the scaled repair time reserve", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  const reply = await interpretMind(request, run, http, { env, timeoutMs: 300, authorize: async () => "allowed", fetchImpl: async () => {
    const first = calls++ === 0;
    await new Promise(resolve => setTimeout(resolve, first ? 120 : 230));
    return provider(first ? incomplete : success);
  } });
  assert.equal(reply.source, "ai"); assert.equal(calls, 2);
  assert.ok(reply.diagnostics!.elapsedMs > 300);
  assert.ok(reply.diagnostics!.elapsedMs < 500);
  mindAiInternals.clearCache(); calls = 0;
  const stalled = await interpretMind(request, run, http, { env, timeoutMs: 100, authorize: async () => "allowed", fetchImpl: async () => { calls++; return new Promise<Response>(() => {}); } });
  assert.equal(stalled.reason, "timeout"); assert.equal(calls, 1);
  assert.ok(stalled.diagnostics!.elapsedMs < 167, "a stalled first generation does not receive repair time");
});

test("a late repaired response cannot be cached or accepted after the total ceiling", async () => {
  mindAiInternals.clearCache(); let calls = 0;
  let finishLate!: (value: Response) => void;
  let signal: AbortSignal | undefined;
  const reply = await interpretMind(request, run, http, { env, timeoutMs: 100, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    signal = init?.signal as AbortSignal;
    return calls++ === 0 ? provider(incomplete) : new Promise<Response>(resolve => { finishLate = resolve; });
  } });
  assert.equal(reply.reason, "timeout"); assert.equal(calls, 2); assert.ok(signal!.aborted);
  assert.ok(reply.diagnostics!.elapsedMs >= 160 && reply.diagnostics!.elapsedMs < 250);
  const diagnostics = JSON.stringify(reply.diagnostics);
  finishLate(provider(success));
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(JSON.stringify(reply.diagnostics), diagnostics);
  const fresh = await interpretMind(request, run, http, { env, authorize: async () => "allowed", fetchImpl: async () => { calls++; return provider(success); } });
  assert.equal(fresh.source, "ai"); assert.equal(calls, 3);
});
