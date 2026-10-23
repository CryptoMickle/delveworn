import { createHmac, randomBytes } from "node:crypto";
import { createPublicClient, http, isAddress, recoverMessageAddress, type Address, type Hex } from "viem";
import { activeDeployment } from "../chain-config";
import {
  PROFILE_CHALLENGE_LIFETIME_MS, PROFILE_MAX_REQUEST_BYTES, ProfileError, profileAddress,
  profileChallengeMessage, profileDisplayName, profileScopeKey, type ProfileScope,
} from "./core";
import { createOnchainProfileStore, type OnchainProfileStore } from "./storage.server";

const ADMIN_ABI = [{ type: "function", name: "isAdmin", stateMutability: "view", inputs: [{ name: "signer", type: "address" }], outputs: [{ type: "bool" }] }] as const;
export type ProfileOwnershipReader = { getChainId(): Promise<number>; isAdmin(player: Address, signer: Address): Promise<boolean> };
export type ProfileHandlerOptions = {
  store?: OnchainProfileStore | null;
  now?: () => number;
  scope?: ProfileScope;
  ownership?: ProfileOwnershipReader;
};
const scope: ProfileScope = { chainId: activeDeployment.chain.id, contract: activeDeployment.dungeonAddress };
const client = createPublicClient({ chain: activeDeployment.chain, transport: http(activeDeployment.rpcUrl, { timeout: 5_000, retryCount: 0 }) });
const ownership: ProfileOwnershipReader = {
  getChainId: () => client.getChainId(),
  isAdmin: (player, signer) => client.readContract({ address: player, abi: ADMIN_ABI, functionName: "isAdmin", args: [signer] }),
};
const rateSecret = process.env.DELVEWORN_LEADERBOARD_COOKIE_SECRET
  ?? process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? randomBytes(32).toString("hex");
let defaultStore: OnchainProfileStore | null | undefined;

function settings(options: ProfileHandlerOptions) {
  if (defaultStore === undefined && options.store === undefined) defaultStore = createOnchainProfileStore();
  return { store: options.store === undefined ? defaultStore ?? null : options.store, now: options.now ?? Date.now,
    scope: options.scope ?? scope, ownership: options.ownership ?? ownership };
}
function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}
function errorReply(error: unknown) {
  if (error instanceof ProfileError) return json({ code: error.code, message: error.message }, error.status);
  return json({ code: "storage_unavailable", message: "Display names are temporarily unavailable. Your game and ranking are unaffected." }, 503);
}
function requestOrigin(request: Request): string {
  const url = new URL(request.url);
  const origin = request.headers.get("origin");
  const accepted = new Set([url.origin]);
  const host = request.headers.get("host")?.trim();
  function acceptHost(protocol: string, value: string | undefined) {
    if (!value || (protocol !== "http:" && protocol !== "https:")) return;
    try {
      const candidate = new URL(`${protocol}//${value}`);
      if (candidate.username || candidate.password || candidate.pathname !== "/"
        || candidate.search || candidate.hash || candidate.host !== value) return;
      accepted.add(candidate.origin);
    } catch { /* Malformed Host values never expand the accepted origins. */ }
  }
  // Next may canonicalize 127.0.0.1 to localhost internally. The browser's Host
  // remains the request target; do not use arbitrary forwarded-host values.
  acceptHost(url.protocol, host);
  if (request.headers.get("x-forwarded-proto") === "https") {
    acceptHost("https:", host ?? url.host);
  }
  if (!origin || !accepted.has(origin)) throw new ProfileError("invalid_origin", "Save your name from the Delveworn page.", 403);
  return origin;
}
async function objectBody(request: Request, fields: string[]): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    throw new ProfileError("invalid_body", "Send a JSON display-name request.", 415);
  }
  if (Number(request.headers.get("content-length")) > PROFILE_MAX_REQUEST_BYTES) throw new ProfileError("body_too_large", "The display-name request is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ProfileError("invalid_body", "The display-name request is empty.");
  const chunks: Uint8Array[] = []; let length = 0;
  while (true) {
    const part = await reader.read(); if (part.done) break;
    length += part.value.byteLength;
    if (length > PROFILE_MAX_REQUEST_BYTES) { await reader.cancel(); throw new ProfileError("body_too_large", "The display-name request is too large.", 413); }
    chunks.push(part.value);
  }
  let parsed: unknown;
  try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { throw new ProfileError("invalid_body", "The display-name request is invalid."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)
    || Object.keys(parsed).length !== fields.length || !Object.keys(parsed).every(key => fields.includes(key))) {
    throw new ProfileError("invalid_body", "The display-name request has unexpected fields.");
  }
  return parsed as Record<string, unknown>;
}
async function quota(store: OnchainProfileStore, request: Request, action: string) {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",", 1)[0].trim() ?? "unknown";
  const ipKey = createHmac("sha256", rateSecret).update(ip.slice(0, 256)).digest("hex");
  if (!await store.rateLimit(`${action}:ip:${ipKey}`, action === "challenge" ? 15 : 30, 60)) {
    throw new ProfileError("rate_limited", "Too many name requests. Wait a minute and try again.", 429);
  }
}

export async function handleOnchainProfileGet(request: Request, options: ProfileHandlerOptions = {}): Promise<Response> {
  try {
    const player = profileAddress(new URL(request.url).searchParams.get("player"));
    const backend = settings(options);
    if (!backend.store) return json({ enabled: false, player, displayName: null });
    const names = await backend.store.getNames(backend.scope, [player]);
    return json({ enabled: true, player, displayName: names[player.toLowerCase()] ?? null });
  } catch (error) { return errorReply(error); }
}

export async function handleOnchainProfileChallenge(request: Request, options: ProfileHandlerOptions = {}): Promise<Response> {
  try {
    const origin = requestOrigin(request);
    const body = await objectBody(request, ["player", "signer", "displayName"]);
    const player = profileAddress(body.player); const signer = profileAddress(body.signer);
    const displayName = profileDisplayName(body.displayName);
    const backend = settings(options);
    if (!backend.store) throw new ProfileError("storage_unavailable", "Display-name saving is not available on this deployment.", 503);
    await quota(backend.store, request, "challenge");
    const issuedAt = backend.now();
    const previousRevision = await backend.store.revision(backend.scope, player);
    const challenge = { ...backend.scope, origin, player, signer, displayName, nonce: randomBytes(32).toString("hex"), issuedAt, expiresAt: issuedAt + PROFILE_CHALLENGE_LIFETIME_MS, previousRevision };
    await backend.store.issue(challenge);
    return json({ nonce: challenge.nonce, message: profileChallengeMessage(challenge), expiresAt: new Date(challenge.expiresAt).toISOString() });
  } catch (error) { return errorReply(error); }
}

export async function handleOnchainProfilePut(request: Request, options: ProfileHandlerOptions = {}): Promise<Response> {
  try {
    const origin = requestOrigin(request);
    const body = await objectBody(request, ["nonce", "signature"]);
    if (typeof body.nonce !== "string" || !/^[0-9a-f]{64}$/.test(body.nonce)
      || typeof body.signature !== "string" || !/^0x[0-9a-fA-F]{130}$/.test(body.signature)) throw new ProfileError("invalid_signature", "The signed display-name request is invalid.", 401);
    const backend = settings(options);
    if (!backend.store) throw new ProfileError("storage_unavailable", "Display-name saving is not available on this deployment.", 503);
    await quota(backend.store, request, "save");
    const challenge = await backend.store.challenge(body.nonce);
    if (!challenge || challenge.origin !== origin || profileScopeKey(challenge) !== profileScopeKey(backend.scope)
      || challenge.expiresAt <= backend.now() || challenge.issuedAt > backend.now()
      || challenge.expiresAt - challenge.issuedAt !== PROFILE_CHALLENGE_LIFETIME_MS) {
      throw new ProfileError("expired_request", "This name request expired or was already used. Try saving again.", 409);
    }
    let recovered: Address;
    try { recovered = await recoverMessageAddress({ message: profileChallengeMessage(challenge), signature: body.signature as Hex }); }
    catch { throw new ProfileError("invalid_signature", "The wallet signature could not be verified.", 401); }
    if (recovered.toLowerCase() !== challenge.signer.toLowerCase()) throw new ProfileError("invalid_signature", "The connected wallet did not sign this name request.", 401);
    if (await backend.ownership.getChainId() !== backend.scope.chainId) throw new ProfileError("wrong_chain", "The name service could not verify the game network. Try again later.", 503);
    if (recovered.toLowerCase() !== challenge.player.toLowerCase()) {
      let admin = false;
      try { admin = await backend.ownership.isAdmin(challenge.player, recovered); } catch { /* Unsupported accounts fail closed. */ }
      if (!admin) throw new ProfileError("not_owner", "Only this gameplay account’s owner wallet can change its name.", 403);
    }
    // Per-player allowance is charged only after proving control. Unsigned or
    // forged requests cannot exhaust another player's name-change allowance.
    if (!await backend.store.rateLimit(`save:player:${challenge.player.toLowerCase()}`, 5, 60)) throw new ProfileError("rate_limited", "Too many name requests. Wait a minute and try again.", 429);
    if (!await backend.store.save(challenge)) throw new ProfileError("expired_request", "This name request was already used or replaced. Try saving again.", 409);
    return json({ player: challenge.player, displayName: challenge.displayName });
  } catch (error) { return errorReply(error); }
}

/** Optional metadata must never affect chain-derived rankings or availability. */
export async function getOnchainDisplayNames(players: string[], options: ProfileHandlerOptions = {}): Promise<Record<string, string | null>> {
  const valid = [...new Set(players.filter(player => isAddress(player)).map(player => player.toLowerCase()))].slice(0, 100);
  try {
    const backend = settings(options);
    return backend.store ? await backend.store.getNames(backend.scope, valid) : {};
  } catch { return {}; }
}
