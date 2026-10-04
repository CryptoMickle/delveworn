import assert from "node:assert/strict";
import test from "node:test";
import { MAX_AUDIO_BYTES, transcribe } from "../app/living-dungeon/journey/transcription.server";
const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "test-key" };
const allowed = async () => "allowed" as const;
const wav = () => { const bytes = new Uint8Array(96); bytes.set(new TextEncoder().encode("RIFF0000WAVE")); return bytes; };
function request(body: BodyInit = wav(), headers: Record<string, string> = {}) {
  return new Request("https://delveworn.app/api/living-dungeon/transcribe", { method: "POST", headers: { origin: "https://delveworn.app", "content-type": "audio/wav", ...headers }, body, duplex: "half" } as RequestInit);
}
test("dictation forwards bounded audio with server credentials and returns only editable text", async () => {
  let calls = 0;
  const response = await transcribe(request(), { env, authorize: allowed, fetchImpl: async (url, options) => {
    calls++; assert.equal(url, "https://api.openai.com/v1/audio/transcriptions");
    const form = options!.body as FormData;
    assert.equal(form.get("model"), "gpt-4o-mini-transcribe");
    assert.match(String(form.get("prompt")), /Tilly, Milo Wrongturn, Gary/);
    const file = form.get("file") as File; assert.equal(file.name, "idea.wav"); assert.equal(file.type, "audio/wav"); assert.equal(file.size, 96);
    assert.deepEqual(options!.headers, { authorization: "Bearer test-key" });
    return Response.json({ text: "  Ask Gary to free Milo.  ", extra: "never returned" });
  } });
  assert.equal(response.status, 200); assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { text: "Ask Gary to free Milo." }); assert.equal(calls, 1);
});
test("cross-origin, disabled, unsupported, oversized and invalid recordings never call OpenAI", async () => {
  const fetchImpl = async () => { throw new Error("provider must not be called"); };
  const options = { env, authorize: allowed, fetchImpl };
  assert.equal((await transcribe(request(wav(), { origin: "https://untrusted.example" }), options)).status, 403);
  assert.equal((await transcribe(request(), { ...options, env: {} })).status, 503);
  assert.equal((await transcribe(request("not audio", { "content-type": "text/plain" }), options)).status, 415);
  assert.equal((await transcribe(request(wav(), { "content-length": String(MAX_AUDIO_BYTES + 1) }), options)).status, 413);
  assert.equal((await transcribe(request(new Uint8Array(MAX_AUDIO_BYTES + 1)), options)).status, 413);
  assert.equal((await transcribe(request(new Uint8Array(90)), options)).status, 400);
});
test("Safari MP4 and WebM recordings preserve the correct upload filename and type", async () => {
  for (const mime of ["audio/mp4", "audio/webm;codecs=opus"]) {
    const bytes = new Uint8Array(90);
    if (mime === "audio/mp4") bytes.set(new TextEncoder().encode("ftyp"), 4); else bytes.set([0x1a, 0x45, 0xdf, 0xa3]);
    const response = await transcribe(request(bytes, { "content-type": mime }), { env, authorize: allowed, fetchImpl: async (_, options) => {
      const file = (options!.body as FormData).get("file") as File;
      assert.equal(file.type, mime.split(";")[0]); assert.equal(file.name, mime === "audio/mp4" ? "idea.mp4" : "idea.webm");
      return Response.json({ text: "Hjelp Milo." });
    } }); assert.equal(response.status, 200);
  }
});
test("provider limits and errors expose no credentials or raw provider response", async () => {
  assert.equal((await transcribe(request(), { env, authorize: async () => "limited" })).status, 429);
  assert.equal((await transcribe(request(), { env, authorize: async () => "unavailable" })).status, 503);
  for (const reply of [new Response("secret-provider-body", { status: 401 }), Response.json({ text: "" }), Response.json({ text: "a".repeat(1001) }), Response.json({ text: "a".repeat(20_000) })]) {
    const response = await transcribe(request(), { env, authorize: allowed, fetchImpl: async () => reply });
    assert.ok(response.status >= 400); const body = await response.text(); assert.ok(!body.includes("secret-provider-body")); assert.ok(!body.includes("test-key"));
  }
});
test("stalled upload and stalled provider body both stop within their time budget", async () => {
  let cancelled = false;
  const body = new ReadableStream({ start(c) { c.enqueue(wav()); }, cancel() { cancelled = true; } });
  const result = await transcribe(request(body), { env, authorize: allowed, bodyTimeoutMs: 10 });
  assert.equal(result.status, 408); assert.equal(cancelled, true);
  const response = await transcribe(request(), { env, authorize: allowed, timeoutMs: 10, fetchImpl: async () => new Response(new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('{"text":"')); } })) });
  assert.equal(response.status, 502);
});


test("minute throttling and shared capacity have different recovery messages", async () => {
  const personal = await transcribe(request(),{env,authorize:async()=>({status:"limited",limit:"address"})});
  const personalBody = await personal.json(); assert.equal(personal.status,429); assert.equal(personalBody.retryAfterSeconds,60);
  const shared = await transcribe(request(),{env,authorize:async()=>({status:"limited",limit:"capacity"})});
  const sharedBody = await shared.json(); assert.equal(shared.status,429); assert.equal(sharedBody.retryAfterSeconds,0);
  assert.ok(!/minute/.test(sharedBody.message)); assert.match(sharedBody.message,/capacity/);
});


test("only a valid blank transcript returns the recoverable no_speech code", async () => {
  for (const text of ["", "  ", null, 0, undefined, "a".repeat(1001)]) {
    let calls = 0;
    const response = await transcribe(request(), { env, authorize: allowed, fetchImpl: async () => { calls++; return Response.json({ text }); } });
    assert.equal(response.status, 422);
    const body = await response.json();
    assert.equal(body.code, typeof text === "string" && !text.trim() ? "no_speech" : undefined);
    assert.equal(calls, 1);
  }
});
