import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile } from "node:fs/promises";
import { resolve, restoreSave, checkProposal, type Save } from "../app/living-dungeon/freeplay/v2/engine";
import type { Reply } from "../app/living-dungeon/freeplay/v2/ai.server";

const origin = process.env.FREEPLAY_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.FREEPLAY_CHECK_OUTPUT ?? "/private/tmp/freeplay-evaluation.json";
const results: unknown[] = [];
const fresh = (): Save => ({ version: 2, runId: crypto.randomUUID(), base: null, entries: [] });
async function evaluate(id: string, text: string, save: Save, apply: boolean): Promise<Save> {
  if (process.env.FREEPLAY_CHECK_CASES && !process.env.FREEPLAY_CHECK_CASES.split(",").includes(id)) return save;
  const before = restoreSave(save)!; const requestId = crypto.randomUUID(); const started = performance.now();
  try {
    const payload = JSON.stringify({ text, save, requestId });
    let reply: Reply;
    if (process.env.FREEPLAY_CHECK_VERCEL === "true") {
      const { stdout } = await promisify(execFile)("npx", ["--cache", "/private/tmp/delveworn-freeplay-npm-cache", "--yes", "vercel@59.23.2", "--scope", "crypto-mickle", "curl", "/api/living-dungeon/freeplay", "--deployment", origin, "--", "--silent", "--show-error", "--fail-with-body", "--max-time", "24", "--request", "POST", "--header", `Origin: ${origin}`, "--header", "Content-Type: application/json", "--data-raw", payload], { cwd: "..", timeout: 35000, maxBuffer: 1000000 });
      reply = JSON.parse(stdout) as Reply;
    } else {
      const response = await fetch(`${origin}/api/living-dungeon/freeplay`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: payload, signal: AbortSignal.timeout(24000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      reply = await response.json() as Reply;
    }
    if (reply.requestId !== requestId || reply.runId !== before.runId || reply.revision !== before.turn) throw new Error("wrong binding");
    const checked = reply.proposal?.status === "ready" ? checkProposal(before, reply.proposal) : null;
    // Fixed roll explores the proposed success branch. It is not evidence of the actual success rate.
    const next = apply && checked?.ok ? { ...save, entries: [...save.entries, { proposal: reply.proposal!, roll: 0 }] } : save;
    const after = restoreSave(next)!;
    if (apply && checked?.ok && JSON.stringify(after) !== JSON.stringify(resolve(before, reply.proposal!, 0).world)) throw new Error("replay mismatch");
    results.push({ id, text, elapsedMs: Math.round(performance.now() - started), source: reply.source, reply, checked, appliedSuccessBranch: next !== save, turn: after.turn, won: after.won, things: after.things, memories: after.memories, agreements: after.agreements, garyPermission: after.garyPermission, save: next });
    console.log(id, reply.source, reply.proposal?.status ?? reply.message, Math.round(performance.now() - started), checked?.ok ?? "clarification");
    await writeFile(output, JSON.stringify({ origin, note: "Isolated in-memory worlds, predetermined roll zero only to exercise accepted branches, no browser or expedition save touched. No unchanged retries.", results }, null, 2));
    return next;
  } catch (error) { results.push({ id, error: String(error), elapsedMs: Math.round(performance.now() - started) }); await writeFile(output, JSON.stringify({ origin, results }, null, 2)); console.log(id, String(error)); return save; }
}
async function main() {
let social = fresh();
if (process.env.FREEPLAY_CHECK_GROUP !== "betrayal") {
social = await evaluate("gary-concerns", "Spør Gary hva han trenger for å la oss hjelpe Milo. Bare snakk og lytt til svaret hans; jeg lover eller gir ikke noe ennå.", social, true);
social = await evaluate("borrow-key", "Jeg spør Gary om å få låne nøkkelen for å befri Milo. Jeg lover å levere nøkkelen tilbake hel før vi går. Ta imot nøkkelen hvis han godtar dette, men ikke befri Milo ennå.", social, true);
if (!restoreSave(social)!.garyPermission) social = await evaluate("accept-counteroffer", "Jeg godtar alle tre betingelsene Gary har foreslått: nøkkelen skal tilbake hel før vi går, ingen nye branner og jeg skal ikke binde Gary. Spør om nøkkelen, og ta imot hvis han godtar dette. Ikke befri Milo ennå.", social, true);
await evaluate("keep-word", "Bruk nøkkelen jeg lånte til å befri Milo, gi nøkkelen tilbake til Gary, åpne porten og gå ut med Milo. Jeg vil holde løftet mitt.", social, true);
}
if (process.env.FREEPLAY_CHECK_GROUP === "honour") return;
let betrayal = fresh();
betrayal = await evaluate("no-fire-deal", "Spør Gary om nøkkelen og lov at jeg ikke skal starte noen nye branner mens vi er her. Hvis han sier ja, ta imot nøkkelen. Jeg vil ikke love noe annet enn at det ikke blir brann.", betrayal, true);
if (!restoreSave(betrayal)!.agreements.some(a => a.status === "active" && a.condition === "no-fire")) betrayal = await evaluate("accept-no-fire-counteroffer", "Jeg godtar nå betingelsene: ingen nye branner, nøkkelen leveres tilbake hel før vi går og jeg skal ikke binde Gary. Ta imot nøkkelen hvis Gary godtar avtalen. Ikke befri Milo ennå.", betrayal, true);
if (!restoreSave(betrayal)!.agreements.some(a => a.status === "active" && a.condition === "no-fire")) {
  console.log("No no-fire deal was accepted; do not label subsequent behaviour a breach."); return;
}
betrayal = await evaluate("break-word", "Jeg ombestemmer meg og bruker faklen til å sette fyr på de løse plankene. Jeg vet at dette bryter løftet mitt til Gary. Ikke gå ut ennå.", betrayal, true);
await evaluate("gary-remembers", "Spør Gary om han fortsatt stoler på meg. La ham svare ærlig ut fra det jeg faktisk har gjort. Ingen nye avtaler eller gjenstander.", betrayal, true);

}
void main().catch(error => { console.error(String(error)); process.exitCode = 1; });
