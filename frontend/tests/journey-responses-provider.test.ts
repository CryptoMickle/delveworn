import assert from "node:assert/strict";
import test from "node:test";
import { requestResponses, readResponses, ResponsesProviderError, isResponsesProviderError, reusableResponsesPrefix } from "../app/living-dungeon/journey/responses-provider.server";

const freshSignal = () => new AbortController().signal;
const envelope = { id: "resp_fixture", object: "response", status: "completed", output: [{ type: "message", status: "completed", content: [{ type: "output_text", text: '{"intent":"Ask Gary for the key."}' }] }], usage: { input_tokens: 12, output_tokens: 8 } };
const event = (type: string, detail: Record<string, unknown> = {}, newline = "\n") => `event: ${type}${newline}data: ${JSON.stringify({ type, ...detail })}${newline}${newline}`;
const streamResponse = (text: string, width = 31) => {
  const bytes = new TextEncoder().encode(text);
  let offset = 0;
  return new Response(new ReadableStream<Uint8Array>({ pull(controller) { if (offset >= bytes.length) return controller.close(); controller.enqueue(bytes.slice(offset, offset += width)); } }), { headers: { "content-type": "text/event-stream; charset=utf-8" } });
};
const safeFailure = (code: string, status?: number) => (error: unknown) => {
  assert.ok(isResponsesProviderError(error));
  assert.equal(error.code, code);
  if (status !== undefined) assert.equal(error.status, status);
  assert.doesNotMatch(JSON.stringify(error) + String(error), /SECRET|private-provider|sensitive-token/);
  return true;
};

test("API-key transport preserves the existing body and completed JSON envelope", async () => {
  const body = { model: "existing-model", input: "existing string input", store: false, max_output_tokens: 2200, temperature: 0.2, previous_response_id: "old-response" };
  let calls = 0;
  const response = await requestResponses({ credential: { kind: "api-key", token: "sensitive-token" }, body, signal: freshSignal(), fetchImpl: async (url, options) => {
    calls++;
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(options?.method, "POST");
    assert.equal(options?.redirect, "error");
    assert.deepEqual(options?.headers, { authorization: "Bearer sensitive-token", "content-type": "application/json" });
    assert.deepEqual(JSON.parse(String(options?.body)), body);
    return Response.json(envelope);
  } });
  assert.deepEqual(await readResponses(response, "api-key", freshSignal()), envelope);
  assert.equal(calls, 1);
  assert.deepEqual(await readResponses(Response.json({ error: { code: "invalid_api_key" } }, { status: 401 }), "api-key", freshSignal()), { error: { code: "invalid_api_key" } });
});

test("plan transport uses only the public route, required HTTP fields and full explicit input", async () => {
  const forbidden = ["background", "conversation", "max_output_tokens", "max_tool_calls", "metadata", "moderation", "multi_agent", "prompt", "prompt_cache_retention", "safety_identifier", "temperature", "top_logprobs", "top_p", "truncation", "user", "previous_response_id"];
  const input = [{ role: "user", content: [{ type: "input_text", text: "Free Milo, then leave with him." }] }];
  const body = { model: "approved-model", input, instructions: "existing game rules", reasoning: { effort: "low" }, text: { format: { type: "json_schema", strict: true } }, store: true, stream: false, ...Object.fromEntries(forbidden.map(key => [key, "private-config"])) };
  const original = structuredClone(body);
  await requestResponses({ credential: { kind: "chatgpt-plan", token: "sensitive-token" }, body, signal: freshSignal(), fetchImpl: async (url, options) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    const sent = JSON.parse(String(options?.body));
    assert.equal(sent.store, false); assert.equal(sent.stream, true);
    assert.deepEqual(sent.input, input); assert.deepEqual(sent.text, body.text);
    assert.equal(sent.instructions, body.instructions); assert.deepEqual(sent.reasoning, body.reasoning);
    for (const field of forbidden) assert.equal(field in sent, false);
    return streamResponse(event("response.completed", { response: envelope }));
  } });
  assert.deepEqual(body, original);
});

test("invalid plan input and missing credentials stop before any provider request", async () => {
  let calls = 0;
  const fetchImpl: typeof fetch = async () => { calls++; return Response.json(envelope); };
  for (const input of ["not an array", undefined, {}]) {
    await assert.rejects(requestResponses({ credential: { kind: "chatgpt-plan", token: "sensitive-token" }, body: { input }, signal: freshSignal(), fetchImpl }), safeFailure("subscription_sharing_unsupported_capability", 400));
  }
  await assert.rejects(requestResponses({ credential: { kind: "api-key", token: " " }, body: {}, signal: freshSignal(), fetchImpl }), safeFailure("provider_unavailable", 401));
  assert.equal(calls, 0);
});

test("request cancellation prevents calls and closes a late response even when fetch ignores abort", async () => {
  const already = new AbortController(); already.abort(); let calls = 0;
  await assert.rejects(requestResponses({ credential: { kind: "api-key", token: "sensitive-token" }, body: {}, signal: already.signal, fetchImpl: async () => { calls++; return Response.json(envelope); } }), safeFailure("aborted"));
  assert.equal(calls, 0);
  const controller = new AbortController(); let resolve!: (response: Response) => void, cancelled = false;
  const pending = requestResponses({ credential: { kind: "chatgpt-plan", token: "sensitive-token" }, body: { input: [] }, signal: controller.signal, fetchImpl: () => new Promise<Response>(done => { resolve = done; }) });
  controller.abort(); await assert.rejects(pending, safeFailure("aborted"));
  resolve(new Response(new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } })));
  await new Promise<void>(done => setImmediate(done)); assert.equal(cancelled, true);
});

test("network failures expose neither provider text nor the credential", async () => {
  await assert.rejects(requestResponses({ credential: { kind: "chatgpt-plan", token: "sensitive-token" }, body: { input: [] }, signal: freshSignal(), fetchImpl: async () => { throw new Error("private-provider SECRET sensitive-token"); } }), safeFailure("provider_unavailable"));
});

test("SSE split UTF-8, CRLF, multiline data and comments return only the completed envelope", async () => {
  const complete = { ...envelope, output: [{ type: "message", status: "completed", content: [{ type: "output_text", text: "Tilly’s idea: 🧚" }] }] };
  const payload = JSON.stringify({ type: "response.completed", response: complete });
  const split = payload.indexOf(',"response"');
  const text = ': keepalive\r\n\r\n' + event("response.output_text.delta", { delta: 'not the executed result' }, "\r\n") +
    `event: response.completed\r\ndata: ${payload.slice(0, split + 1)}\r\ndata: ${payload.slice(split + 1)}\r\n\r\n`;
  assert.deepEqual(await readResponses(streamResponse(text, 1), "chatgpt-plan", freshSignal()), complete);
  assert.deepEqual(await readResponses(streamResponse(event("response.completed", { response: envelope }, "\r"), 1), "chatgpt-plan", freshSignal()), envelope);
});

test("partial text cannot resolve the request before completion, and successful completion closes the stream", async () => {
  let stream!: ReadableStreamDefaultController<Uint8Array>, cancelled = false, resolved = false;
  const response = new Response(new ReadableStream<Uint8Array>({ start(controller) { stream = controller; controller.enqueue(new TextEncoder().encode(event("response.output_text.delta", { delta: JSON.stringify(envelope) }))); }, cancel() { cancelled = true; } }), { headers: { "content-type": "text/event-stream" } });
  const pending = readResponses(response, "chatgpt-plan", freshSignal()).then(value => { resolved = true; return value; });
  await new Promise<void>(done => setImmediate(done)); assert.equal(resolved, false);
  stream.enqueue(new TextEncoder().encode(event("response.completed", { response: envelope })));
  assert.deepEqual(await pending, envelope); assert.equal(cancelled, true);
});

for (const type of ["error", "response.failed"]) test(`${type} after partial output retains only the safe subscription failure`, async () => {
  const detail = { code: "subscription_sharing_usage_limit_exceeded", message: "private-provider SECRET sensitive-token" };
  const failure = type === "error" ? { error: detail } : { response: { status: "failed", error: detail } };
  const text = event("response.output_text.delta", { delta: "{\"intent\":\"Free Milo\"}" }) + event(type, failure);
  await assert.rejects(readResponses(streamResponse(text), "chatgpt-plan", freshSignal()), safeFailure("subscription_sharing_usage_limit_exceeded", 429));
});

test("plan admission errors preserve HTTP status and allowlisted account/permission codes only", async () => {
  const cases = [
    [403, "subscription_sharing_user_not_eligible"], [429, "subscription_sharing_usage_limit_exceeded"],
    [503, "subscription_sharing_usage_unavailable"], [400, "subscription_sharing_unsupported_capability"],
    [403, "subscription_sharing_route_not_supported"], [401, "subscription_sharing_invalid_user"],
    [503, "subscription_sharing_user_unavailable"], [403, "chatpass_v2_scope_not_authorized"],
    [403, "chatpass_v2_invalid_authorization_context"],
  ] as const;
  for (const [status, code] of cases) {
    await assert.rejects(readResponses(Response.json({ error: { code, message: "private-provider SECRET sensitive-token", param: "private-param" } }, { status }), "chatgpt-plan", freshSignal()), safeFailure(code, status));
  }
  for (const detail of [{ detail: "private-provider SECRET sensitive-token" }, { error: { code: "SECRET_account_error", message: "private-provider" } }]) {
    await assert.rejects(readResponses(Response.json(detail, { status: 403 }), "chatgpt-plan", freshSignal()), safeFailure("provider_unavailable", 403));
  }
});

test("unknown streamed errors, malformed admission bodies and provider failures cannot leak upstream content", async () => {
  await assert.rejects(readResponses(streamResponse(event("error", { code: "SECRET_custom_error", message: "private-provider sensitive-token" })), "chatgpt-plan", freshSignal()), safeFailure("provider_unavailable", 503));
  await assert.rejects(readResponses(new Response("private-provider SECRET", { status: 503 }), "chatgpt-plan", freshSignal()), safeFailure("provider_unavailable", 503));
});

test("incomplete, truncated and internally unfinished envelopes never become an executed result", async () => {
  const variants = [
    event("response.output_text.delta", { delta: "complete-looking text" }),
    event("response.incomplete", { response: { status: "incomplete", output: envelope.output } }),
    event("response.completed", { response: { ...envelope, status: "incomplete" } }),
    event("response.completed", { response: { status: "completed" } }),
    event("response.completed", { response: { ...envelope, error: { code: "private-error" } } }),
    event("response.completed", { response: { ...envelope, incomplete_details: { reason: "max_output_tokens" } } }),
    event("response.completed", { response: { ...envelope, output: [{ type: "message", status: "in_progress" }] } }),
    event("response.completed", { response: envelope }).trimEnd(),
    "data: [DONE]\n\n",
  ];
  for (const text of variants) await assert.rejects(readResponses(streamResponse(text), "chatgpt-plan", freshSignal()), safeFailure("incomplete_response", 200));
});

test("malformed SSE JSON, mismatched event names, invalid UTF-8 and non-SSE success bodies are rejected", async () => {
  for (const text of ['event: response.completed\ndata: {SECRET}\n\n', 'event: response.completed\ndata: {"type":"response.output_text.delta","delta":"SECRET"}\n\n']) {
    await assert.rejects(readResponses(streamResponse(text), "chatgpt-plan", freshSignal()), safeFailure("malformed_response", 200));
  }
  const invalid = new Response(new Uint8Array([0xc3]), { headers: { "content-type": "text/event-stream" } });
  await assert.rejects(readResponses(invalid, "chatgpt-plan", freshSignal()), safeFailure("malformed_response", 200));
  await assert.rejects(readResponses(Response.json(envelope), "chatgpt-plan", freshSignal()), safeFailure("malformed_response", 200));
});

test("oversized JSON envelopes, SSE events and cumulative SSE traffic are bounded and cancelled", async () => {
  const cases = [
    ["api-key", JSON.stringify({ output_text: "x".repeat(512_000) })],
    ["chatgpt-plan", event("response.output_text.delta", { delta: "x".repeat(512_000) })],
    ["chatgpt-plan", event("response.output_text.delta", { delta: "x".repeat(1000) }).repeat(600)],
  ] as const;
  for (const [kind, text] of cases) {
    let cancelled = false; const bytes = new TextEncoder().encode(text); let offset = 0;
    const response = new Response(new ReadableStream<Uint8Array>({ pull(controller) { if (offset >= bytes.length) return; controller.enqueue(bytes.slice(offset, offset += 1024)); }, cancel() { cancelled = true; } }), { headers: { "content-type": kind === "chatgpt-plan" ? "text/event-stream" : "application/json" } });
    await assert.rejects(readResponses(response, kind, freshSignal()), safeFailure("response_too_large", 200));
    assert.equal(cancelled, true);
  }
});

test("abort closes stalled JSON, stalled SSE and stalled plan admission errors without accepting partial output", async () => {
  for (const [kind, status, prefix] of [["api-key", 200, '{"output":'], ["chatgpt-plan", 200, event("response.output_text.delta", { delta: "SECRET" })], ["chatgpt-plan", 429, '{"error":']] as const) {
    const controller = new AbortController(); let cancelled = false;
    const response = new Response(new ReadableStream<Uint8Array>({ start(stream) { stream.enqueue(new TextEncoder().encode(prefix)); }, cancel() { cancelled = true; } }), { status, headers: { "content-type": kind === "chatgpt-plan" && status === 200 ? "text/event-stream" : "application/json" } });
    const pending = readResponses(response, kind, controller.signal);
    await new Promise<void>(done => setImmediate(done)); controller.abort();
    await assert.rejects(pending, safeFailure("aborted")); assert.equal(cancelled, true);
  }
});

test("already cancelled reads close both funding paths immediately", async () => {
  for (const kind of ["api-key", "chatgpt-plan"] as const) {
    const controller = new AbortController(); controller.abort(); let cancelled = false;
    const response = new Response(new ReadableStream<Uint8Array>({ cancel() { cancelled = true; } }));
    await assert.rejects(readResponses(response, kind, controller.signal), safeFailure("aborted")); assert.equal(cancelled, true);
  }
});

test("malformed API-key JSON retains safe bounded failure handling", async () => {
  await assert.rejects(readResponses(new Response('{"SECRET":'), "api-key", freshSignal()), safeFailure("malformed_response", 200));
  assert.equal(isResponsesProviderError(new Error("not a provider error")), false);
  assert.equal(new ResponsesProviderError("incomplete_response").status, null);
});


test("modern API-key requests cache only verbatim instructions before changing user/world data", async () => {
  const instructions = "Interpret the player's creative intent under the checked game rules. ".repeat(100);
  const base = { model: "gpt-5.6-terra", store: false, instructions,
    reasoning: { effort: "low" }, text: { verbosity: "low", format: { type: "json_schema", strict: true, schema: { type: "object" } } }, max_output_tokens: 2200 };
  const captures: Record<string, unknown>[] = [];
  const worlds = [{ room: 0, turn: 3, key: "gary", milo: "chained" }, { room: 0, turn: 4, key: "player", milo: "chained" }];
  for (const [index, world] of worlds.entries()) {
    const input = [{ role: "user", content: [{ type: "input_text", text: JSON.stringify({ playerAttempt: index ? "Free Milo with my key." : "Take the key from Gary.", world }) }] }];
    const body = { ...base, input }, before = structuredClone(body);
    const response = await requestResponses({ credential: { kind: "api-key", token: "sensitive-token" }, body, signal: freshSignal(), fetchImpl: async (_url, options) => {
      const sent = JSON.parse(String(options?.body)); captures.push(sent);
      assert.equal(sent.instructions, undefined);
      assert.deepEqual(sent.prompt_cache_options, { mode: "explicit" });
      assert.deepEqual(sent.input[0], { role: "developer", content: [{ type: "input_text", text: instructions, prompt_cache_breakpoint: { mode: "explicit" } }] });
      assert.deepEqual(sent.input.slice(1), input);
      assert.equal(sent.input[1].content[0].prompt_cache_breakpoint, undefined);
      assert.deepEqual(sent.text, body.text); assert.deepEqual(sent.reasoning, body.reasoning);
      assert.equal(sent.store, false); assert.equal(sent.max_output_tokens, 2200);
      assert.equal(sent.prewarm, undefined); assert.equal(sent.prompt_cache_options.prewarm, undefined);
      assert.doesNotMatch(JSON.stringify(sent), /sensitive-token/);
      return Response.json({ ...envelope, output_text: index ? "new current interpretation" : "first current interpretation" });
    } });
    assert.equal((await readResponses(response, "api-key", freshSignal()) as { output_text: string }).output_text, index ? "new current interpretation" : "first current interpretation");
    assert.deepEqual(body, before);
  }
  assert.deepEqual((captures[0].input as unknown[])[0], (captures[1].input as unknown[])[0]);
  assert.notDeepEqual((captures[0].input as unknown[])[1], (captures[1].input as unknown[])[1]);
  assert.equal(captures.length, 2, "one provider request per new intent; no prewarming or cached proposal reuse");
});

test("explicit prefix support is limited to known model families and dated snapshots", () => {
  const original = { store: false, instructions: "Game rules", input: [{ role: "user", content: [{ type: "input_text", text: "My idea" }] }] };
  for (const model of ["gpt-5.6", "gpt-5.6-terra", "gpt-5.6-sol", "gpt-5.6-luna", "gpt-6-sol", "gpt-6-luna", "gpt-6-astra", "gpt-6.1-sol", "gpt-5.6-terra-2026-09-01", "gpt-6.1-sol-2026-10-01"]) {
    const body = { ...original, model }, prepared = reusableResponsesPrefix(body);
    assert.notEqual(prepared, body); assert.deepEqual(prepared.prompt_cache_options, { mode: "explicit" });
  }
  for (const model of ["gpt-4.1", "gpt-5.5", "gpt-5.6-custom", "gpt-6-sol-custom", "gpt-6.1-sol-realtime", "ft:gpt-5.6-terra:custom", "synthetic-model", "gpt-7"] ) {
    const body = { ...original, model }; assert.equal(reusableResponsesPrefix(body), body, model);
  }
});

test("caller-owned cache policies, continuation and unsupported input shapes remain unchanged", () => {
  const original = { model: "gpt-5.6-terra", store: false, instructions: "Game rules", input: [{ role: "user", content: [{ type: "input_text", text: "My idea" }] }] };
  for (const override of [{ prompt_cache_options: { mode: "implicit" } }, { prompt_cache_retention: "24h" }, { previous_response_id: "resp_existing" }, { conversation: "existing" }, { prompt: { id: "saved-prompt" } }, { input: "plain text" }, { instructions: "" }, { store: true }]) {
    const body = { ...original, ...override }; assert.equal(reusableResponsesPrefix(body), body);
  }
});

test("plan funding retains instructions/input even for a modern cache-capable model", async () => {
  const input = [{ role: "user", content: [{ type: "input_text", text: "Help Milo" }] }];
  const body = { model: "gpt-5.6-terra", store: false, instructions: "Existing game rules", input };
  await requestResponses({ credential: { kind: "chatgpt-plan", token: "sensitive-token" }, body, signal: freshSignal(), fetchImpl: async (_url, options) => {
    const sent = JSON.parse(String(options?.body));
    assert.deepEqual(sent, { ...body, stream: true });
    return streamResponse(event("response.completed", { response: envelope }));
  } });
});

test("a cache-policy admission failure never creates a second paid request", async () => {
  let calls = 0;
  const response = await requestResponses({ credential: { kind: "api-key", token: "sensitive-token" }, body: { model: "gpt-5.6-terra", store: false, instructions: "Existing game rules", input: [{ role: "user", content: [{ type: "input_text", text: "Help Milo" }] }] }, signal: freshSignal(), fetchImpl: async () => {
    calls++; return Response.json({ error: { code: "invalid_request_error", message: "SECRET_private-provider" } }, { status: 400 });
  } });
  assert.equal(response.status, 400); assert.equal(calls, 1);
});
