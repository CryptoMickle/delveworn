import { isAddress } from "viem";
import { getFaucetBackend } from "../../faucet/backend.server";
import { unavailable } from "../../faucet/service.server";
import type { FaucetReply } from "../../faucet/policy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function json(reply: FaucetReply, status = 200) {
  return Response.json(reply, { status, headers: { "cache-control": "no-store" } });
}

export async function GET(request: Request) {
  const backend = getFaucetBackend();
  if (!backend) return json(unavailable(), 503);
  const address = new URL(request.url).searchParams.get("address");
  if (address && !isAddress(address)) return json({ status: "error", message: "Invalid wallet address." }, 400);
  try { return json(await backend.service.status(address && isAddress(address) ? address : undefined)); }
  catch { return json(unavailable(), 503); }
}

export async function POST(request: Request) {
  const expectedOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin;
  const origin = request.headers.get("origin");
  if (origin !== expectedOrigin && !(process.env.NODE_ENV !== "production" && origin === new URL(request.url).origin)) {
    return json({ status: "error", message: "Request test tokens from the Delveworn entrance." }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ status: "error", message: "Invalid request." }, 400);
  const backend = getFaucetBackend();
  if (!backend) return json(unavailable(), 503);
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new Error("Missing body");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 512) { await reader.cancel(); return json({ status: "error", message: "Invalid request." }, 413); }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (typeof body?.address !== "string" || !isAddress(body.address)) return json({ status: "error", message: "Connect a valid wallet first." }, 400);
    // Vercel overwrites this header. Do not trust a caller-supplied forwarding
    // header when hosted elsewhere: share a conservative anonymous limit.
    const ip = process.env.VERCEL === "1"
      ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown"
      : "local";
    const result = await backend.service.claim(body.address, backend.ipHash(ip));
    return json(result, result.status === "limited" ? 429 : result.status === "unavailable" ? 503 : 200);
  } catch { return json(unavailable(), 503); }
}
