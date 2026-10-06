/** Server-side Responses transport. Credentials never enter the game proposal or save. */
export type ResponsesCredential = { kind: "api-key" | "chatgpt-plan"; token: string };

const PROVIDER_CODES = [
  "subscription_sharing_user_not_eligible", "subscription_sharing_usage_limit_exceeded",
  "subscription_sharing_usage_unavailable", "subscription_sharing_unsupported_capability",
  "subscription_sharing_route_not_supported", "subscription_sharing_invalid_user",
  "subscription_sharing_user_unavailable", "chatpass_v2_scope_not_authorized",
  "chatpass_v2_invalid_authorization_context", "rate_limit_exceeded", "slow_down",
  "server_is_overloaded", "credit_balance_exhausted", "insufficient_quota",
  "organization_spend_limit_exceeded", "project_spend_limit_exceeded",
  "organization_usage_limit_exceeded", "invalid_api_key", "model_not_found",
  "context_length_exceeded", "invalid_json_schema",
] as const;
export type ResponsesFailureCode = typeof PROVIDER_CODES[number] | "aborted" | "malformed_response" |
  "incomplete_response" | "response_too_large" | "provider_unavailable";

/** Only fixed codes and HTTP status survive a provider failure; never raw messages. */
export class ResponsesProviderError extends Error {
  readonly code: ResponsesFailureCode;
  readonly status: number | null;
  constructor(code: ResponsesFailureCode, status: number | null = null) {
    super("The AI response could not be completed.");
    this.name = "ResponsesProviderError";
    this.code = code;
    this.status = status;
  }
}
export function isResponsesProviderError(value: unknown): value is ResponsesProviderError {
  return value instanceof ResponsesProviderError;
}

const ENDPOINT = "https://api.openai.com/v1/responses";
// Completed Responses envelopes may echo the full instructions and output schema.
// Bound that transport wrapper independently of the proposal validation limits.
const MAX_ENVELOPE_BYTES = 512_000;
const MAX_STREAM_BYTES = 512_000;
// Official HTTP preview exclusions; plan funding retains its independent contract.
const PLAN_UNSUPPORTED_FIELDS = [
  "background", "conversation", "max_output_tokens", "max_tool_calls", "metadata", "moderation",
  "multi_agent", "prompt", "prompt_cache_retention", "safety_identifier", "temperature",
  "top_logprobs", "top_p", "truncation", "user", "previous_response_id",
] as const;

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
function check(signal: AbortSignal) {
  if (signal.aborted) throw new ResponsesProviderError("aborted");
}
function abortable<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    // The underlying operation can finish late; attach handlers to avoid an unhandled rejection.
    void work.catch(() => undefined);
    return Promise.reject(new ResponsesProviderError("aborted"));
  }
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new ResponsesProviderError("aborted"));
    signal.addEventListener("abort", abort, { once: true });
    work.then(value => { if (signal.aborted) abort(); else resolve(value); }, error => {
      if (signal.aborted) abort(); else reject(error);
    }).finally(() => signal.removeEventListener("abort", abort));
  });
}

/** Explicit breakpoints are supported by these documented GPT-5.6+ families.
 * Do not infer capabilities from arbitrary/custom model names. Dated snapshots
 * of a known family retain the same request contract. */
const EXPLICIT_CACHE_MODEL = /^(?:gpt-5\.6(?:-(?:sol|terra|luna))?|gpt-6-(?:sol|luna|astra)|gpt-6\.1-sol)(?:-\d{4}-\d{2}-\d{2})?$/;

/** Cache only the developer prefix of a stateless API-key game request. Keep
 * every instruction verbatim and every current-world/user field after the
 * breakpoint. This reuses provider computation, never an earlier proposal.
 * Legacy/custom models, plan funding and caller-owned cache policies retain
 * their original transport contract. No prewarm or automatic paid retry. */
export function reusableResponsesPrefix(body: Record<string, unknown>): Record<string, unknown> {
  if (typeof body.model !== "string" || !EXPLICIT_CACHE_MODEL.test(body.model)
    || typeof body.instructions !== "string" || !body.instructions.trim()
    || !Array.isArray(body.input) || body.store !== false
    || ["prompt_cache_options", "prompt_cache_retention", "previous_response_id", "conversation", "prompt"].some(key => Object.hasOwn(body, key))) return body;
  const prepared = {
    ...body,
    input: [{ role: "developer", content: [{ type: "input_text", text: body.instructions,
      prompt_cache_breakpoint: { mode: "explicit" } }] }, ...body.input],
    prompt_cache_options: { mode: "explicit" },
  };
  delete (prepared as Record<string, unknown>).instructions;
  return prepared;
}

export async function requestResponses(options: {
  credential: ResponsesCredential; body: Record<string, unknown>; fetchImpl?: typeof fetch; signal: AbortSignal;
}): Promise<Response> {
  const { credential, body, signal } = options;
  check(signal);
  if (!credential.token.trim()) throw new ResponsesProviderError("provider_unavailable", 401);
  let requestBody = credential.kind === "api-key" ? reusableResponsesPrefix(body) : body;
  if (credential.kind === "chatgpt-plan") {
    if (!Array.isArray(body.input)) throw new ResponsesProviderError("subscription_sharing_unsupported_capability", 400);
    requestBody = { ...body, store: false, stream: true };
    for (const key of PLAN_UNSUPPORTED_FIELDS) delete requestBody[key];
  }
  try {
    const pending = (options.fetchImpl ?? fetch)(ENDPOINT, {
      method: "POST", signal, redirect: "error",
      headers: { authorization: `Bearer ${credential.token}`, "content-type": "application/json" },
      body: JSON.stringify(requestBody),
    }).then(response => {
      if (signal.aborted) {
        void response.body?.cancel().catch(() => undefined);
        throw new ResponsesProviderError("aborted");
      }
      return response;
    });
    return await abortable(pending, signal);
  } catch (error) {
    if (signal.aborted) throw new ResponsesProviderError("aborted");
    if (isResponsesProviderError(error)) throw error;
    throw new ResponsesProviderError("provider_unavailable");
  }
}

async function consume<T>(response: Response, signal: AbortSignal, work: (reader: ReadableStreamDefaultReader<Uint8Array>) => Promise<T>): Promise<T> {
  if (signal.aborted) {
    void response.body?.cancel().catch(() => undefined);
    check(signal);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new ResponsesProviderError("malformed_response", response.status);
  const cancel = () => { void reader.cancel().catch(() => undefined); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    check(signal);
    return await work(reader);
  } catch (error) {
    if (signal.aborted) throw new ResponsesProviderError("aborted");
    if (isResponsesProviderError(error)) throw error;
    throw new ResponsesProviderError("malformed_response", response.status);
  } finally {
    signal.removeEventListener("abort", cancel);
    cancel();
    try { reader.releaseLock(); } catch { /* A cancelled read can still be settling. */ }
  }
}
async function readJson(response: Response, signal: AbortSignal): Promise<unknown> {
  return consume(response, signal, async reader => {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let text = "", received = 0;
    while (true) {
      check(signal);
      const { value, done } = await abortable(reader.read(), signal);
      check(signal);
      if (done) break;
      received += value.byteLength;
      if (received > MAX_ENVELOPE_BYTES) throw new ResponsesProviderError("response_too_large", response.status);
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  });
}
function providerError(value: unknown, status?: number): ResponsesProviderError {
  const detail = record(value) && record(value.error) ? value.error : value;
  const code = record(detail) && typeof detail.code === "string" && (PROVIDER_CODES as readonly string[]).includes(detail.code)
    ? detail.code as typeof PROVIDER_CODES[number] : "provider_unavailable";
  const inferred = code === "subscription_sharing_usage_limit_exceeded" || code === "rate_limit_exceeded" || code === "slow_down" ? 429 :
    code === "subscription_sharing_invalid_user" || code === "invalid_api_key" ? 401 :
    ["subscription_sharing_user_not_eligible", "subscription_sharing_route_not_supported", "chatpass_v2_scope_not_authorized", "chatpass_v2_invalid_authorization_context"].includes(code) ? 403 :
    ["subscription_sharing_unsupported_capability", "context_length_exceeded", "invalid_json_schema"].includes(code) ? 400 : 503;
  return new ResponsesProviderError(code, status ?? inferred);
}

/** Accept only the terminal complete envelope, never partial text deltas. */
async function readPlanStream(response: Response, signal: AbortSignal): Promise<unknown> {
  if (response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "text/event-stream") {
    void response.body?.cancel().catch(() => undefined);
    throw new ResponsesProviderError("malformed_response", response.status);
  }
  return consume(response, signal, async reader => {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let received = 0, pending = "", event = "", data: string[] = [], eventBytes = 0;
    const dispatch = (): unknown | undefined => {
      if (!data.length) { event = ""; eventBytes = 0; return undefined; }
      const payload = data.join("\n");
      if (payload === "[DONE]") throw new ResponsesProviderError("incomplete_response", response.status);
      const body: unknown = JSON.parse(payload);
      if (!record(body) || typeof body.type !== "string" || event && event !== body.type) {
        throw new ResponsesProviderError("malformed_response", response.status);
      }
      const type = body.type;
      data = []; event = ""; eventBytes = 0;
      if (type === "error" || type === "response.failed") throw providerError(type === "response.failed" ? body.response : body);
      if (type === "response.incomplete") throw new ResponsesProviderError("incomplete_response", response.status);
      if (type !== "response.completed") return undefined;
      const envelope = body.response;
      if (!record(envelope) || envelope.status !== "completed" || !Array.isArray(envelope.output) ||
          envelope.error != null || envelope.incomplete_details != null ||
          envelope.output.some(item => !record(item) || typeof item.status === "string" && item.status !== "completed")) {
        throw new ResponsesProviderError("incomplete_response", response.status);
      }
      return envelope;
    };
    const line = (value: string): unknown | undefined => {
      if (!value) return dispatch();
      if (value.startsWith(":")) return undefined;
      const colon = value.indexOf(":");
      const field = colon < 0 ? value : value.slice(0, colon);
      const content = colon < 0 ? "" : value.slice(colon + 1).replace(/^ /, "");
      if (field === "event") event = content;
      if (field === "data") {
        eventBytes += new TextEncoder().encode(content).byteLength + 1;
        if (eventBytes > MAX_ENVELOPE_BYTES) throw new ResponsesProviderError("response_too_large", response.status);
        data.push(content);
      }
      return undefined;
    };
    while (true) {
      check(signal);
      const { value, done } = await abortable(reader.read(), signal);
      check(signal);
      if (done) {
        pending += decoder.decode();
        // A final CR is also a valid SSE line ending. EOF alone cannot dispatch data.
        if (pending.endsWith("\r")) {
          const completed = line(pending.slice(0, -1));
          if (completed !== undefined) { check(signal); return completed; }
        }
        throw new ResponsesProviderError("incomplete_response", response.status);
      }
      received += value.byteLength;
      if (received > MAX_STREAM_BYTES) throw new ResponsesProviderError("response_too_large", response.status);
      pending += decoder.decode(value, { stream: true });
      while (true) {
        const match = /\r\n|\n|\r/.exec(pending);
        if (!match || match[0] === "\r" && match.index === pending.length - 1) break;
        const current = pending.slice(0, match.index);
        pending = pending.slice(match.index + match[0].length);
        const completed = line(current);
        if (completed !== undefined) { check(signal); return completed; }
      }
      if (new TextEncoder().encode(pending).byteLength > MAX_ENVELOPE_BYTES) {
        throw new ResponsesProviderError("response_too_large", response.status);
      }
    }
  });
}

export async function readResponses(response: Response, kind: ResponsesCredential["kind"], signal: AbortSignal): Promise<unknown> {
  if (signal.aborted) { void response.body?.cancel().catch(() => undefined); check(signal); }
  if (kind === "api-key") return readJson(response, signal);
  if (!response.ok) {
    let body: unknown;
    try { body = await readJson(response, signal); } catch (error) {
      if (isResponsesProviderError(error) && error.code === "aborted") throw error;
      throw new ResponsesProviderError("provider_unavailable", response.status);
    }
    throw providerError(body, response.status);
  }
  return readPlanStream(response, signal);
}
