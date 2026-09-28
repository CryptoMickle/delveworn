import { awaitSpeech, openPcmSpeech } from "./speech-startup";
import { improvisationHttpInternals } from "../../api/living-dungeon/shape/http.server";
import { VOICE_SYNTHESIS_SPEED } from "./voice-audio";
import { authorizeLivingDungeonAi, type AiProviderCheck } from "../ai-rate-limit.server";

export const MAX_SPEECH_CHARACTERS = 600;
export const MAX_SPEECH_BYTES = 1_000_000;
const MAX_REQUEST_BYTES = 4_000;
const VOICES = ["marin", "coral", "shimmer"] as const;
const STYLE = "You are Tilly, an adult female fairy companion speaking privately to one trusted adventurer. Preserve Marin’s natural warmth, with a tiny mischievous smile and quick intelligence. Friendly and quietly witty, never smug or sarcastic. Varied but restrained conversational intonation, relaxed and inviting. Light rather than shrill; never childlike, squeaky, breathy or theatrical. Comfortable on a phone speaker with even volume. Brisk, connected phrasing with brief pauses within and between sentences. No dramatic hesitation, extra words, laughter or sound effects. Read exactly the supplied words in their language. Prioritize warmth over cuteness.";

type Options = {
  env?: Record<string, string | undefined>;
  authorize?: AiProviderCheck;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  bodyTimeoutMs?: number;
  startupTimeoutMs?: number;
};

class SpeechAuthorizationError extends Error { constructor(readonly response:Response){super("speech authorization");} }

class SpeechError extends Error {
  constructor(readonly code: string, readonly status: number, message: string) { super(message); }
}

function failed(code: string, status: number, message: string) {
  return Response.json({ code, message }, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

async function readBounded(body: ReadableStream<Uint8Array> | null, limit: number, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  if (!body) throw new Error("missing body");
  const reader = body.getReader();
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) {
      if (signal.aborted) throw new Error("aborted");
      const { value, done } = await reader.read();
      if (signal.aborted) throw new Error("aborted");
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw new SpeechError("too_large", 413, "That reply is too long to read aloud.");
      chunks.push(value);
    }
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return bytes;
  } finally { signal.removeEventListener("abort", cancel); cancel(); }
}

/** Generates audio only. This endpoint cannot change a plan or a saved expedition. */
export async function speak(request: Request, options: Options = {}): Promise<Response> {
  if (!improvisationHttpInternals.sameOrigin(request)) return failed("origin", 403, "Request Tilly’s voice from this Delveworn site.");
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return failed("content_type", 415, "Send a text reply to read aloud.");
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) return failed("too_large", 413, "That reply is too long to read aloud.");
  const env = options.env ?? process.env;
  const key = env.OPENAI_VOICE_API_KEY?.trim() || env.OPENAI_API_KEY?.trim();
  if (env.LIVING_DUNGEON_AI_ENABLED !== "true" || env.LIVING_DUNGEON_VOICE_ENABLED !== "true" || !key) return failed("voice_unavailable", 503, "Tilly’s voice is unavailable. You can still read her reply.");

  const started=performance.now();let checkpoint=started,stage="upload",attempts=0;
  const timings:Record<string,number>={};
  const mark=(next:string)=>{const now=performance.now();timings[stage]=(timings[stage]??0)+now-checkpoint;checkpoint=now;stage=next;};
  const measured=(response:Response)=>{const now=performance.now(),durations={...timings,[stage]:(timings[stage]??0)+now-checkpoint};
    response.headers.set("server-timing",Object.entries(durations).map(([name,ms])=>`voice_${name};dur=${ms.toFixed(1)}`).concat(`voice_response;dur=${(now-started).toFixed(1)}`).join(", "));
    response.headers.set("x-voice-phase",stage);response.headers.set("x-voice-attempts",String(attempts));return response;};
  const failure=(code:string,status:number,message:string)=>measured(failed(code,status,message));
  const controller = new AbortController();
  const abort = () => controller.abort();
  request.signal.addEventListener("abort", abort, { once: true });
  if (request.signal.aborted) abort();
  let timer = setTimeout(abort, options.bodyTimeoutMs ?? 2_000);
  let phase: "upload" | "speech" = "upload";
  let streaming = false;
  const cleanup = () => { clearTimeout(timer); request.signal.removeEventListener("abort", abort); controller.abort(); };
  try {
    const raw = await readBounded(request.body, MAX_REQUEST_BYTES, controller.signal);
    let body: unknown;
    try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return failure("invalid_body", 400, "Send a text reply to read aloud."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return failure("invalid_body", 400, "Send a text reply to read aloud.");
    const { text, voice = "marin", format = "mp3", ...extra } = body as Record<string, unknown>;
    if (typeof format !== "string" || !["mp3", "pcm"].includes(format) || Object.keys(extra).length || typeof text !== "string" || !text.trim() || text.length > MAX_SPEECH_CHARACTERS || typeof voice !== "string" || !(VOICES as readonly string[]).includes(voice)) return failure("invalid_body", 400, "Choose a supported voice and a short reply to read aloud.");

    clearTimeout(timer); phase = "speech";
    timer = setTimeout(abort, options.timeoutMs ?? 20_000);
    const authorize=async()=>{
      mark("authorization");
      const allowed=await awaitSpeech(authorizeLivingDungeonAi(request,"speech",options.authorize),controller.signal);
      if(allowed.status!=="allowed")throw new SpeechAuthorizationError(allowed.status==="limited"
        ? failure("rate_limited",429,allowed.limit==="address"?"Please wait a minute before using voice again. You can still read the reply.":"Tilly’s voice has reached its current capacity. You can still read the reply and write your next idea.")
        : failure("voice_unavailable",503,"Tilly’s voice is unavailable. You can still read her reply."));
    };
    await authorize();
    const connect=(signal:AbortSignal)=>(options.fetchImpl??fetch)("https://api.openai.com/v1/audio/speech",{
      method:"POST",signal,headers:{authorization:`Bearer ${key}`,"content-type":"application/json"},
      body:JSON.stringify({model:"gpt-4o-mini-tts",voice,input:text.trim(),instructions:STYLE,response_format:format,speed:format==="pcm"?VOICE_SYNTHESIS_SPEED:1})
    });
    let response:Response;
    if(format==="pcm")response=await openPcmSpeech(connect,controller.signal,{startupMs:options.startupTimeoutMs??8_000,authorizeRetry:authorize,onAttempt:()=>{attempts++;},onPhase:mark});
    else {attempts++;mark("headers");response=await awaitSpeech(connect(controller.signal),controller.signal,r=>{void r.body?.cancel().catch(()=>{});});}
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      return failure(response.status === 401 || response.status === 403 ? "voice_access_missing" : "voice_unavailable", 503, "Tilly’s voice is unavailable. You can still read her reply.");
    }
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (format === "pcm") {
      if (!["audio/pcm", "application/octet-stream"].includes(type ?? "") || !response.body) { void response.body?.cancel().catch(() => undefined); throw new Error("invalid audio type"); }
      const reader = response.body.getReader();
      const cancelReader = () => { void reader.cancel().catch(() => undefined); };
      controller.signal.addEventListener("abort", cancelReader, { once: true });
      let length = 0;
      const read = async () => {
        const part = await awaitSpeech(reader.read(), controller.signal);
        if (controller.signal.aborted) throw new Error("voice interrupted");
        length += part.value?.byteLength ?? 0;
        if (length > MAX_SPEECH_BYTES || part.done && length % 2 !== 0) throw new Error("invalid audio length");
        return part;
      };
      // Validate the first bytes before committing a successful audio response.
      let first;
      try {
        do { first = await read(); } while (!first.done && !first.value?.byteLength);
        if (first.done) throw new Error("empty audio");
      } catch (error) { cancelReader(); controller.signal.removeEventListener("abort", cancelReader); throw error; }
      const finish = () => { cancelReader(); controller.signal.removeEventListener("abort", cancelReader); cleanup(); };
      const stream = new ReadableStream<Uint8Array>({
        start(output) { output.enqueue(first.value!); },
        async pull(output) {
          try { const part = await read(); if (part.done) { output.close(); finish(); } else output.enqueue(part.value!); }
          catch { output.error(new Error("Tilly’s voice was interrupted. Her reply is still available to read.")); finish(); }
        },
        cancel() { finish(); },
      });
      streaming = true;mark("audio");
      return measured(new Response(stream, { headers: { "content-type": "audio/pcm", "cache-control": "no-store", "x-content-type-options": "nosniff", "x-audio-sample-rate": "24000", "x-accel-buffering": "no" } }));
    }
    if (type !== "audio/mpeg" && type !== "audio/mp3") { void response.body?.cancel().catch(() => undefined); throw new Error("invalid audio type"); }
    mark("audio");
    const audio = await readBounded(response.body, MAX_SPEECH_BYTES, controller.signal);
    if (!audio.length) throw new Error("empty audio");
    return measured(new Response(audio, { headers: {
      "content-type": "audio/mpeg", "content-length": String(audio.length),
      "cache-control": "no-store", "x-content-type-options": "nosniff",
    } }));
  } catch (error) {
    if(error instanceof SpeechAuthorizationError)return error.response;
    if (phase === "upload" && error instanceof SpeechError) return failure(error.code, error.status, error.message);
    return failure(controller.signal.aborted ? "voice_timeout" : "voice_unavailable", phase === "upload" ? (controller.signal.aborted ? 408 : 400) : 503, "The voice request was interrupted. You can still read Tilly’s reply.");
  } finally { if (!streaming) cleanup(); }
}
