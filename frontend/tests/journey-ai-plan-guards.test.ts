import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import type { AiFunding, ChatgptPlanConnection } from "../app/living-dungeon/journey/ai-funding.server";
import { newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import { resolve, restoreSave, validProposal, type Proposal, type Save } from "../app/living-dungeon/journey/engine";
import { effect as e, proposal as p } from "./fixtures/journey";

const env = {
  LIVING_DUNGEON_AI_ENABLED: "true",
  OPENAI_API_KEY: "synthetic-developer-guard-key",
  LIVING_DUNGEON_CHATGPT_PLAN_ENABLED: "true",
  LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID: "synthetic-guard-client",
};
const connection = (): ChatgptPlanConnection => ({
  accountId: "synthetic-guard-account", grantId: "synthetic-guard-grant", clientId: env.LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID,
  accessToken: "synthetic-plan-guard-token", expiresAt: Date.now() + 300_000,
  scopes: ["resource.invoke", "chatgpt.tokens.use.direct"], model: "synthetic-discovered-guard-model", availableModels: ["synthetic-discovered-guard-model"],
});
const funding = (): AiFunding => ({ kind: "chatgpt-plan", connection: connection() });
const composite = "Take Gary’s key, free Milo and exit with Milo.";
const firstAction = "Take Gary’s key";
const queuedActions = ["Free Milo with Gary’s key", "Exit with Milo"];
const first = p([e({ kind: "move", target: "key", place: "player" })], { risk: "bold", understanding: "Take Gary’s key." });
const early = { ...first, effects: [...first.effects, e({ kind: "unshackle", target: "milo", materials: ["key"] })] };
const planned = (proposal: Proposal, firstIntent = firstAction, later = queuedActions) => ({ ...proposal, firstAction: firstIntent, queuedActions: [...later] });
function request(save: Save, text = composite, signal?: AbortSignal, authorization?: string): Request {
  return new Request("https://delveworn.app/api/living-dungeon/journey", {
    method: "POST", signal,
    headers: { origin: "https://delveworn.app", "content-type": "application/json", ...(authorization ? { authorization } : {}) },
    body: JSON.stringify({ save, text, requestId: "plan-guard-synthetic", sequenceContinuation: false }),
  });
}
const frame = (value: unknown) => `data: ${JSON.stringify(value)}\n\n`;
const envelope = (value: unknown) => ({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(value) }] }] });
function streamed(value: unknown): Response {
  const text = frame({ type: "response.output_text.delta", delta: JSON.stringify(value) })
    + frame({ type: "response.completed", response: envelope(value) });
  const bytes = new TextEncoder().encode(text);
  // Splitting data and UTF-8 arbitrarily exercises the actual streamed reader.
  return new Response(new ReadableStream<Uint8Array>({
    start(controller) { for (let offset = 0; offset < bytes.length; offset += 13) controller.enqueue(bytes.slice(offset, offset + 13)); controller.close(); },
  }), { headers: { "content-type": "text/event-stream" } });
}
function planRequest(init?: RequestInit) {
  assert.equal(new Headers(init?.headers).get("authorization"), "Bearer synthetic-plan-guard-token");
  const body = JSON.parse(String(init?.body));
  assert.equal(body.model, "synthetic-discovered-guard-model"); assert.equal(body.store, false); assert.equal(body.stream, true);
  assert.equal("max_output_tokens" in body, false);
  return body;
}

test("streamed plan repairs only the present action and keeps future intentions ordered and dormant", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save), world = restoreSave(save)!;
  const response = await handleJourney(request(save), { env, funding: funding(), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; const body = planRequest(init);
    if (calls === 2) {
      assert.match(providerInstructionsText(body), /executes a dormant queued action/);
      const input = JSON.parse(providerInputText(body));
      assert.deepEqual(input.compoundPlan, { firstAction, queuedActions });
      assert.ok(input.world.things.find((thing: { id: string; tags: string[] }) => thing.id === "milo").tags.includes("bound"));
    }
    return streamed(planned(calls === 1 ? early : first));
  } });
  const reply = await response.json();
  assert.equal(reply.source, "ai", JSON.stringify(reply)); assert.equal(calls, 2);
  assert.deepEqual(reply.proposal, first); assert.equal(validProposal(reply.proposal), true);
  assert.equal(reply.firstAction, firstAction); assert.deepEqual(reply.queuedActions, queuedActions);
  const result = resolve(world, reply.proposal, 0);
  assert.equal(result.success, true); assert.equal(result.world.room, 0);
  assert.ok(result.world.things.find(thing => thing.id === "milo")!.tags.includes("bound"));
  assert.equal(result.world.things.find(thing => thing.id === "key")!.place, "player");
  assert.equal(JSON.stringify(save), before);
});

test("streamed plan repair cannot reverse already interpreted future intentions", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const reply = await (await handleJourney(request(save), { env, funding: funding(), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; planRequest(init);
    return streamed(planned(calls === 1 ? early : first, firstAction, calls === 1 ? queuedActions : [...queuedActions].reverse()));
  } })).json();
  assert.equal(calls, 2); assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null);
  assert.deepEqual(reply.validationIssues, ["compound-plan:repair-changed-plan"]);
  assert.equal("queuedActions" in reply, false); assert.equal(JSON.stringify(save), before);
});

test("an impossible creative cloth-as-key action stays an uncached clarification through plan transport", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const text = "Use the old cloak to unlock Milo’s iron chain.";
  const impossible = p([e({ kind: "unshackle", target: "milo", materials: ["cloth"] })], { risk: "bold", understanding: text });
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await (await handleJourney(request(save, text), { env, funding: funding(), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
      calls++; const body = planRequest(init);
      if (calls % 2 === 0) assert.match(providerInstructionsText(body), /REPAIR the interpretation once/);
      return streamed(planned(impossible, text, []));
    } })).json();
    assert.equal(reply.source, "ai", JSON.stringify(reply)); assert.equal(reply.proposal.status, "clarify");
    assert.deepEqual(reply.proposal.effects, []); assert.deepEqual(reply.proposal.agreements, []);
    assert.equal(reply.proposal.garyDecision, "none"); assert.deepEqual(reply.queuedActions, []);
    assert.equal(JSON.stringify(save), before); assert.equal(calls, (attempt + 1) * 2);
  }
  assert.ok(restoreSave(save)!.things.find(thing => thing.id === "milo")!.tags.includes("bound"));
});

test("interrupted plan SSE never exposes complete-looking partial text as an executable outcome", async () => {
  journeyAiInternals.clearCache(); let calls = 0, cancelled = false, started!: () => void;
  const ready = new Promise<void>(resolve => { started = resolve; });
  const save = newCampaignSave(), before = JSON.stringify(save), controller = new AbortController();
  const pending = handleJourney(request(save, composite, controller.signal), { env, funding: funding(), timeoutMs: 1000, authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; planRequest(init);
    return new Response(new ReadableStream<Uint8Array>({
      start(stream) {
        stream.enqueue(new TextEncoder().encode(frame({ type: "response.output_text.done", text: JSON.stringify(planned(first)) })));
        started();
      },
      cancel() { cancelled = true; },
    }), { headers: { "content-type": "text/event-stream" } });
  } });
  await ready; controller.abort();
  const reply = await (await pending).json();
  assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null); assert.equal(reply.failureCode, "timeout");
  assert.equal("queuedActions" in reply, false); assert.equal(calls, 1); assert.equal(cancelled, true);
  assert.equal(JSON.stringify(save), before);
});

test("plan capacity refusal during mechanical repair never switches to developer billing", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const reply = await (await handleJourney(request(save), { env, funding: funding(), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; planRequest(init);
    if (calls === 1) return streamed(planned(early));
    assert.equal(calls, 2, "there is no third request using the developer key");
    return Response.json({ error: { code: "subscription_sharing_usage_limit_exceeded", message: "private upstream synthetic-plan-guard-token" } }, { status: 429 });
  } })).json();
  assert.equal(calls, 2); assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null);
  assert.equal(reply.failureCode, "provider"); assert.equal(reply.providerFailure.code, "subscription_sharing_usage_limit_exceeded");
  assert.match(reply.message, /usage limit/); assert.doesNotMatch(JSON.stringify(reply), /private upstream|synthetic-(?:plan|developer)-guard/);
  assert.equal("queuedActions" in reply, false); assert.equal(JSON.stringify(save), before);
});

test("browser Authorization never chooses or replaces the trusted server funding credentials", async () => {
  const text = "Ask Gary why he keeps the key.";
  const answer = p([e({ kind: "say", target: "player", text: "Why do you keep the key, Gary?" }), e({ kind: "say", target: "gary", text: "It is my responsibility. Make me an offer." })]);
  for (const usePlan of [false, true]) {
    journeyAiInternals.clearCache(); let calls = 0;
    const save = newCampaignSave(), before = JSON.stringify(save);
    const reply = await (await handleJourney(request(save, text, undefined, usePlan ? `Bearer ${env.OPENAI_API_KEY}` : "Bearer synthetic-browser-plan-token"), {
      env, ...(usePlan ? { funding: funding() } : {}), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
        calls++; const actual = new Headers(init?.headers).get("authorization");
        assert.equal(actual, usePlan ? "Bearer synthetic-plan-guard-token" : `Bearer ${env.OPENAI_API_KEY}`);
        const value = planned(answer, text, []);
        return usePlan ? streamed(value) : Response.json(envelope(value));
      },
    })).json();
    assert.equal(reply.source, "ai", JSON.stringify(reply)); assert.deepEqual(reply.proposal, answer);
    assert.equal(calls, 1); assert.equal(JSON.stringify(save), before);
  }
});
