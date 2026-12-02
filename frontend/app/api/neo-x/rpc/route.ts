import { postRpc } from "../../../../neo-x/server/http.mjs";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return postRpc(request);
}

