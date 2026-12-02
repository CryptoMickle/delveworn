import { allowedLocalRequest, loadManifest, relay } from "./relay.mjs";
import { createPublicStore, RelayHttpError } from "./public-store.mjs";

function publicOriginAllowed(request, env) {
  if (env.NEO_X_PLAYER_T4 !== "1" || !env.NEO_X_PUBLIC_ORIGIN) return false;
  let configured;
  try { configured = new URL(env.NEO_X_PUBLIC_ORIGIN); } catch { return false; }
  const expected = configured.origin;
  if (configured.protocol !== "https:" || ![expected, expected + "/"].includes(env.NEO_X_PUBLIC_ORIGIN) ||
      new URL(request.url).origin !== expected || request.headers.get("host") !== configured.host) return false;
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if ((forwardedHost !== null && forwardedHost !== configured.host) ||
      (forwardedProto !== null && forwardedProto !== "https") ||
      request.headers.get("sec-fetch-site") === "cross-site") return false;
  const origin = request.headers.get("origin");
  return origin === expected || (request.method === "GET" && origin === null);
}

function backend(request, env) {
  if (allowedLocalRequest(request, env)) return null;
  if (publicOriginAllowed(request, env)) return createPublicStore(env);
  throw new RelayHttpError(request.method === "GET" ? 404 : 403, "T4 demo unavailable on this origin.");
}

const headers = { "cache-control": "no-store" };
function errorResponse(error, config = false) {
  const status = error instanceof RelayHttpError ? error.status : 400;
  const message = error instanceof RelayHttpError ? error.message : "T4 request was not accepted.";
  return Response.json({ error: config ? message : { code: -32000, message } }, { status, headers });
}

export async function getConfiguration(request) {
  try {
    const store = backend(request, process.env);
    if (store) await store.available();
    return Response.json(await loadManifest(), { headers });
  } catch (error) { return errorResponse(error, true); }
}

const maxBody = 131072;
async function readBody(request) {
  const tooLarge = () => new RelayHttpError(413, "T4 request too large.");
  if (Number(request.headers.get("content-length")) > maxBody) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new RelayHttpError(400, "JSON body required.");
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBody) { await reader.cancel(); throw tooLarge(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function postRpc(request) {
  try {
    const store = backend(request, process.env);
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
      throw new RelayHttpError(415, "JSON required.");
    const body = await readBody(request);
    return Response.json(await relay(body, await loadManifest(), fetch, store), { headers });
  } catch (error) { return errorResponse(error); }
}

