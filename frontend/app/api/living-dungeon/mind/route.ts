import { handleMind } from "../../../living-dungeon/mind/ai.server";

export const runtime = "nodejs";
// Room replay and response transport sit outside the bounded provider budget.
export const maxDuration = 30;
export const dynamic = "force-dynamic";
export async function POST(request: Request): Promise<Response> { return handleMind(request); }
