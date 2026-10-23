import { handleOnchainProfileGet, handleOnchainProfilePut } from "../../onchain-profile/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return handleOnchainProfileGet(request);
}
export async function PUT(request: Request): Promise<Response> {
  return handleOnchainProfilePut(request);
}
