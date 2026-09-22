import { handleJourney } from "../../../living-dungeon/journey/ai.server";
export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return handleJourney(request); }
