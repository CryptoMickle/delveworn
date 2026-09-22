import { improvisationHttpInternals } from "../../api/living-dungeon/shape/http.server";
import { getLivingDungeonAiAuthorizer, type AiProviderAuthorizer } from "../ai-rate-limit.server";

export const MAX_SPEECH_CHARACTERS = 600;
export const MAX_SPEECH_BYTES = 1_000_000;
const MAX_REQUEST_BYTES = 4_000;
const VOICES = ["marin", "coral", "shimmer"] as const;
const STYLE = "Speak as Tilly, an adult female fairy companion in a quiet fantasy adventure. Warm, gentle, clear and reassuring, with a small hint of playful wit. Natural conversational delivery at an unhurried but responsive pace. Light rather than shrill. Avoid breathiness, exaggerated acting, whispering, childlike delivery and artificial giggles. Keep volume and tone even. Use short natural pauses. Speak directly to one companion. Read the supplied words without adding anything. Use the language of the supplied text.";

type Options = {
  env?: Record<string, string | undefined>;
  authorize?: AiProviderAuthorizer;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  bodyTimeoutMs?: number;
};

class SpeechError extends Error {
  constructor(readonly code: string, readonly status: number, message: string) { super(message); }
}

function failed(code: string, status: number, message: string) {
  return Response.json({ code, message }, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
}

function waitFor<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("aborted"));
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error("aborted"));
    signal.addEventListener("abort", abort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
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

  const controller = new AbortController();
  const abort = () => controller.abort();
  request.signal.addEventListener("abort", abort, { once: true });
  if (request.signal.aborted) abort();
  let timer = setTimeout(abort, options.bodyTimeoutMs ?? 2_000);
  let phase: "upload" | "speech" = "upload";
  try {
    const raw = await readBounded(request.body, MAX_REQUEST_BYTES, controller.signal);
    let body: unknown;
    try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { return failed("invalid_body", 400, "Send a text reply to read aloud."); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return failed("invalid_body", 400, "Send a text reply to read aloud.");
    const { text, voice = "marin", ...extra } = body as Record<string, unknown>;
    if (Object.keys(extra).length || typeof text !== "string" || !text.trim() || text.length > MAX_SPEECH_CHARACTERS || typeof voice !== "string" || !(VOICES as readonly string[]).includes(voice)) return failed("invalid_body", 400, "Choose a supported voice and a short reply to read aloud.");

    clearTimeout(timer); phase = "speech";
    timer = setTimeout(abort, options.timeoutMs ?? 20_000);
    const allowed = await waitFor((options.authorize ?? getLivingDungeonAiAuthorizer())(request), controller.signal);
    if (allowed !== "allowed") return failed(allowed === "limited" ? "rate_limited" : "voice_unavailable", allowed === "limited" ? 429 : 503, allowed === "limited" ? "Please wait a minute before using voice again. You can still read the reply." : "Tilly’s voice is unavailable. You can still read her reply.");
    const response = await waitFor((options.fetchImpl ?? fetch)("https://api.openai.com/v1/audio/speech", {
      method: "POST", signal: controller.signal,
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: "gpt-4o-mini-tts", voice, input: text.trim(), instructions: STYLE, response_format: "mp3", speed: 1 }),
    }), controller.signal);
    if (!response.ok) {
      void response.body?.cancel().catch(() => undefined);
      return failed(response.status === 401 || response.status === 403 ? "voice_access_missing" : "voice_unavailable", 503, "Tilly’s voice is unavailable. You can still read her reply.");
    }
    const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
    if (type !== "audio/mpeg" && type !== "audio/mp3") { void response.body?.cancel().catch(() => undefined); throw new Error("invalid audio type"); }
    const audio = await readBounded(response.body, MAX_SPEECH_BYTES, controller.signal);
    if (!audio.length) throw new Error("empty audio");
    return new Response(audio, { headers: {
      "content-type": "audio/mpeg", "content-length": String(audio.length),
      "cache-control": "no-store", "x-content-type-options": "nosniff",
    } });
  } catch (error) {
    if (phase === "upload" && error instanceof SpeechError) return failed(error.code, error.status, error.message);
    return failed(controller.signal.aborted ? "voice_timeout" : "voice_unavailable", phase === "upload" ? (controller.signal.aborted ? 408 : 400) : 503, "The voice request was interrupted. You can still read Tilly’s reply.");
  } finally { clearTimeout(timer); request.signal.removeEventListener("abort", abort); controller.abort(); }
}
