import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import type { AiFunding } from "../app/living-dungeon/journey/ai-funding.server";
import { effect as e, proposal as p } from "./fixtures/journey";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "synthetic-developer-secret", LIVING_DUNGEON_CHATGPT_PLAN_ENABLED: "true", LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID: "synthetic-partner-client" };
const funding = (kind: "api-key" | "chatgpt-plan"): AiFunding => kind === "api-key" ? { kind: "developer-api" } : { kind: "chatgpt-plan", connection: {
  accountId: "synthetic-account", grantId: "synthetic-grant", clientId: env.LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID,
  accessToken: "synthetic-plan-secret", expiresAt: Date.now() + 300_000,
  scopes: ["resource.invoke", "chatgpt.tokens.use.direct"], model: "synthetic-model", availableModels: ["synthetic-model"],
} };
const text = "Ask Gary where the key is.";
const proposal = p([e({ kind: "say", target: "player", text: "Gary, where is the key?" }), e({ kind: "say", target: "gary", text: "On my belt. Persuade me to lend it." })]);
const compact = { ...proposal, firstAction: text, queuedActions: [], effects: proposal.effects.map(({ kind, target, text }) => ({ kind, target, text })) };
function request(save: ReturnType<typeof newCampaignSave>): Request {
  return new Request("https://delveworn.app/api/living-dungeon/journey", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json" }, body: JSON.stringify({ save, text, requestId: "synthetic-response-wrapper", sequenceContinuation: false }) });
}

for (const kind of ["api-key", "chatgpt-plan"] as const) test(`${kind} accepts a completed historical-size envelope above the former 128 KB bound after prompt compaction`, async t => {
  journeyAiInternals.clearCache(); let calls = 0, envelopeBytes = 0;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const response = await handleJourney(request(save), { env, funding: funding(kind), authorize: async () => "allowed", fetchImpl: async (_url, init) => {
    calls++; const sent = JSON.parse(String(init?.body));
    const envelope = { id: "resp_synthetic", object: "response", status: "completed", error: null, incomplete_details: null,
      instructions: providerInstructionsText(sent), text: sent.text, model: sent.model, reasoning: sent.reasoning,
      // Keep the historical transport-bound regression when current prompts
      // shrink. This is synthetic echoed metadata, never current input size.
      legacyReferencePadding: "Legacy reference material in a completed provider envelope. ".repeat(2200),
      output: [{ id: "rs_synthetic", type: "reasoning", summary: [{ type: "summary_text", text: "The guard's answer must reflect only the actual key, consent and ownership. ".repeat(75) }] },
        { id: "msg_synthetic", type: "message", status: "completed", role: "assistant", content: [{ type: "output_text", annotations: [], logprobs: [], text: JSON.stringify(compact) }] }],
      usage: { input_tokens: 100, output_tokens: 1600, total_tokens: 1700 }, tools: [], metadata: {}, store: false };
    const json = JSON.stringify(envelope, null, 2);
    envelopeBytes = new TextEncoder().encode(json).byteLength;
    assert.ok(envelopeBytes > 128_000, `Synthetic historical-size envelope: ${envelopeBytes} bytes`);
    assert.ok(envelopeBytes < 512_000);
    const eventJson = JSON.stringify({ type: "response.completed", response: envelope }, null, 2);
    const delivered = kind === "api-key" ? json : `event: response.completed\n${eventJson.split("\n").map(line => `data: ${line}`).join("\n")}\n\n`;
    const deliveredBytes = new TextEncoder().encode(delivered).byteLength;
    assert.ok(deliveredBytes > 128_000 && deliveredBytes < 512_000);
    t.diagnostic(`Synthetic historical-size envelope ${envelopeBytes} bytes; delivered ${deliveredBytes} bytes.`);
    return new Response(delivered, { headers: { "content-type": kind === "api-key" ? "application/json" : "text/event-stream" } });
  } });
  const reply = await response.json();
  assert.equal(reply.source, "ai", JSON.stringify(reply)); assert.deepEqual(reply.proposal, proposal);
  assert.equal(calls, 1); assert.equal(response.headers.get("X-Journey-Provider-Attempts"), "1");
  assert.equal(JSON.stringify(save), before); assert.equal(reply.providerResponseCode, undefined);
  assert.doesNotMatch(JSON.stringify(reply), /synthetic-(?:developer|plan)-secret|synthetic-account|summary_text|Legacy reference material/);
});

for (const kind of ["api-key", "chatgpt-plan"] as const) for (const code of ["malformed_response", "response_too_large"] as const) test(`${kind} exposes only ${code} without retries, save changes or upstream text`, async () => {
  journeyAiInternals.clearCache(); let calls = 0, cancelled = false;
  const save = newCampaignSave(), before = JSON.stringify(save);
  const response = await handleJourney(request(save), { env, funding: funding(kind), authorize: async () => "allowed", fetchImpl: async () => {
    calls++;
    if (code === "malformed_response") return new Response(kind === "api-key" ? '{"SECRET_private-provider":' : 'event: response.completed\ndata: {SECRET_private-provider}\n\n', { headers: { "content-type": kind === "api-key" ? "application/json" : "text/event-stream" } });
    const payload = kind === "api-key" ? JSON.stringify({ instructions: "SECRET_private-provider".repeat(24_000) }) : `event: response.output_text.delta\ndata: ${JSON.stringify({ type: "response.output_text.delta", delta: "SECRET_private-provider".repeat(24_000) })}\n\n`;
    const bytes = new TextEncoder().encode(payload); let offset = 0;
    return new Response(new ReadableStream<Uint8Array>({ pull(controller) { if (offset >= bytes.length) return; controller.enqueue(bytes.slice(offset, offset += 8192)); }, cancel() { cancelled = true; } }), { headers: { "content-type": kind === "api-key" ? "application/json" : "text/event-stream" } });
  } });
  const reply = await response.json();
  assert.equal(reply.source, "unavailable"); assert.equal(reply.proposal, null); assert.equal(reply.failureCode, "format");
  assert.equal(reply.providerResponseCode, code); assert.deepEqual(reply.validationIssues, ["provider-json"]);
  assert.equal(calls, 1); assert.equal(response.headers.get("X-Journey-Provider-Attempts"), "1");
  assert.equal(JSON.stringify(save), before);
  if (code === "response_too_large") assert.equal(cancelled, true);
  assert.doesNotMatch(JSON.stringify(reply), /SECRET|private-provider|synthetic-(?:developer|plan)-secret/);
});
