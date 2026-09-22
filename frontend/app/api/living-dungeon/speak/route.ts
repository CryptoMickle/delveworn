import { speak } from "../../../living-dungeon/journey/speech.server";

export const runtime = "nodejs";
export const maxDuration = 30;
export const dynamic = "force-dynamic";
export async function POST(request: Request) { return speak(request); }
