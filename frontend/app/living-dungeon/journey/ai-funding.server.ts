import { createHash } from "node:crypto";
import type { ResponsesCredential } from "./responses-provider.server";

/** Trusted server session only. Never deserialize this from an action or save.
 * The future partner OAuth integration must verify identity and grants and
 * discover the selected account's models before constructing this record. */
export type ChatgptPlanConnection = Readonly<{
  accountId: string;
  grantId: string;
  clientId: string;
  accessToken: string;
  expiresAt: number;
  scopes: readonly string[];
  model: string;
  availableModels: readonly string[];
}>;

export type AiFunding =
  | Readonly<{ kind: "developer-api" }>
  | Readonly<{ kind: "chatgpt-plan"; connection: ChatgptPlanConnection | null }>;

type Selection =
  | Readonly<{
      status: "ready";
      credential: ResponsesCredential;
      model: string;
      cacheScope: string;
    }>
  | Readonly<{ status: "unavailable"; message: string }>;

const unchanged = " Your room and words are unchanged.";
const refreshMarginMs = 30_000;
function opaqueScope(values: readonly string[]): string {
  return createHash("sha256").update(JSON.stringify(values)).digest("hex");
}
function identifier(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
    && value.length <= 512 && !/[\u0000-\u001f\u007f]/.test(value);
}

/** Selecting a plan is explicit and fails closed. An unavailable user plan
 * must never spend the developer key instead. These flags are deployment
 * controls, not proof of approval or a substitute for verified OAuth. */
export function selectAiFunding(
  env: Record<string, string | undefined>,
  funding: AiFunding = { kind: "developer-api" },
  now = Date.now(),
): Selection {
  if (env.LIVING_DUNGEON_AI_ENABLED !== "true") {
    return { status: "unavailable", message: "Tilly cannot consider new ideas right now." + unchanged };
  }
  if (funding.kind === "developer-api") {
    if (!env.OPENAI_API_KEY) {
      return { status: "unavailable", message: "Tilly cannot consider new ideas right now." + unchanged };
    }
    return {
      status: "ready",
      credential: { kind: "api-key", token: env.OPENAI_API_KEY },
      model: env.LIVING_DUNGEON_AI_SMALL_MODEL ?? env.LIVING_DUNGEON_AI_MODEL ?? "gpt-5.6-terra",
      cacheScope: opaqueScope(["developer-api", env.OPENAI_API_KEY]),
    };
  }
  if (funding.kind !== "chatgpt-plan"
    || env.LIVING_DUNGEON_CHATGPT_PLAN_ENABLED !== "true"
    || !identifier(env.LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID)) {
    return { status: "unavailable", message: "ChatGPT plan use is not available in this game yet." + unchanged };
  }
  const connection = funding.connection;
  if (!connection || !identifier(connection.accountId) || !identifier(connection.grantId)
    || !identifier(connection.clientId) || connection.clientId !== env.LIVING_DUNGEON_CHATGPT_PARTNER_CLIENT_ID
    || typeof connection.accessToken !== "string" || !connection.accessToken.trim()
    || connection.accessToken.length > 16_384 || /[\u0000-\u0020\u007f]/.test(connection.accessToken)) {
    return { status: "unavailable", message: "Connect your ChatGPT account before using its plan." + unchanged };
  }
  if (!Number.isFinite(connection.expiresAt) || connection.expiresAt <= now + refreshMarginMs) {
    return { status: "unavailable", message: "Your ChatGPT connection needs to be renewed before another idea." + unchanged };
  }
  if (!Array.isArray(connection.scopes)
    || !connection.scopes.includes("resource.invoke")
    || !connection.scopes.includes("chatgpt.tokens.use.direct")) {
    return { status: "unavailable", message: "Your ChatGPT connection has not enabled plan use." + unchanged };
  }
  if (!identifier(connection.model) || !Array.isArray(connection.availableModels)
    || !connection.availableModels.includes(connection.model)) {
    return { status: "unavailable", message: "The selected model is not available through your ChatGPT connection." + unchanged };
  }
  return {
    status: "ready",
    credential: { kind: "chatgpt-plan", token: connection.accessToken },
    model: connection.model,
    cacheScope: opaqueScope(["chatgpt-plan", connection.clientId, connection.accountId, connection.grantId]),
  };
}

/** Safe player copy only; provider messages, account IDs and tokens stay private. */
export function chatgptPlanFailureMessage(code: string, status: number): string {
  if (code === "subscription_sharing_usage_limit_exceeded") {
    return "Your ChatGPT connection has reached a usage limit. Check ChatGPT usage settings before trying again." + unchanged;
  }
  if (["credit_balance_exhausted", "insufficient_quota", "organization_spend_limit_exceeded", "project_spend_limit_exceeded", "organization_usage_limit_exceeded"].includes(code)) {
    return "Your ChatGPT connection cannot fund this request. Check its usage settings before trying again." + unchanged;
  }
  if (status === 429) {
    return "Your ChatGPT connection is temporarily limited. Try again later." + unchanged;
  }
  if (["subscription_sharing_user_not_eligible", "subscription_sharing_route_not_supported", "chatpass_v2_scope_not_authorized", "chatpass_v2_invalid_authorization_context"].includes(code) || status === 403) {
    return "Your ChatGPT connection cannot use its plan for this request." + unchanged;
  }
  if (code === "subscription_sharing_invalid_user" || status === 401) {
    return "Your ChatGPT connection could not be verified. Check the connection before trying again." + unchanged;
  }
  if (code === "subscription_sharing_unsupported_capability") {
    return "This request could not be processed through your ChatGPT connection." + unchanged;
  }
  return "Your ChatGPT connection could not finish that idea. You can edit it or try again." + unchanged;
}
