import { requestDeadline } from "./request-deadline";
import { improvisationHttpInternals } from "../../api/living-dungeon/shape/http.server";
import { authorizeLivingDungeonAi, type AiProviderCheck } from "../ai-rate-limit.server";

export const MAX_AUDIO_BYTES = 2_000_000;
export type TranscriptionDiagnostic = {
  event: "transcription_provider_error"; status: number; category: "audio" | "access" | "configuration" | "capacity" | "rate-limit" | "temporary" | "other" | "timeout" | "response";
  format: "mp4" | "webm" | "wav"; audioBytes: number; providerCode: string; providerParameter: string;
};
type Options = { env?: Record<string, string | undefined>; authorize?: AiProviderCheck; fetchImpl?: typeof fetch; timeoutMs?: number; bodyTimeoutMs?: number; diagnostic?: (value: TranscriptionDiagnostic) => void };
const PROVIDER_CODES = ["invalid_api_key", "model_not_found", "insufficient_quota", "credit_balance_exhausted", "organization_spend_limit_exceeded", "project_spend_limit_exceeded", "organization_usage_limit_exceeded", "rate_limit_exceeded", "slow_down", "server_is_overloaded", "invalid_audio", "invalid_audio_format", "audio_decode_error", "audio_too_short", "unsupported_format"] as const;
const CAPACITY_CODES = new Set(["insufficient_quota", "credit_balance_exhausted", "organization_spend_limit_exceeded", "project_spend_limit_exceeded", "organization_usage_limit_exceeded"]);
const AUDIO_CODES = new Set(["invalid_audio", "invalid_audio_format", "audio_decode_error", "audio_too_short"]);
const PROVIDER_PARAMS = ["file", "model", "prompt", "response_format", "language"] as const;
const CONFIGURATION_PARAMS = new Set<string>(PROVIDER_PARAMS.filter(param => param !== "file"));

/** Read success and error envelopes within the request deadline, always closing
 * their reader. A slow or oversized error cannot turn into an unbounded upload. */
async function providerBody(response: Response, signal: AbortSignal, maximumBytes: number, milliseconds?: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("empty provider response");
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  let expired = false;
  const timer = milliseconds === undefined ? undefined : setTimeout(() => { expired = true; cancel(); }, milliseconds);
  signal.addEventListener("abort", cancel, { once: true });
  if (signal.aborted) cancel();
  let payload = "", received = 0;
  const decoder = new TextDecoder();
  try {
    while (true) {
      if (signal.aborted || expired) throw new Error("provider response interrupted");
      const { value, done } = await reader.read();
      if (signal.aborted || expired) throw new Error("provider response interrupted");
      if (done) break;
      received += value.length;
      if (received > maximumBytes) throw new Error("oversized provider response");
      payload += decoder.decode(value, { stream: true });
    }
    return payload + decoder.decode();
  } finally { clearTimeout(timer); signal.removeEventListener("abort", cancel); cancel(); }
}

type ProviderError = { code: string; parameter: string };
async function providerError(response: Response, signal: AbortSignal): Promise<ProviderError> {
  try {
    const body = JSON.parse(await providerBody(response, signal, 8000, 1000)) as { error?: { code?: unknown; param?: unknown } };
    const code = typeof body?.error?.code === "string" && (PROVIDER_CODES as readonly string[]).includes(body.error.code) ? body.error.code : "other";
    const parameter = typeof body?.error?.param === "string" && (PROVIDER_PARAMS as readonly string[]).includes(body.error.param) ? body.error.param : "other";
    return { code, parameter };
  } catch {
    if (signal.aborted) throw new Error("provider response interrupted");
    return { code: "other", parameter: "other" };
  }
}

function classifyProviderError(status: number, detail: ProviderError): TranscriptionDiagnostic["category"] {
  if (status === 401 || status === 403 || detail.code === "invalid_api_key") return "access";
  if (status === 404 || detail.code === "model_not_found" || [400, 422].includes(status) && CONFIGURATION_PARAMS.has(detail.parameter)) return "configuration";
  if (status === 429 && CAPACITY_CODES.has(detail.code)) return "capacity";
  if (status === 429) return "rate-limit";
  if (status >= 500) return "temporary";
  if ([400, 422].includes(status) && (AUDIO_CODES.has(detail.code) || detail.code === "unsupported_format" && detail.parameter === "file")) return "audio";
  return "other";
}
function retrySeconds(response: Response) {
  const value = response.headers.get("retry-after"), numeric = value !== null && value.trim() ? Number(value) : NaN;
  return Number.isFinite(numeric) && numeric >= 0 ? Math.min(3600, Math.ceil(numeric)) : 60;
}
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const error = (message: string, status: number) => json({ message }, status);
export async function transcribe(request: Request, options: Options = {}): Promise<Response> {
  if (!improvisationHttpInternals.sameOrigin(request)) return error("Record from this Delveworn site.", 403);
  const mime = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
  const extension = ({ "audio/mp4": "mp4", "video/mp4": "mp4", "audio/webm": "webm", "video/webm": "webm", "audio/wav": "wav" } as Record<string,string>)[mime];
  if (!extension) return error("This recording format is not supported. You can type instead.", 415);
  if (Number(request.headers.get("content-length")) > MAX_AUDIO_BYTES) return error("That recording is too large. Try a shorter idea.", 413);
  const env = options.env ?? process.env;
  if (env.LIVING_DUNGEON_AI_ENABLED !== "true" || !env.OPENAI_API_KEY) return error("Dictation is unavailable. Your draft is safe; you can type instead.", 503);
  const deadline = requestDeadline(request.signal, options.timeoutMs ?? 25000);
  const reader = request.body?.getReader();
  if (!reader) { deadline.close(); return error("No recording received.", 400); }
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  deadline.signal.addEventListener("abort", cancel, { once: true });
  let bodyTimer: ReturnType<typeof setTimeout> | undefined;
  const state: { phase: "authorization" | "upload" | "provider" } = { phase: "authorization" };
  let uploadExpired = false, audioBytes = 0, providerStatus = 0, diagnosed = false;
  const diagnose = (category: TranscriptionDiagnostic["category"], code = "other", parameter = "other") => {
    if (diagnosed) return;
    diagnosed = true;
    const value: TranscriptionDiagnostic = { event: "transcription_provider_error", status: providerStatus, category, format: extension as TranscriptionDiagnostic["format"], audioBytes, providerCode: (PROVIDER_CODES as readonly string[]).includes(code) ? code : "other", providerParameter: (PROVIDER_PARAMS as readonly string[]).includes(parameter) ? parameter : "other" };
    try { if (options.diagnostic) options.diagnostic(value); else console.warn("Living Dungeon transcription", value); } catch { /* Diagnostics never decide whether a recording is accepted. */ }
  };
  try {
    return await deadline.run(async () => {
      const authorizationRequest = new Request(request.url, { headers: request.headers, signal: deadline.signal });
      const allowed = await authorizeLivingDungeonAi(authorizationRequest, "transcription", options.authorize);
      deadline.check();
      if (allowed.status === "limited") return json({ code: "rate_limited", retryAfterSeconds: allowed.limit === "address" ? 60 : 0,
        message: allowed.limit === "address" ? "Voice input needs a short pause. Retry this recording in a minute, or write your idea." : "Voice input has reached its current capacity. Retry this recording later, or write your idea." }, 429);
      if (allowed.status !== "allowed") return error("Voice input is unavailable. Retry this recording or write your idea.", 503);
      state.phase = "upload";
      bodyTimer = setTimeout(() => { uploadExpired = true; cancel(); }, options.bodyTimeoutMs ?? 10000);
    const chunks: Uint8Array[] = []; let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > MAX_AUDIO_BYTES) { cancel(); return error("That recording is too large. Try a shorter idea.", 413); }
      chunks.push(value);
    }
    if (uploadExpired || deadline.signal.aborted) return error("The recording upload was interrupted. Try again or type instead.", 408);
    const bytes = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const signature = new TextDecoder().decode(bytes.slice(0, 12));
    const valid = extension === "mp4" ? signature.slice(4, 8) === "ftyp" : extension === "wav" ? signature.startsWith("RIFF") && signature.slice(8) === "WAVE" : bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
    if (length < 64 || !valid) return error("The recording could not be read. Try again or type instead.", 400);
    clearTimeout(bodyTimer); audioBytes = length; state.phase = "provider"; deadline.check();
    const form = new FormData();
    form.set("file", new Blob([bytes], { type: mime }), `idea.${extension}`);
    form.set("model", env.LIVING_DUNGEON_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe");
    form.set("response_format", "json");
    form.set("prompt", "Living Dungeon character names: Tilly, Milo Wrongturn, Gary, Quartermaster Kevin, Echo.");
    const response = await (options.fetchImpl ?? fetch)("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: deadline.signal });
    providerStatus = response.status;
    if (deadline.signal.aborted) { void response.body?.cancel().catch(() => undefined); deadline.check(); }
    if (!response.ok) {
      const detail = await providerError(response, deadline.signal);
      deadline.check();
      const category = classifyProviderError(response.status, detail);
      diagnose(category, detail.code, detail.parameter);
      if (category === "audio") return json({ code: "invalid_recording", message: "This recording could not be decoded. Record a new short idea or type instead; your draft is safe." }, 422);
      if (category === "rate-limit") {
        const seconds = retrySeconds(response);
        const result = json({ code: "rate_limited", retryAfterSeconds: seconds, message: "Voice input is busy. Retry this recording after a short pause, or type instead; your draft is safe." }, 429);
        result.headers.set("Retry-After", String(seconds));
        return result;
      }
      if (category === "capacity") return json({ code: "transcription_capacity", message: "Voice input has reached its current capacity. Retry this recording later or type instead; your draft is safe." }, 503);
      if (category === "access" || category === "configuration") return json({ code: `transcription_${category}`, message: "Voice input needs a service repair. Your draft is safe; type instead for now." }, 503);
      return json({ code: "transcription_unavailable", message: "Voice input is unavailable right now. Retry this recording later or type instead; your draft is safe." }, 503);
    }
    const payload = await providerBody(response, deadline.signal, 16_000);
    const body = JSON.parse(payload) as { text?: unknown };
    if (deadline.signal.aborted) throw new Error("aborted");
    if (typeof body.text !== "string") return error("The recording could not be transcribed. Try again or type instead.", 422);
    if (!body.text.trim()) return json({ code: "no_speech", message: "No words were recognised. Try again or type instead." }, 422);
    if (body.text.length > 1000) return error("That idea is too long. Try a shorter recording; your existing draft is safe.", 422);
    return json({ text: body.text.trim() });
    });
  } catch {
    if (state.phase === "provider") diagnose(deadline.signal.aborted ? "timeout" : providerStatus === 200 ? "response" : "other");
    return error("Dictation was interrupted. Your draft is safe; try again or type instead.", state.phase === "upload" ? 408 : 502);
  }
  finally { clearTimeout(bodyTimer); deadline.signal.removeEventListener("abort", cancel); cancel(); deadline.close(); }
}
