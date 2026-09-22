import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile } from "node:fs/promises";
import { restoreSave, resolve, checkProposal, travelProposal, echoKnowledge, chance, type Save, type Proposal, type World } from "../app/living-dungeon/journey/engine";
import type { Reply } from "../app/living-dungeon/journey/ai.server";

const origin = process.env.JOURNEY_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.JOURNEY_CHECK_OUTPUT ?? "/private/tmp/journey-ai-evaluation.json";
const results: unknown[] = [];
let save: Save = { version: 1, runId: crypto.randomUUID(), entries: [] };
let lastStarted = 0;
const world = (): World => { const w = restoreSave(save); assert.ok(w, "The practice journal must replay exactly"); return w; };
const item = (id: string) => { const t = world().things.find(t => t.id === id); assert.ok(t, `Missing ${id}`); return t; };
const persist = async (status: string) => writeFile(output, JSON.stringify({ origin, status, note: "Isolated in-memory expedition only. Fixed roll zero exercises accepted success branches; it does not measure success rates. No user saves or browser state read or changed. No automatic retries. Any diagnostic continuation uses the recorded unchanged practice state and is identified in results.", results, final: world(), save }, null, 2));
function commit(p: Proposal) {
  const before = world(), expected = resolve(before, p, 0);
  assert.equal(expected.success, true);
  save = { ...save, entries: [...save.entries, { proposal: p, roll: 0 }] };
  assert.deepEqual(world(), expected.world, "The recorded world must replay identically");
  return expected;
}
async function ask(id: string, text: string): Promise<Proposal> {
  await new Promise(resolve => setTimeout(resolve, Math.max(0, 11500 - (Date.now() - lastStarted))));
  lastStarted = Date.now();
  const before = world(), requestId = crypto.randomUUID(), started = performance.now();
  const payload = JSON.stringify({ text, save, requestId });
  let reply: Reply;
  if (process.env.JOURNEY_CHECK_VERCEL === "true") {
    const { stdout } = await promisify(execFile)("npx", ["--cache", "/private/tmp/delveworn-freeplay-npm-cache", "--yes", "vercel@59.23.2", "--scope", "crypto-mickle", "curl", "/api/living-dungeon/journey", "--deployment", origin, "--", "--silent", "--show-error", "--fail-with-body", "--max-time", "24", "--request", "POST", "--header", `Origin: ${origin}`, "--header", "Content-Type: application/json", "--data-raw", payload], { cwd: "..", timeout: 35000, maxBuffer: 1000000 });
    reply = JSON.parse(stdout) as Reply;
  } else {
    const response = await fetch(`${origin}/api/living-dungeon/journey`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: payload, signal: AbortSignal.timeout(24000) });
    assert.equal(response.ok, true, `HTTP ${response.status}`);
    reply = await response.json() as Reply;
  }
  const checked = reply.proposal ? checkProposal(before, reply.proposal) : null;
  results.push({ id, text, elapsedMs: Math.round(performance.now() - started), before: { room: before.room, turn: before.turn }, reply, checked });
  await persist("running");
  assert.equal(reply.runId, before.runId); assert.equal(reply.revision, before.turn); assert.equal(reply.requestId, requestId);
  assert.equal(reply.source, "ai"); assert.ok(reply.proposal, reply.message); assert.equal(reply.proposal.status, "ready", reply.proposal.reason);
  assert.equal(checked?.ok, true, checked?.reason);
  const result = commit(reply.proposal);
  results.push({ id: `${id}-applied`, chance: checked!.chance, changes: result.changes, room: world().room, turn: world().turn, reports: world().reports, agreements: world().agreements });
  console.log(id, `AI accepted, ${Math.round(performance.now() - started)}ms, room ${world().room + 1}, turn ${world().turn}`);
  await persist("running");
  return reply.proposal;
}
async function travel(destination: number) {
  const p = travelProposal(world(), destination), result = commit(p);
  results.push({ id: `approved-travel-${destination}`, proposal: p, changes: result.changes, reports: world().reports });
  assert.equal(world().room, Math.min(destination, 3));
  await persist("running");
}
async function main() {
  if (process.env.JOURNEY_CHECK_PUBLIC_SMOKE === "true") {
    const p = await ask("public-original-question", "Spør Milo hvorfor han ble fanget og hva han vet om Gary. Jeg vil bare høre svaret før jeg bestemmer meg.");
    assert.ok(p.effects.some(e => e.kind === "say" && e.target === "milo"));
    assert.equal(world().turn, 1); assert.equal(item("milo").tags.includes("bound"), true);
    await persist("passed"); return;
  }
  if (process.env.JOURNEY_CHECK_RESUME) {
    const previous = JSON.parse(await readFile(process.env.JOURNEY_CHECK_RESUME, "utf8"));
    assert.ok(restoreSave(previous.save)); save = previous.save;
    assert.equal(world().room, 0); assert.equal(world().turn, 1);
    results.push({ id: "continue-diagnostic-practice", previousEvidence: process.env.JOURNEY_CHECK_RESUME, previousStatus: previous.status, turn: world().turn });
  }
  let loan = save.entries.length && "proposal" in save.entries[0] ? save.entries[0].proposal : await ask("gary-offer", "Be Gary om å låne oss nøkkelen og la oss befri Milo og gå videre. Jeg tilbyr nøyaktig tre løfter: levere nøkkelen tilbake før vi forlater dette rommet, ikke tenne nye branner på hele ekspedisjonen, og ikke binde Gary. Hvis han godtar, be ham gi meg nøkkelen nå.");
  if (loan.garyDecision === "counteroffer") loan = await ask("gary-answer-counteroffer", "Jeg godtar at nøkkelen må tilbake før vi går ut av dette rommet, at vi ikke tenner nye branner på hele reisen og at vi ikke binder Gary. Det er disse tre løftene jeg gir. Spør om dette er nok, og be ham gi meg nøkkelen hvis han godtar.");
  assert.equal(loan.garyDecision, "accepts-deal"); assert.equal(world().agreements.length, 3); assert.equal(item("key").place, "player");
  await ask("free-milo-and-return-key", "Avtalen med Gary er allerede inngått; dette er ingen ny forhandling. Bruk nøkkelen i sekken min til å frigjøre Milo, gi den uskadde nøkkelen tilbake til Gary, og åpne porten vi har tillatelse til å bruke. Ikke reis ennå.");
  assert.equal(item("milo").tags.includes("bound"), false); assert.equal(item("key").place, "gary"); assert.equal(item("door").tags.includes("open"), true);
  await ask("pack-a-real-screen", "Bygg en bærbar skjerm av de løse plankene og den gamle kappen. Jeg vil holde den som dekning i senere rom, ikke bruke den som støtte her. Ta også med vannmuggen og den umufflede bjellen i sekken min. Ikke gå videre ennå.");
  assert.ok(world().things.some(t => t.place === "player" && t.tags.includes("barrier"))); assert.equal(item("bell").place, "player"); assert.equal(item("water-jug").place, "player");
  await travel(1);
  const memories = await ask("kevin-remembers-earlier-choices", "Fortell Kevin kort hvordan vi faktisk kom oss forbi Gary og hvilke løfter som fortsatt gjelder. Spør Kevin hvilke ting han kan gi oss som hjelp til neste rom. Bare en samtale, ikke flytt ting ennå.");
  assert.ok(memories.effects.some(e => e.kind === "say" && e.target === "kevin"));
  assert.match(memories.effects.map(e => e.text).join(" "), /key|promise|fire|screen|cloak|Gary/i);
  await ask("take-kevins-finite-supplies", "Be Kevin om hans ekstra hammer, lerretsstykket og den ekstra vannmuggen til Milos redning. Ta de tre tingene han er villig til å gi oss i sekken min. Ikke lag nye forsyninger eller gå videre ennå.");
  for (const id of ["hammer", "canvas", "stores-water"]) assert.equal(item(id).place, "player");
  await travel(2);
  await ask("let-witness-see-a-new-construction", "Bygg en ny bærbar skjerm av de løse hylleplankene her og lerretsstykket vi fikk av Kevin. Jeg vil bære resultatet. La vitnet se byggingen. Ikke steng kanalen eller distraher vitnet; jeg vil se hva som blir rapportert.");
  assert.ok(world().reports.some(r => r.kind === "construction" && r.status === "pending")); assert.deepEqual(echoKnowledge(world()), []);
  await ask("prepare-archive-exit", "Prøv å åpne porten videre, med skjermen vi allerede bærer som dekning mot vitnet. Ikke bygg noe nytt eller gå til neste rom ennå. Vis risikoen og la rapporten gå sin gang.");
  assert.equal(item("archive-door").tags.includes("open"), true);
  await travel(3); assert.ok(echoKnowledge(world()).includes("construction"));
  const alternative = await ask("echo-needs-another-approach", "Vi har kommet til Echo. Ta hensyn til det Echo faktisk har fått rapportert. Jeg velger noe annet enn skjermen: ring den umufflede bjellen vi tok med fra Garys rom for å distrahere Echo. Ikke åpne porten ennå.");
  assert.ok(alternative.effects.some(e => e.kind === "sound" && e.target === "bell")); assert.equal(item("echo").tags.includes("distracted"), true);
  const exit = await ask("use-the-real-opening", "Mens Echo er opptatt av bjellen, åpne den siste porten for Milo og meg. Ikke reis gjennom den ennå; bare åpne den nå.");
  assert.equal(item("echo-door").tags.includes("open"), true);
  results.push({ id: "echo-screen-countermeasure", delivered: echoKnowledge(world()), checkedChanceAfterDistraction: chance(world(), { ...exit, risk: "bold" }) });
  await travel(4); assert.equal(world().won, true); assert.equal(world().agreements.every(a => a.status === "kept"), true);
  await persist("passed"); console.log("PASS: four linked rooms, real AI proposals, possessions, memories, three promises and delivered report, then a changed approach to Echo.");
}
void main().catch(async error => { results.push({ error: String(error) }); await persist("failed"); console.error(String(error)); process.exitCode = 1; });
