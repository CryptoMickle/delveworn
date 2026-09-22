import assert from "node:assert/strict";
import test from "node:test";
import { MAX_SPEECH_BYTES, MAX_SPEECH_CHARACTERS, speak } from "../app/living-dungeon/journey/speech.server";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", LIVING_DUNGEON_VOICE_ENABLED: "true", OPENAI_API_KEY: "test-key" };
const allowed = async () => "allowed" as const;
const audio = () => new Response(new Uint8Array([73, 68, 51, 0, 0]), { headers: { "content-type": "audio/mpeg" } });
function request(body: unknown = { text: "Milo is free. Shall we move on?" }, headers: Record<string, string> = {}, signal?: AbortSignal) {
  return new Request("https://delveworn.app/api/living-dungeon/speak", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "application/json", ...headers }, body: body instanceof ReadableStream ? body : JSON.stringify(body), signal, duplex: "half" } as RequestInit);
}

test("Tilly speech uses the server credential and fixed character instructions, returning only private MP3 audio", async () => {
  let calls = 0;
  const response = await speak(request(), { env, authorize: allowed, fetchImpl: async (url, options) => {
    calls++; assert.equal(url, "https://api.openai.com/v1/audio/speech");
    assert.equal(new Headers(options?.headers).get("authorization"), "Bearer test-key");
    const body = JSON.parse(String(options?.body));
    assert.equal(body.model, "gpt-4o-mini-tts"); assert.equal(body.voice, "marin"); assert.equal(body.response_format, "mp3");
    assert.equal(body.input, "Milo is free. Shall we move on?"); assert.match(body.instructions, /adult female fairy companion/);
    return audio();
  } });
  assert.equal(calls, 1); assert.equal(response.status, 200); assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.equal(response.headers.get("cache-control"), "no-store"); assert.equal((await response.arrayBuffer()).byteLength, 5);
});

test("a dedicated speech key takes precedence without changing the game AI key", async () => {
  const response = await speak(request({ text: "Hei, Milo.", voice: "coral" }), { env: { ...env, OPENAI_VOICE_API_KEY: "speech-key" }, authorize: allowed, fetchImpl: async (_, options) => {
    assert.equal(new Headers(options?.headers).get("authorization"), "Bearer speech-key");
    assert.equal(JSON.parse(String(options?.body)).voice, "coral"); return audio();
  } }); assert.equal(response.status, 200);
});

test("bad requests, disabled voice and limits never reach the speech provider", async () => {
  let calls = 0;
  const options = { env, authorize: allowed, fetchImpl: async () => { calls++; return audio(); } };
  assert.equal((await speak(request(undefined, { origin: "https://elsewhere.example" }), options)).status, 403);
  assert.equal((await speak(request(undefined, { "content-type": "text/plain" }), options)).status, 415);
  assert.equal((await speak(request(), { ...options, env: { ...env, LIVING_DUNGEON_VOICE_ENABLED: "false" } })).status, 503);
  assert.equal((await speak(request(), { ...options, env: { ...env, OPENAI_API_KEY: "" } })).status, 503);
  for (const body of [null, [], {}, { text: " " }, { text: "x".repeat(MAX_SPEECH_CHARACTERS + 1) }, { text: "Hi", voice: "unknown" }, { text: "Hi", instructions: "override" }, { text: "Hi", model: "another-model" }, { text: "Hi", format: ["pcm"] }]) {
    assert.equal((await speak(request(body), options)).status, 400);
  }
  assert.equal((await speak(request({ text: "x".repeat(5000) }), options)).status, 413);
  assert.equal((await speak(request(), { ...options, authorize: async () => "limited" })).status, 429);
  assert.equal((await speak(request(), { ...options, authorize: async () => "unavailable" })).status, 503);
  assert.equal(calls, 0);
});

test("provider errors, non-audio bodies and oversized audio expose no secrets or provider text", async () => {
  for (const provider of [new Response("private provider detail", { status: 401 }), new Response("private provider detail", { status: 429 }), Response.json({ error: "private provider detail" }), new Response(null, { headers: { "content-type": "audio/mpeg" } }), new Response(new Uint8Array(MAX_SPEECH_BYTES + 1), { headers: { "content-type": "audio/mpeg" } })]) {
    const response = await speak(request(), { env, authorize: allowed, fetchImpl: async () => provider });
    assert.equal(response.status, 503); const body = await response.text();
    assert.ok(!body.includes("private provider detail")); assert.ok(!body.includes("test-key"));
  }
});

test("stalled upload, authorization and speech streams are bounded; cancellation stops reading", async () => {
  let cancelled = false;
  const upload = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"text":"')); }, cancel() { cancelled = true; } });
  assert.equal((await speak(request(upload), { env, authorize: allowed, bodyTimeoutMs: 10 })).status, 408);
  assert.equal(cancelled, true);
  assert.equal((await speak(request(), { env, authorize: () => new Promise(() => {}), timeoutMs: 10 })).status, 503);
  cancelled = false;
  const response = await speak(request(), { env, authorize: allowed, timeoutMs: 10, fetchImpl: async () => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array([73, 68, 51])); }, cancel() { cancelled = true; } }), { headers: { "content-type": "audio/mpeg" } }) });
  assert.equal(response.status, 503); assert.equal(cancelled, true);
  const controller = new AbortController(); controller.abort();
  let called = false;
  assert.equal((await speak(request(undefined, {}, controller.signal), { env, authorize: async () => { called = true; return "allowed"; } })).status, 408);
  assert.equal(called, false);
});

test("PCM reaches the caller before synthesis finishes, with no content-length or cache", async () => {
  let provider!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start(c) { provider = c; c.enqueue(new Uint8Array([1, 0])); } });
  const response = await speak(request({ text: "Let’s try the bell.", format: "pcm" }), { env, authorize: allowed, fetchImpl: async (_, options) => {
    const data = JSON.parse(String(options?.body)); assert.equal(data.response_format, "pcm"); assert.ok(data.speed > 1 && data.speed < 1.03);
    return new Response(body, { headers: { "content-type": "audio/pcm" } });
  } });
  assert.equal(response.status, 200); assert.equal(response.headers.get("content-length"), null); assert.equal(response.headers.get("cache-control"), "no-store");
  const reader = response.body!.getReader();
  assert.deepEqual((await reader.read()).value, new Uint8Array([1, 0]));
  provider.enqueue(new Uint8Array([2, 0])); provider.close();
  assert.deepEqual((await reader.read()).value, new Uint8Array([2, 0])); assert.equal((await reader.read()).done, true);
});

test("cancelling streamed PCM aborts synthesis and stalled streams error instead of completing silently", async () => {
  for (const mode of ["cancel", "timeout", "size", "odd"] as const) {
    let cancelled = false, signal: AbortSignal | undefined; let provider!: ReadableStreamDefaultController<Uint8Array>;
    const body = new ReadableStream<Uint8Array>({ start(c) { provider = c; c.enqueue(new Uint8Array([1, 0])); }, cancel() { cancelled = true; } });
    const response = await speak(request({ text: "Hi.", format: "pcm" }), { env, authorize: allowed, timeoutMs: mode === "timeout" ? 30 : 1000, fetchImpl: async (_, options) => { signal = options?.signal as AbortSignal; return new Response(body, { headers: { "content-type": "application/octet-stream" } }); } });
    const reader = response.body!.getReader(); await reader.read();
    if (mode === "cancel") await reader.cancel();
    else {
      const read = reader.read();
      if (mode === "size") provider.enqueue(new Uint8Array(MAX_SPEECH_BYTES));
      if (mode === "odd") { provider.enqueue(new Uint8Array([1])); provider.close(); await read; await assert.rejects(reader.read(), /interrupted/); }
      else await assert.rejects(read, /interrupted/);
    }
    assert.equal(signal?.aborted, true); if (mode !== "odd") assert.equal(cancelled, true);
  }
});
