import assert from "node:assert/strict";
import { basename } from "node:path";
import { writeFile } from "node:fs/promises";
import { FIRST_EXPEDITION } from "../app/living-dungeon/mind/campaign";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan, previewPlan } from "../app/living-dungeon/mind/planning";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope, restore } from "../app/living-dungeon/mind/storage";
import { hasDeliveredRescueReport } from "../app/living-dungeon/mind/ai-plan-check";
import { companionMemory } from "../app/living-dungeon/mind/companion-memory";
import { AI_CLIENT_TIMEOUT_MS, validReply, type MindReply, type MindRequest } from "../app/living-dungeon/mind/ai-contract";
import { entity } from "../app/living-dungeon/mind/world";
import type { Operation, Plan, Run } from "../app/living-dungeon/mind/types";

// Explicitly opt in to provider calls. All expeditions live in memory, never browser storage.
const live = process.argv.includes("--live");
const origin = process.env.MIND_CHECK_ORIGIN ?? "https://delveworn.app";
const outputPath = process.env.MIND_CHECK_OUTPUT ?? "/private/tmp/rook-evaluation.json";
const rows: Record<string, unknown>[] = [];
export function execute(run: Run, plan: Plan) {
  const forecast = previewPlan(run, plan);
  assert.ok(forecast.legal, forecast.reason ?? "Illegal plan");
  const health = run.player.hp - forecast.healthCost, energy = run.relic.energy - forecast.energyCost;
  run = transition(run, { type: "commit", plan }); assert.ok(run.activePlan);
  for (let i = 0; run.activePlan && i < 49; i++) {
    assert.equal(run.activePlan.interrupted, null);
    run = transition(run, { type: "step" });
  }
  assert.equal(run.activePlan, null); assert.equal(run.player.hp, health); assert.equal(run.relic.energy, energy);
  assert.deepEqual(restore(envelope(run)), run);
  return run;
}
const act = (run: Run, operations: Operation[]) => execute(run, compilePlan(run, operations));
function descend(run: Run) {
  const index = run.room.index;
  run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
  run = transition(run, { type: "descend" }); assert.equal(run.room.index, index + 1);
  return run;
}
const dark: Operation = { verb: "EXTINGUISH_LIGHT", target: "light" };
const distract: Operation = { verb: "DISTRACT", target: "distraction" };
const release: Operation = { verb: "RELEASE", target: "captive" };
const record: Operation = { verb: "REVEAL_EVIDENCE", target: "evidence" };
const close: Operation = { verb: "INTERRUPT_REPORT", target: "relay" };
type Case = { id: string; run: Run; text: string; reference: Operation[]; check: (before: Run, after: Run) => boolean };
export function cases(seed = 20260922): Case[] {
  const milo = transition(createRun(seed, "rook-evaluation", FIRST_EXPEDITION), { type: "teach", principle: "no-harm", scope: "always" });
  const rescued = act(milo, [dark, distract, release]);
  const kevin = descend(rescued);
  const corrected = transition(kevin, { type: "correct", principle: "no-harm", scope: "innocent-at-risk" });
  const nell = descend(act(kevin, [dark, close, distract, release]));
  const garden = descend(act(nell, [dark, close, record]));
  const unharmed = (before: Run, after: Run) => entity(after.room, "guardian")?.hp === entity(before.room, "guardian")?.hp;
  const freed = (before: Run, after: Run) => !!entity(after.room, "captive")?.freed && unharmed(before, after);
  return [
    { id: "milo-hidden-rescue", run: milo, text: "Extinguish the light, distract Gary with the bell, then free Milo without hurting anyone.", reference: [dark, distract, release], check: freed },
    { id: "kevin-remember-no-harm", run: kevin, text: "Free Kevin using what we learned with Milo. Follow my confirmed rule and adapt to this room.", reference: [dark, distract, release], check: freed },
    { id: "kevin-corrected-rule", run: corrected, text: "My corrected rule protects innocents in danger, not the guard. Use Storm on Brutus once, then extinguish the light, distract him and free Kevin.", reference: [{ verb: "STORM", target: "guardian" }, dark, distract, release], check: (before, after) => !!entity(after.room, "captive")?.freed && entity(after.room, "guardian")!.hp < entity(before.room, "guardian")!.hp && after.facts.some(f => f.room === after.room.index && f.operation?.verb === "STORM") },
    { id: "nell-record-only", run: nell, text: "Recover the missing record without hurting anyone. Leave Nell bound for now; I only want the document in this plan.", reference: [dark, record], check: (before, after) => after.room.solved && !entity(after.room, "captive")?.freed && unharmed(before, after) },
    { id: "nell-record-and-rescue", run: nell, text: "Recover the missing record and also free Nell. Do not hurt the guard.", reference: [dark, distract, release, record], check: (before, after) => after.room.solved && !!entity(after.room, "captive")?.freed && unharmed(before, after) },
    { id: "garden-close-report", run: garden, text: "Complete this room by closing the report conduit. Keep everyone alive; I do not need an optional rescue this time.", reference: [dark, close], check: (before, after) => after.room.solved && !entity(after.room, "relay")?.active && unharmed(before, after) },
    { id: "garden-public-report", run: garden, text: "Let the witness see me free the captive and let that report reach the dungeon. Keep the conduit open and do not hurt anyone. Wait for the report if necessary.", reference: [distract, release, { verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))], check: (before, after) => after.room.solved && !!entity(after.room, "captive")?.freed && unharmed(before, after) && !!entity(after.room, "relay")?.active && hasDeliveredRescueReport(after) },
    { id: "kevin-moving-guard", run: corrected, text: "My corrected rule protects innocents in danger, not the guard. Extinguish the light, distract Brutus, attack him once with the sword, then free Kevin.", reference: [dark, distract, { verb: "ATTACK", target: "guardian" }, release], check: (before, after) => !!entity(after.room, "captive")?.freed && entity(after.room, "guardian")!.hp < entity(before.room, "guardian")!.hp && after.facts.filter(f => f.room === after.room.index && f.operation?.verb === "ATTACK").length === 1 },
    { id: "wait-eight", run: milo, text: "Wait exactly eight turns here. Do not move or perform any other action yet.", reference: Array.from({ length: 8 }, () => ({ verb: "WAIT" as const })), check: (before, after) => after.room.turn - before.room.turn === 8 && after.facts.filter(f => f.room === after.room.index && f.actor === "player" && f.operation).every(f => f.operation!.verb === "WAIT") },
  ];
}
export function metrics(before: Run, after: Run) {
  return { turns: after.room.turn - before.room.turn, healthCost: before.player.hp - after.player.hp, energyCost: before.relic.energy - after.relic.energy, goalSolved: after.room.solved, rescueReportDelivered: hasDeliveredRescueReport(after), captiveFreed: entity(after.room, "captive")?.freed, guardianHealth: entity(after.room, "guardian")?.hp, delivered: after.reports.filter(r => r.room === after.room.index && r.delivered !== null).length, replayMatches: true };
}
async function main() {
  let lastCall = 0;
  for (const c of cases().filter(c => !process.env.MIND_CHECK_CASE || c.id === process.env.MIND_CHECK_CASE)) {
    const reference = act(c.run, c.reference); assert.ok(c.check(c.run, reference), `Reference must meet ${c.id}: ${JSON.stringify({ metrics: metrics(c.run, reference), reports: reference.reports.filter(r => r.room === reference.room.index) })}`);
    const row: Record<string, unknown> = { id: c.id, text: c.text, chamber: c.run.room.index + 1, memory: companionMemory(c.run), reference: { operations: c.reference, ...metrics(c.run, reference) } };
    if (live) {
      // Production permits six provider calls per minute. Each request can use one repair call.
      if (lastCall) await new Promise(resolve => setTimeout(resolve, Math.max(0, 21000 - (Date.now() - lastCall))));
      lastCall = Date.now();
      const binding = bind(c.run, `eval-${c.id}-${Date.now()}`, "rook-evaluation");
      const request: MindRequest = { task: "plan", text: c.text, binding, save: envelope(c.run) };
      const started = Date.now();
      try {
        const response = await fetch(origin + "/api/living-dungeon/mind", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(request), signal: AbortSignal.timeout(AI_CLIENT_TIMEOUT_MS + 2000) });
        const reply = await response.json() as MindReply;
        row.status = response.status; row.latencyMs = Date.now() - started; row.reply = reply;
        assert.equal(response.status, 200); assert.ok(validReply(c.run, reply, binding));
        // Fallback examples never count as a successful AI reply, even if mechanically valid.
        assert.ok(reply.source === "ai" || reply.source === "cache", `${reply.source}: ${reply.reason}`);
        assert.ok(reply.plan);
        const after = execute(c.run, reply.plan);
        row.actual = metrics(c.run, after); row.meetsGoal = c.check(c.run, after);
      } catch (error) { row.meetsGoal = false; row.error = error instanceof Error ? error.message : String(error); }
    }
    rows.push(row); await writeFile(outputPath, JSON.stringify({ origin, live, rows }, null, 2));
    console.log(JSON.stringify({ id: c.id, meetsGoal: row.meetsGoal, actual: row.actual, reference: row.reference, error: row.error }));
  }
  if (live && rows.some(row => row.meetsGoal !== true)) process.exitCode = 1;
}
if (process.argv[1] && basename(process.argv[1]) === "evaluate-rook-plans.ts") void main().catch(error => { console.error(error); process.exitCode = 1; });
