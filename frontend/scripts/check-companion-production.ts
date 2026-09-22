import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { FIRST_EXPEDITION } from "../app/living-dungeon/mind/campaign";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan, previewPlan } from "../app/living-dungeon/mind/planning";
import { bind } from "../app/living-dungeon/mind/protocol";
import { envelope, restore } from "../app/living-dungeon/mind/storage";
import { companionMemory, REFLECT_PROMPT, REMEMBERED_PLAN_PROMPT } from "../app/living-dungeon/mind/companion-memory";
import { AI_CLIENT_TIMEOUT_MS, validReply, type MindReply, type MindRequest } from "../app/living-dungeon/mind/ai-contract";
import type { Operation, Plan, Run } from "../app/living-dungeon/mind/types";

// Isolated in-memory expedition. Never reads or writes a player's browser save.
const origin = process.env.MIND_CHECK_ORIGIN ?? "https://delveworn.app";
const outputPath = process.env.MIND_CHECK_OUTPUT ?? "/private/tmp/companion-production-check.json";
const results: Record<string, unknown>[] = [];
const campaign = process.env.MIND_CHECK_CAMPAIGN === FIRST_EXPEDITION ? FIRST_EXPEDITION : undefined;
function execute(run: Run, plan: Plan) {
  const preview = previewPlan(run, plan); assert.ok(preview.legal, preview.reason ?? "");
  const hp = run.player.hp - preview.healthCost, energy = run.relic.energy - preview.energyCost;
  run = transition(run, { type: "commit", plan }); assert.ok(run.activePlan);
  for (let i = 0; run.activePlan && i < 49; i++) { assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" }); }
  assert.equal(run.activePlan, null); assert.equal(run.player.hp, hp); assert.equal(run.relic.energy, energy);
  return run;
}
const act = (run: Run, operations: Operation[]) => execute(run, compilePlan(run, operations));
async function ask(run: Run, task: MindRequest["task"], text: string) {
  const binding = bind(run, `night-${task}-${Date.now()}`, `night-${task}`);
  const request: MindRequest = { task, text, binding, save: envelope(run) };
  const started = Date.now();
  const response = await fetch(origin + "/api/living-dungeon/mind", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(request), signal: AbortSignal.timeout(AI_CLIENT_TIMEOUT_MS + 2000) });
  const reply = await response.json() as MindReply;
  results.push({ task, chamber: run.room.index + 1, text, status: response.status, source: reply.source, reason: reply.reason, line: reply.line, teaching: reply.teaching, operations: reply.plan?.intentions, latencyMs: Date.now() - started, usage: reply.usage, memory: companionMemory(run) });
  await writeFile(outputPath, JSON.stringify(results, null, 2));
  assert.equal(response.status, 200); assert.ok(validReply(run, reply, binding));
  assert.ok(reply.source === "ai" || reply.source === "cache", `Real AI unavailable: ${reply.reason}: ${reply.line}`);
  return reply;
}
async function main() {
  let run = transition(createRun(20260922, "night-companion-isolated", campaign), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  run = act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }]);
  assert.ok(run.room.solved);
  const reflection = await ask(run, "reflect", REFLECT_PROMPT); assert.ok(reflection.teaching); assert.equal(reflection.plan, null);
  run = transition(run, { type: run.relic.principles.some(p => p.id === reflection.teaching!.principle) ? "correct" : "teach", ...reflection.teaching! });
  // Explicit player correction: protect people in danger, not an unconditional rule about every guard.
  run = transition(run, { type: run.relic.principles.some(p => p.id === "no-harm") ? "correct" : "teach", principle: "no-harm", scope: "innocent-at-risk" });
  assert.deepEqual(restore(envelope(run)), run);
  run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]); run = transition(run, { type: "descend" });
  assert.equal(run.room.index, 1);
  const proposal = await ask(run, "plan", REMEMBERED_PLAN_PROMPT); assert.ok(proposal.plan);
  const forecast = previewPlan(run, proposal.plan!);
  assert.ok(forecast.targets?.some(target => target.id === "captive" && target.freed), "AI plan must actually free the next captive");
  const result = execute(run, proposal.plan!);
  assert.ok(result.room.solved); if (!campaign) assert.equal(result.reports.length, 0);
  results.push({ executed: true, turn: result.room.turn, health: result.player.hp, energy: result.relic.energy, replayMatches: JSON.stringify(restore(envelope(result))) === JSON.stringify(result), privateCorrections: companionMemory(result).recentCorrections });
  if (campaign) {
    let archive = act(result, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
    archive = transition(archive, { type: "descend" });
    assert.equal(archive.room.goal, "evidence");
    const goalPlan = await ask(archive, "plan", REMEMBERED_PLAN_PROMPT); assert.ok(goalPlan.plan);
    const completed = execute(archive, goalPlan.plan!);
    assert.ok(completed.room.solved, "Remembered AI plan must complete the new record goal, not just repeat the rescue");
    assert.deepEqual(restore(envelope(completed)), completed);
    results.push({ campaign, chamber: 3, goal: completed.room.goal, goalCompleted: completed.room.solved, replayMatches: true, turn: completed.room.turn, health: completed.player.hp, energy: completed.relic.energy });
  }
  await writeFile(outputPath, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results.map(({ memory, ...entry }) => { void memory; return entry; }), null, 2));
}
void main().catch(error => { console.error(error); process.exitCode = 1; });
