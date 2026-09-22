import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile } from "node:fs/promises";
import { newSave, restoreSave, checkProposal, resolve, type Save } from "../app/living-dungeon/journey/engine";
import { hasDialogueDirection, isConversation } from "../app/living-dungeon/journey/dialogue";
import type { Reply } from "../app/living-dungeon/journey/ai.server";
import { effect, proposal } from "../tests/fixtures/journey";

const origin = process.env.JOURNEY_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.JOURNEY_CHECK_OUTPUT ?? "/private/tmp/journey-dialogue.json";
const results: unknown[] = [];
const write = (status: string) => writeFile(output, JSON.stringify({ origin, status,
  note: "Isolated fresh in-memory worlds, including one synthetic historical bad line. No user's browser or saved expedition read or changed. No automatic evaluation retries. Fixed roll 0 checks only the approved success branch.", results }, null, 2));
const historical: Save = newSave();
historical.entries.push({ proposal: proposal([
  effect({ target: "player", text: "What do you want in exchange for freeing Milo?" }),
  effect({ text: "State his terms for Milo's release." }),
]), roll: 0 });
const cases = [
  { id: "gary-terms-english", text: "What do you want in exchange for freeing Milo?", save: newSave() },
  { id: "gary-terms-norwegian", text: "Spør Gary hva han vil ha for å slippe Milo fri. Jeg vil høre svaret før jeg bestemmer meg.", save: newSave() },
  { id: "recover-historical-direction", text: "Gary, I did not understand your last answer. What exactly do you want from me before you will help free Milo? I am only asking, not agreeing yet.", save: historical },
];
async function main() {
  for (const [index, item] of cases.entries()) {
    if (index) await new Promise(r => setTimeout(r, 11500));
    const before = restoreSave(item.save)!, requestId = crypto.randomUUID(), started = performance.now();
    const payload = JSON.stringify({ text: item.text, save: item.save, requestId });
    let reply: Reply;
    if (process.env.JOURNEY_CHECK_VERCEL === "true") {
      const { stdout } = await promisify(execFile)("npx", ["--cache", "/private/tmp/delveworn-freeplay-npm-cache", "--yes", "vercel@59.23.2", "--scope", "crypto-mickle", "curl", "/api/living-dungeon/journey", "--deployment", origin, "--", "--silent", "--show-error", "--fail-with-body", "--max-time", "24", "--request", "POST", "--header", `Origin: ${origin}`, "--header", "Content-Type: application/json", "--data-raw", payload], { cwd: "..", timeout: 35000, maxBuffer: 1000000 });
      reply = JSON.parse(stdout);
    } else {
      const response = await fetch(`${origin}/api/living-dungeon/journey`, { method: "POST", headers: { origin, "content-type": "application/json" }, body: payload, signal: AbortSignal.timeout(24000) });
      assert.equal(response.ok, true, `HTTP ${response.status}`); reply = await response.json();
    }
    results.push({ id: item.id, text: item.text, elapsedMs: Math.round(performance.now() - started), reply });
    await write("running");
    assert.equal(reply.requestId, requestId); assert.equal(reply.runId, before.runId); assert.equal(reply.revision, before.turn);
    assert.equal(reply.source, "ai"); assert.ok(reply.proposal, reply.message);
    assert.equal(reply.proposal.status, "ready"); assert.equal(hasDialogueDirection(reply.proposal), false);
    assert.equal(isConversation(reply.proposal), true, "asking for terms must not accept a deal or rescue Milo");
    assert.ok(reply.proposal.effects.some(e => e.kind === "say" && e.target === "gary" && e.text.length > 15));
    const checked = checkProposal(before, reply.proposal); assert.equal(checked.ok, true, checked.reason);
    const after = resolve(before, reply.proposal, 0).world;
    assert.deepEqual(after.agreements, []); assert.equal(after.garyPermission, false);
    assert.equal(after.things.find(t => t.id === "key")!.place, "gary");
    assert.ok(after.things.find(t => t.id === "milo")!.tags.includes("bound"));
    console.log(item.id, "passed", reply.proposal.effects.filter(e => e.target === "gary").map(e => e.text).join(" "));
    if (process.env.JOURNEY_CHECK_PUBLIC_SMOKE === "true") break;
  }
  await write("passed");
}
void main().catch(async error => { console.error(String(error)); await write("failed"); process.exitCode = 1; });
