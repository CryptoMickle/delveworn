import test from "node:test";
import assert from "node:assert/strict";
import { selectAiFunding, chatgptPlanFailureMessage, type ChatgptPlanConnection } from "../app/living-dungeon/journey/ai-funding.server";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import { resolve, restoreSave } from "../app/living-dungeon/journey/engine";
import { effect as e, proposal as p } from "./fixtures/journey";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "synthetic-developer-secret", LIVING_DUNGEON_CHATGPT_PLAN_ENABLED: "true", LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID: "synthetic-partner-client" };
const connection = (extra: Partial<ChatgptPlanConnection> = {}): ChatgptPlanConnection => ({
  accountId: "synthetic-account-a", grantId: "synthetic-grant-a", clientId: env.LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID,
  accessToken: "synthetic-plan-secret", expiresAt: Date.now() + 300_000,
  scopes: ["resource.invoke", "chatgpt.tokens.use.direct"], model: "synthetic-account-model", availableModels: ["synthetic-account-model"], ...extra,
});
const funding = (extra: Partial<ChatgptPlanConnection> = {}) => ({ kind: "chatgpt-plan" as const, connection: connection(extra) });
const question = "Ask Gary where the key is.";
const answer = p([e({ kind: "say", target: "player", text: "Gary, where is the key?" }), e({ kind: "say", target: "gary", text: "On my belt. Persuade me to lend it." })]);
const compact = { ...answer, firstAction: question, queuedActions: [], effects: answer.effects.map(({ kind, target, text }) => ({ kind, target, text })) };
function request(extra: Record<string, unknown> = {}, text = question): Request {
  return new Request("https://delveworn.app/api/living-dungeon/journey", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save: newCampaignSave(), text, requestId: "funding-synthetic", sequenceContinuation: false, ...extra }) });
}
const sse = (response: Record<string, unknown>) => new Response(`data: ${JSON.stringify({ type: "response.completed", response })}\n\n`, { headers: { "content-type": "text/event-stream" } });
const envelope = { status: "completed", output: [{ type: "message", status: "completed", content: [{ type: "output_text", text: JSON.stringify(compact) }] }], usage: { input_tokens: 100, output_tokens: 20, total_tokens: 120 } };

test("default API funding preserves configured model and opaque cache scope", () => {
  const selected = selectAiFunding({ ...env, LIVING_DUNGEON_AI_SMALL_MODEL: "existing-small-model" });
  assert.equal(selected.status, "ready");
  if (selected.status !== "ready") return;
  assert.deepEqual(selected.credential, { kind: "api-key", token: env.OPENAI_API_KEY });
  assert.equal(selected.model, "existing-small-model"); assert.match(selected.cacheScope, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(selected.cacheScope, /synthetic|secret/);
  const rotated = selectAiFunding({ ...env, OPENAI_API_KEY: "another-synthetic-key" });
  assert.equal(rotated.status, "ready"); if (rotated.status === "ready") assert.notEqual(rotated.cacheScope, selected.cacheScope);
});

test("plan selection requires approval configuration, live verified grant, permission and an account model", () => {
  const blocked = [
    [{ ...env, LIVING_DUNGEON_CHATGPT_PLAN_ENABLED: "false" }, funding()],
    [{ ...env, LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID: "" }, funding()],
    [env, { kind: "chatgpt-plan", connection: null }],
    [env, funding({ clientId: "wrong-client" })],
    [env, funding({ accountId: "" })], [env, funding({ grantId: "" })],
    [env, funding({ accessToken: "" })], [env, funding({ accessToken: "token\nheader" })],
    [env, funding({ expiresAt: Date.now() + 10_000 })], [env, funding({ expiresAt: Number.NaN })],
    [env, funding({ scopes: ["openid", "email"] })], [env, funding({ scopes: ["chatgpt.tokens.use.direct"] })],
    [env, funding({ availableModels: [] })],
  ] as const;
  for (const [configuration, chosen] of blocked) {
    const selected = selectAiFunding(configuration, chosen);
    assert.equal(selected.status, "unavailable"); assert.doesNotMatch(JSON.stringify(selected), /synthetic-(?:developer|plan)-secret|synthetic-account/);
  }
  const selected = selectAiFunding({ ...env, OPENAI_API_KEY: undefined }, funding());
  assert.equal(selected.status, "ready"); if (selected.status === "ready") assert.equal(selected.credential.kind, "chatgpt-plan");
});

test("funding cache follows account and grant, survives token refresh, and remains opaque", () => {
  const scope = (extra: Partial<ChatgptPlanConnection> = {}) => {
    const selected = selectAiFunding(env, funding(extra)); assert.equal(selected.status, "ready"); return selected.status === "ready" ? selected.cacheScope : "";
  };
  assert.equal(scope(), scope({ accessToken: "synthetic-refreshed-token" }));
  assert.notEqual(scope(), scope({ accountId: "synthetic-account-b" }));
  assert.notEqual(scope(), scope({ grantId: "synthetic-grant-b" }));
});

test("streamed plan proposal uses the same guards, saveable engine and usage metadata", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const response = await handleJourney(request({ save }), { env: { ...env, OPENAI_API_KEY: undefined }, funding: funding(), authorize: async () => "allowed", fetchImpl: async (url, init) => {
    calls++; assert.equal(String(url), "https://api.openai.com/v1/responses"); assert.equal(new Headers(init?.headers).get("authorization"), "Bearer synthetic-plan-secret");
    const body = JSON.parse(String(init?.body)); assert.equal(body.model, "synthetic-account-model"); assert.equal(body.store, false); assert.equal(body.stream, true);
    assert.equal(body.max_output_tokens, undefined); assert.equal(body.text.format.strict, true); assert.ok(Array.isArray(body.input));
    return sse(envelope);
  } });
  const reply = await response.json(); assert.equal(reply.source, "ai", JSON.stringify(reply)); assert.deepEqual(reply.proposal, answer); assert.equal(calls, 1);
  assert.equal(response.headers.get("X-Journey-Total-Tokens"), "120"); assert.equal(JSON.stringify(save), before);
  assert.equal(resolve(restoreSave(save)!, reply.proposal, 0).success, true);
  assert.doesNotMatch(JSON.stringify(reply), /synthetic-plan-secret|synthetic-account-a|synthetic-partner-client/);
});

test("the same idea cannot borrow another account or payment method's cached interpretation", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const fetchImpl: typeof fetch = async (_url, init) => {
    calls++; const body = JSON.parse(String(init?.body)); return body.stream ? sse(envelope) : Response.json(envelope);
  };
  const options = { env, authorize: async () => "allowed" as const, fetchImpl };
  const save = newCampaignSave();
  for (const chosen of [funding(), funding(), funding({ accountId: "synthetic-account-b" }), { kind: "developer-api" as const }, { kind: "developer-api" as const }]) {
    const reply = await (await handleJourney(request({ save }), { ...options, funding: chosen })).json(); assert.equal(reply.source, "ai", JSON.stringify(reply));
  }
  assert.equal(calls, 3);
  const stale = await (await handleJourney(request({ save }), { ...options, funding: funding({ expiresAt: 0 }) })).json();
  assert.equal(stale.source, "unavailable"); assert.equal(stale.proposal, null); assert.equal(calls, 3);
});

for (const eventFailure of [false, true]) test(`plan limit during ${eventFailure ? "stream" : "HTTP admission"} stops without fallback, retry or cache`, async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const options = { env, funding: funding(), authorize: async () => "allowed" as const, fetchImpl: async (_url: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    calls++; assert.equal(new Headers(init?.headers).get("authorization"), "Bearer synthetic-plan-secret");
    const error = { code: "subscription_sharing_usage_limit_exceeded", message: "private secret synthetic-plan-secret" };
    return eventFailure ? new Response(`data: ${JSON.stringify({ type: "response.failed", response: { status: "failed", error } })}\n\n`, { headers: { "content-type": "text/event-stream" } }) : Response.json({ error }, { status: 429 });
  } };
  for (let i = 0; i < 2; i++) {
    const reply = await (await handleJourney(request(), options)).json(); assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null); assert.equal(reply.failureCode, "provider");
    assert.equal(reply.providerFailure.code, "subscription_sharing_usage_limit_exceeded"); assert.match(reply.message, /usage limit/);
    assert.equal(calls, i + 1); assert.doesNotMatch(JSON.stringify(reply), /private|secret/);
  }
});

test("disabled, missing and expired plan choices never call developer fallback", async () => {
  journeyAiInternals.clearCache();
  for (const [configuration, chosen] of [[{ ...env, LIVING_DUNGEON_CHATGPT_PLAN_ENABLED: "false" }, funding()], [env, { kind: "chatgpt-plan" as const, connection: null }], [env, funding({ expiresAt: 0 })]] as const) {
    const reply = await (await handleJourney(request(), { env: configuration, funding: chosen, authorize: async () => "allowed", fetchImpl: async () => { throw new Error("no inference permitted"); } })).json();
    assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null);
  }
});

test("player bodies cannot choose funding, inject OAuth tokens or bypass server connection selection", async () => {
  for (const extra of [{ funding: funding() }, { accessToken: "synthetic-injected-token" }, { model: "synthetic-account-model" }]) {
    const response = await handleJourney(request(extra), { env, authorize: async () => "allowed", fetchImpl: async () => { throw new Error("invalid player input must not call inference"); } });
    assert.equal(response.status, 400);
  }
});

test("exact rules still use authorization and make no provider call in a valid plan session", async () => {
  let authorizations = 0; journeyAiInternals.clearCache();
  const response = await handleJourney(request({}, "Wait one turn."), { env, funding: funding(), authorize: async () => { authorizations++; return "allowed"; }, fetchImpl: async () => { throw new Error("rule must not call inference"); } });
  const reply = await response.json(); assert.equal(reply.source, "rules"); assert.equal(authorizations, 1); assert.equal(response.headers.get("X-Journey-Provider-Attempts"), "0");
});


test("plan allowance, temporary throttling and exhausted credits have distinct recovery advice", () => {
  assert.match(chatgptPlanFailureMessage("subscription_sharing_usage_limit_exceeded", 429), /usage settings/);
  for (const code of ["rate_limit_exceeded", "slow_down"]) {
    const message = chatgptPlanFailureMessage(code, 429);
    assert.match(message, /temporarily limited/); assert.doesNotMatch(message, /usage settings|reached a usage limit/);
  }
  const credit = chatgptPlanFailureMessage("credit_balance_exhausted", 429);
  assert.match(credit, /cannot fund/); assert.doesNotMatch(credit, /temporarily limited/);
});

test("cancellation after a complete streamed envelope prevents execution and cache insertion", async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = newCampaignSave(), controller = new AbortController();
  const fetchImpl: typeof fetch = async () => { calls++; return sse(envelope); };
  const options = { env, funding: funding(), authorize: async () => "allowed" as const, fetchImpl };
  const source = request({ save });
  const cancelledRequest = new Request(source, { signal: controller.signal });
  const cancelled = await (await handleJourney(cancelledRequest, { ...options, usage: () => controller.abort() })).json();
  assert.equal(cancelled.source, "unavailable"); assert.equal(cancelled.proposal, null); assert.equal(cancelled.failureCode, "timeout");
  assert.equal(cancelled.queuedActions, undefined); assert.equal(save.entries.length, 0);
  const next = await (await handleJourney(request({ save }), options)).json();
  assert.equal(next.source, "ai", JSON.stringify(next)); assert.equal(calls, 2);
});
