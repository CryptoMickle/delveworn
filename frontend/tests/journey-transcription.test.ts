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

const privateProviderText = "private-provider-payload test-key SECRET_ACCOUNT";
for (const example of [
  { status:401, code:"invalid_api_key", param:null, expected:503, publicCode:"transcription_access", category:"access" },
  { status:403, code:null, param:null, expected:503, publicCode:"transcription_access", category:"access" },
  { status:404, code:"model_not_found", param:"model", expected:503, publicCode:"transcription_configuration", category:"configuration" },
  { status:400, code:null, param:"model", expected:503, publicCode:"transcription_configuration", category:"configuration" },
  { status:400, code:null, param:"response_format", expected:503, publicCode:"transcription_configuration", category:"configuration" },
  { status:400, code:null, param:"file", expected:503, publicCode:"transcription_unavailable", category:"other" },
  { status:400, code:"invalid_request_error", param:"file", expected:503, publicCode:"transcription_unavailable", category:"other" },
  { status:400, code:"audio_decode_error", param:null, expected:422, publicCode:"invalid_recording", category:"audio" },
  { status:400, code:"unsupported_format", param:"file", expected:422, publicCode:"invalid_recording", category:"audio" },
  { status:400, code:"unsupported_format", param:null, expected:503, publicCode:"transcription_unavailable", category:"other" },
  { status:422, code:"unsupported_format", param:"response_format", expected:503, publicCode:"transcription_configuration", category:"configuration" },
  { status:400, code:"private-custom-error", param:"secret-field", expected:503, publicCode:"transcription_unavailable", category:"other" },
  { status:429, code:"insufficient_quota", param:null, expected:503, publicCode:"transcription_capacity", category:"capacity" },
  { status:429, code:"project_spend_limit_exceeded", param:null, expected:503, publicCode:"transcription_capacity", category:"capacity" },
  { status:429, code:"rate_limit_exceeded", param:null, expected:429, publicCode:"rate_limited", category:"rate-limit" },
  { status:503, code:"server_is_overloaded", param:null, expected:503, publicCode:"transcription_unavailable", category:"temporary" },
  { status:500, code:"invalid_audio", param:"file", expected:503, publicCode:"transcription_unavailable", category:"temporary" },
] as const) test(`upstream ${example.status}/${example.code ?? example.param ?? "unknown"} has safe actionable transcription recovery`,async()=>{
  let calls=0;const diagnostics:unknown[]=[];
  const response=await transcribe(request(),{env,authorize:allowed,diagnostic:value=>diagnostics.push(value),fetchImpl:async()=>{
    calls++;return Response.json({error:{code:example.code,param:example.param,message:privateProviderText,type:privateProviderText},private:privateProviderText},{status:example.status,headers:{"Retry-After":"12.5","x-secret":privateProviderText}});
  }});
  assert.equal(response.status,example.expected);const result=await response.json();assert.equal(result.code,example.publicCode);assert.equal(calls,1);
  assert.deepEqual(diagnostics,[{event:"transcription_provider_error",status:example.status,category:example.category,format:"wav",audioBytes:96,providerCode:example.code && !["private-custom-error","invalid_request_error"].includes(example.code)?example.code:"other",providerParameter:example.param && example.param!=="secret-field"?example.param:"other"}]);
  assert.doesNotMatch(JSON.stringify({result,diagnostics,headers:[...response.headers]}),/private|test-key|SECRET_ACCOUNT|secret-field/);
  if(example.expected===429){assert.equal(result.retryAfterSeconds,13);assert.equal(response.headers.get("Retry-After"),"13");}
  else {assert.equal(result.retryAfterSeconds,undefined);assert.equal(response.headers.get("Retry-After"),null);}
});

test("provider retry delays are bounded, explicit and never cause automatic resending",async()=>{
  for(const [header,seconds] of [["999999",3600],["0",0],["-1",60],["secret",60],["",60],[null,60]] as const){
    let calls=0;
    const response=await transcribe(request(),{env,authorize:allowed,diagnostic:()=>undefined,fetchImpl:async()=>{calls++;return Response.json({error:{code:"rate_limit_exceeded"}},{status:429,headers:header===null?{}:{"Retry-After":header}});}});
    assert.equal(response.status,429);assert.equal((await response.json()).retryAfterSeconds,seconds);assert.equal(calls,1);
  }
});

test("malformed and oversized provider errors close their streams and expose no untrusted body",async()=>{
  for(const payload of [privateProviderText,privateProviderText.repeat(1000)]) {
    let cancelled=false;const diagnostics:unknown[]=[];
    const response=await transcribe(request(),{env,authorize:allowed,diagnostic:value=>diagnostics.push(value),fetchImpl:async()=>new Response(new ReadableStream<Uint8Array>({start(controller){controller.enqueue(new TextEncoder().encode(payload));if(payload.length<8000)controller.close();},cancel(){cancelled=true;}}),{status:401})});
    const result=await response.json();assert.equal(response.status,503);assert.equal(result.code,"transcription_access");assert.doesNotMatch(JSON.stringify({result,diagnostics}),/private|test-key|SECRET_ACCOUNT/);
    if(payload.length>8000)assert.equal(cancelled,true);
  }
});

test("a stalled provider error is cancelled within the same deadline and cannot leak or resend",async()=>{
  let cancelled=false,calls=0;const diagnostics:unknown[]=[];
  const response=await transcribe(request(),{env,authorize:allowed,timeoutMs:20,diagnostic:value=>diagnostics.push(value),fetchImpl:async()=>{
    calls++;return new Response(new ReadableStream<Uint8Array>({start(controller){controller.enqueue(new TextEncoder().encode('{"error":{"message":"SECRET'));},cancel(){cancelled=true;}}),{status:503});
  }});
  assert.equal(response.status,502);assert.equal(cancelled,true);assert.equal(calls,1);assert.doesNotMatch(await response.text(),/SECRET/);
  assert.deepEqual(diagnostics,[{event:"transcription_provider_error",status:503,category:"timeout",format:"wav",audioBytes:96,providerCode:"other",providerParameter:"other"}]);
});

test("cancelling while reading a provider error closes it and rejects its late completion",async()=>{
  const controller=new AbortController();let cancelled=false,started!:()=>void;const ready=new Promise<void>(resolve=>{started=resolve;});
  const pending=transcribe(new Request(request(),{signal:controller.signal}),{env,authorize:allowed,diagnostic:()=>undefined,fetchImpl:async()=>new Response(new ReadableStream<Uint8Array>({start(stream){stream.enqueue(new TextEncoder().encode('{"error":'));started();},cancel(){cancelled=true;}}),{status:429})});
  await ready;controller.abort();const response=await pending;assert.equal(response.status,502);assert.equal(cancelled,true);assert.match((await response.json()).message,/interrupted/);
});

test("default operational logging and a failing diagnostic hook never expose upstream content",async()=>{
  const seen:unknown[]=[];const original=console.warn;console.warn=(...values)=>seen.push(values);
  try {
    const response=await transcribe(request(),{env,authorize:allowed,fetchImpl:async()=>Response.json({error:{code:"invalid_api_key",message:privateProviderText}},{status:401})});
    assert.equal(response.status,503);assert.equal(seen.length,1);assert.doesNotMatch(JSON.stringify(seen),/private|test-key|SECRET_ACCOUNT/);assert.match(JSON.stringify(seen),/invalid_api_key/);
  } finally { console.warn=original; }
  const response=await transcribe(request(),{env,authorize:allowed,diagnostic:()=>{throw new Error(privateProviderText);},fetchImpl:async()=>Response.json({error:{code:"invalid_audio",param:"file",message:privateProviderText}},{status:400})});
  assert.equal(response.status,422);assert.doesNotMatch(await response.text(),/private|SECRET_ACCOUNT/);
});
