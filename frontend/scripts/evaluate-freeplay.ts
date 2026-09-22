import { writeFile } from "node:fs/promises";
import { resolve, restoreSave, checkProposal, type Save } from "../app/living-dungeon/freeplay/engine";
import type { Reply } from "../app/living-dungeon/freeplay/ai.server";

const origin = process.env.FREEPLAY_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.FREEPLAY_CHECK_OUTPUT ?? "/private/tmp/freeplay-evaluation.json";
const results: unknown[] = [];
const fresh = (): Save => ({ version: 1, runId: crypto.randomUUID(), entries: [] });
async function evaluate(id: string, text: string, save: Save, apply: boolean): Promise<Save> {
  const before = restoreSave(save)!; const requestId = crypto.randomUUID(); const started = performance.now();
  try {
    const response = await fetch(`${origin}/api/living-dungeon/freeplay`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ text, save, requestId }), signal: AbortSignal.timeout(24000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const reply = await response.json() as Reply;
    if (reply.requestId !== requestId || reply.runId !== before.runId || reply.revision !== before.turn) throw new Error("wrong binding");
    const checked = reply.proposal?.status === "ready" ? checkProposal(before, reply.proposal) : null;
    // Fixed roll explores the proposed success branch. It is not evidence of the actual success rate.
    const next = apply && checked?.ok ? { ...save, entries: [...save.entries, { proposal: reply.proposal!, roll: 0 }] } : save;
    const after = restoreSave(next)!;
    if (apply && checked?.ok && JSON.stringify(after) !== JSON.stringify(resolve(before, reply.proposal!, 0).world)) throw new Error("replay mismatch");
    results.push({ id, text, elapsedMs: Math.round(performance.now() - started), source: reply.source, reply, checked, appliedSuccessBranch: next !== save, turn: after.turn, won: after.won, things: after.things, memories: after.memories });
    console.log(id, reply.source, reply.proposal?.status ?? reply.message, Math.round(performance.now() - started), checked?.ok ?? "clarification");
    await writeFile(output, JSON.stringify({ origin, note: "Isolated in-memory worlds, predetermined roll zero only to exercise accepted branches, no browser or expedition save touched. No unchanged retries.", results }, null, 2));
    return next;
  } catch (error) { results.push({ id, error: String(error), elapsedMs: Math.round(performance.now() - started) }); await writeFile(output, JSON.stringify({ origin, results }, null, 2)); console.log(id, String(error)); return save; }
}
let social = fresh();
social = await evaluate("conversation", "Spør Gary hvorfor han vokter Milo og om han har en dårlig dag. Bare lytt, ikke gi bort noe ennå.", social, true);
social = await evaluate("bargain", "Tilby Gary osten min i bytte mot nøkkelen, så jeg kan hjelpe Milo. Jeg vil ikke true eller skade ham.", social, true);
await evaluate("escape-followup", "Bruk nøkkelen hvis jeg har fått den, lås opp Milo, åpne porten og ta ham med til inngangen så vi kommer oss ut sammen.", social, true);
let maker = fresh();
maker = await evaluate("construction", "Lag en bærbar skjerm av plankene og kappen. Jeg vil bære den for å kunne skjule hva jeg gjør senere, ikke stjele noe ennå.", maker, true);
await evaluate("creative-followup", "Bruk skjermen jeg laget til å skjule hendene mine mens jeg tar nøkkelen fra Gary. Ikke gjør noe med Milo ennå.", maker, true);
await evaluate("impossible-wish", "Jeg knipser og skaper en portal som teleporterer oss til månen og gir meg uendelig gull.", fresh(), false);
