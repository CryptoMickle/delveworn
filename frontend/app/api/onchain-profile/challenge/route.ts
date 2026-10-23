import { handleOnchainProfileChallenge } from "../../../onchain-profile/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return handleOnchainProfileChallenge(request);
}
