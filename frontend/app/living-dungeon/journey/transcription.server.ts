import { requestDeadline } from "./request-deadline";
import { improvisationHttpInternals } from "../../api/living-dungeon/shape/http.server";
import { authorizeLivingDungeonAi, type AiProviderCheck } from "../ai-rate-limit.server";

export const MAX_AUDIO_BYTES = 2_000_000;
type Options = { env?: Record<string, string | undefined>; authorize?: AiProviderCheck; fetchImpl?: typeof fetch; timeoutMs?: number; bodyTimeoutMs?: number };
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
  let uploadExpired = false;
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
    clearTimeout(bodyTimer); state.phase = "provider"; deadline.check();
    const form = new FormData();
    form.set("file", new Blob([bytes], { type: mime }), `idea.${extension}`);
    form.set("model", env.LIVING_DUNGEON_TRANSCRIBE_MODEL ?? "gpt-4o-mini-transcribe");
    form.set("response_format", "json");
    form.set("prompt", "Living Dungeon character names: Tilly, Milo Wrongturn, Gary, Quartermaster Kevin, Echo.");
    const response = await (options.fetchImpl ?? fetch)("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { authorization: `Bearer ${env.OPENAI_API_KEY}` }, body: form, signal: deadline.signal });
    if (deadline.signal.aborted) { void response.body?.cancel().catch(() => undefined); deadline.check(); }
    if (!response.ok) return error("The recording could not be transcribed. Your draft is safe; try again or type instead.", 502);
    const replyReader = response.body?.getReader();
    if (!replyReader) throw new Error("empty response");
    const cancelReply = () => { void replyReader.cancel().catch(() => undefined); };
    deadline.signal.addEventListener("abort", cancelReply, { once: true });
    let payload = "", received = 0;
    const decoder = new TextDecoder();
    try {
      while (true) {
        const { value, done } = await replyReader.read();
        if (done) break;
        received += value.length;
        if (received > 16_000) throw new Error("oversized response");
        payload += decoder.decode(value, { stream: true });
      }
      payload += decoder.decode();
    } finally { deadline.signal.removeEventListener("abort", cancelReply); cancelReply(); }
    const body = JSON.parse(payload) as { text?: unknown };
    if (deadline.signal.aborted) throw new Error("aborted");
    if (typeof body.text !== "string") return error("The recording could not be transcribed. Try again or type instead.", 422);
    if (!body.text.trim()) return json({ code: "no_speech", message: "No words were recognised. Try again or type instead." }, 422);
    if (body.text.length > 1000) return error("That idea is too long. Try a shorter recording; your existing draft is safe.", 422);
    return json({ text: body.text.trim() });
    });
  } catch { return error("Dictation was interrupted. Your draft is safe; try again or type instead.", state.phase === "upload" ? 408 : 502); }
  finally { clearTimeout(bodyTimer); deadline.signal.removeEventListener("abort", cancel); cancel(); deadline.close(); }
}
