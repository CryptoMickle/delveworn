import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { cases, execute, metrics } from "./evaluate-rook-plans";
import { publicRescueStage } from "../app/living-dungeon/mind/public-rescue";
import { hasDeliveredRescueReport, hasWitnessedRescue } from "../app/living-dungeon/mind/ai-plan-check";
import { AI_CLIENT_TIMEOUT_MS, validReply, type MindReply } from "../app/living-dungeon/mind/ai-contract";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope } from "../app/living-dungeon/mind/storage";

const origin = process.env.MIND_CHECK_ORIGIN ?? "https://delveworn.app";
const output = process.env.MIND_CHECK_OUTPUT ?? "/private/tmp/public-rescue.json";
const seed = Number(process.env.MIND_CHECK_SEED ?? 20260922);
const rows: unknown[] = [];
async function main() {
  assert.ok(process.argv.includes("--live"), "Explicit --live is required for AI calls");
  assert.ok(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff, "Seed must be a uint32");
  let run = cases(seed).find(c => c.id === "garden-public-report")!.run;
  for (const stage of [1, 2]) {
    if (hasDeliveredRescueReport(run)) break;
    const next = publicRescueStage(run); assert.equal(next?.stage, stage);
    const binding = bind(run, `public-stage-${stage}-${Date.now()}`, "public-rescue-check");
    const started = Date.now();
    const response = await fetch(origin + "/api/living-dungeon/mind", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify({ task: "plan", text: next!.prompt, binding, save: envelope(run) }), signal: AbortSignal.timeout(AI_CLIENT_TIMEOUT_MS + 2000) });
    const reply = await response.json() as MindReply;
    const row: Record<string, unknown> = { seed, stage, room: { walls: run.room.walls, entities: run.room.entities.map(e => ({ id: e.id, x: e.x, y: e.y })) }, prompt: next!.prompt, latencyMs: Date.now() - started, status: response.status, reply };
    rows.push(row); await writeFile(output, JSON.stringify({ rows }, null, 2));
    assert.equal(response.status, 200); assert.ok(validReply(run, reply, binding));
    assert.ok(reply.source === "ai" || reply.source === "cache", `${reply.source}: ${reply.reason}`); assert.ok(reply.plan);
    const after = execute(run, reply.plan);
    row.actual = metrics(run, after); row.goalMet = stage === 1 ? hasWitnessedRescue(after) : hasDeliveredRescueReport(after);
    await writeFile(output, JSON.stringify({ rows }, null, 2));
    assert.equal(row.goalMet, true); run = after;
    console.log(JSON.stringify({ stage, latencyMs: row.latencyMs, actual: row.actual, diagnostics: reply.diagnostics }));
    if (stage === 1 && !hasDeliveredRescueReport(run)) await new Promise(resolve => setTimeout(resolve, Math.max(0, 21000 - (Date.now() - started))));
  }
  assert.ok(hasDeliveredRescueReport(run));
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
