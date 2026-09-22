import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile } from "node:fs/promises";
import { resolve, restoreSave, checkProposal, roomConditions, type Save } from "../app/living-dungeon/freeplay/v3/engine";
import type { Reply } from "../app/living-dungeon/freeplay/v3/ai.server";

const origin = process.env.FREEPLAY_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.FREEPLAY_CHECK_OUTPUT ?? "/private/tmp/freeplay-evaluation.json";
const results: unknown[] = [];
let lastStarted = 0;
const fresh = (): Save => ({ version: 3, runId: crypto.randomUUID(), base: null, entries: [] });
async function evaluate(id: string, text: string, save: Save, apply: boolean): Promise<Save> {
  if (process.env.FREEPLAY_CHECK_CASES && !process.env.FREEPLAY_CHECK_CASES.split(",").includes(id)) return save;
  await new Promise(resolve => setTimeout(resolve, Math.max(0, 11500 - (Date.now() - lastStarted)))); lastStarted = Date.now();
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
    results.push({ id, text, elapsedMs: Math.round(performance.now() - started), source: reply.source, reply, checked, appliedSuccessBranch: next !== save, turn: after.turn, won: after.won, things: after.things, memories: after.memories, agreements: after.agreements, garyPermission: after.garyPermission, conditions: roomConditions(after), attachments: after.attachments, lastSound: after.lastSound, save: next });
    console.log(id, reply.source, reply.proposal?.status ?? reply.message, Math.round(performance.now() - started), checked?.ok ?? "clarification");
    await writeFile(output, JSON.stringify({ origin, note: "Isolated in-memory worlds, predetermined roll zero only to exercise accepted branches, no browser or expedition save touched. No unchanged retries.", results }, null, 2));
    return next;
  } catch (error) { results.push({ id, error: String(error), elapsedMs: Math.round(performance.now() - started) }); await writeFile(output, JSON.stringify({ origin, results }, null, 2)); console.log(id, String(error)); return save; }
}
async function main() {
const group = process.env.FREEPLAY_CHECK_GROUP;
if (!group || group === "dark") {
  const save = await evaluate("wet-cloak-darkness", "Fukt kappen med litt vann fra muggen, og bruk den våte kappen til å kvele flammen i veggfakkelen. Jeg vil gjøre rommet mørkt. La kappen ligge over fakkelen; ikke rør Gary eller nøkkelen ennå.", fresh(), true);
  await evaluate("use-darkness", "Nå prøver jeg å bruke mørket vi skapte til å ta nøkkelen fra Gary uten at han merker det. Ikke gi meg nøkkelen gratis; vurder risikoen.", save, true);
}
if (!group || group === "sound") {
  let save = await evaluate("muffle-and-carry", "Pakk bjellen inn i kappen så den blir stille, og bær hele pakken bort til inngangen. Ikke lag lyd ennå.", fresh(), true);
  save = await evaluate("unwrap-and-ring", "Ta kappen av bjellen igjen og ring med bjellen ved inngangen for å lokke Gary dit. Ikke ta nøkkelen ennå.", save, true);
  await evaluate("use-distraction", "Mens Gary er opptatt av lyden, ta nøkkelen hans. Ikke gjør noe annet ennå.", save, true);
}
if (!group || group === "gate") {
  const save = await evaluate("prop-gate", "Prøv å komme forbi Gary, åpne porten og kil de løse plankene inn slik at han ikke får lukket den. Jeg skjønner at Gary kan stoppe forsøket. Ikke røm ennå.", fresh(), true);
  await evaluate("remove-support", "Ta plankene bort fra porten igjen, og la Gary reagere på det. Ikke åpne porten på nytt.", save, true);
}
if (!group || group === "fire") {
  let save = await evaluate("smoke-preparation", "Bruk flammen i veggfakkelen til å tenne de løse plankene. Jeg vil skape røyk for en senere handling, ikke stjele noe ennå.", fresh(), true);
  save = await evaluate("watch-fire", "Vent én tur og se hva som skjer med bålet. Ikke endre noe selv.", save, true);
  await evaluate("smoke-followup", "Bruk røyken som dekke mens jeg forsøker å ta nøkkelen fra Gary. Vis meg også hva som skjer med de brennende plankene mens tiden går.", save, true);
}
}
void main().catch(error => { console.error(String(error)); process.exitCode = 1; });
