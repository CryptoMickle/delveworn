import { getConfiguration } from "../../../../neo-x/server/http.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return getConfiguration(request);
}

