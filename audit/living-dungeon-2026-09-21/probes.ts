// Audit probes, not new game rules. Uses separate runs and a mocked provider.
import { createRun, transition } from "../../frontend/app/living-dungeon/mind/engine";
import { compilePlan, previewPlan, suggestions, canSaveManeuver } from "../../frontend/app/living-dungeon/mind/planning";
import { entity, canSee, playerEntity } from "../../frontend/app/living-dungeon/mind/world";
import { traceSources } from "../../frontend/app/living-dungeon/mind/knowledge";
import { bind } from "../../frontend/app/living-dungeon/mind/protocol";
import { envelope } from "../../frontend/app/living-dungeon/mind/storage";
import { interpretMind } from "../../frontend/app/living-dungeon/mind/ai.server";
import type { Command, Operation, Run } from "../../frontend/app/living-dungeon/mind/types";

function cmd(run: Run, command: Command) {
  const next = transition(run, command);
  if (next === run) throw new Error(`Rejected ${JSON.stringify(command)}`);
  return next;
}
function act(run: Run, operations: Operation[]) {
  const plan = compilePlan(run, operations);
  const preview = previewPlan(run, plan);
  if (!preview.legal) throw new Error(preview.reason ?? "Illegal preview");
  run = cmd(run, { type: "commit", plan });
  for (let i = 0; run.activePlan && i < 49; i++) {
    run = cmd(run, { type: "step" });
    if (run.activePlan?.interrupted) throw new Error(run.activePlan.interrupted);
  }
  return run;
}
const results: Record<string, unknown> = {};
let violent = cmd(createRun(812, "audit-violent"), { type: "teach", principle: "survive", scope: "no-one-else-hurt" });
const kills: unknown[] = [];
for (let room = 0; room < 2; room++) {
  violent = act(violent, [{ verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" }]);
  kills.push({ chamber: room + 1, guardHP: entity(violent.room, "guardian")!.hp, guardActive: entity(violent.room, "guardian")!.active });
  violent = act(violent, [{ verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
  violent = cmd(violent, { type: "descend" });
}
results.scriptedMisunderstanding = { priorGuards: kills, room: violent.room.index + 1, learned: violent.relic.principles[0], line: violent.relic.line, guardianShield: entity(violent.room, "guardian")!.protected };
const entry = violent.facts.findLast(f => f.kind === "room")!;
results.turnNumbering = { displayedRoomTurn: violent.room.turn, globalTick: violent.tick, trace: traceSources(violent, [entry.id])[0] };

let rescue = cmd(createRun(812, "audit-memory"), { type: "teach", principle: "no-harm", scope: "always" });
rescue = act(rescue, suggestions(rescue)[0].operations);
const beforeWalking = { canRemember: canSaveManeuver(rescue), sequence: rescue.lastSequence?.steps.filter(s => s.verb !== "MOVE") };
rescue = act(rescue, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
results.lostManeuver = { beforeWalking, afterWalking: { canRemember: canSaveManeuver(rescue), sequence: rescue.lastSequence?.steps } };

let hidden = cmd(createRun(812, "audit-hidden"), { type: "teach", principle: "survive", scope: "always" });
hidden = act(hidden, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "MOVE", at: { x: 6, y: 2 } }, { verb: "HIDE" }]);
const player = playerEntity(hidden.room);
results.visibility = { player: { x: player.x, y: player.y }, tick: hidden.tick, hiddenUntil: hidden.player.hiddenUntil, amberAtPlayer: hidden.room.entities.some(e => canSee(hidden.room, e, player, hidden.player.hiddenUntil >= hidden.tick)), actualWitnessCanSeePlayer: hidden.room.entities.some(e => canSee(hidden.room, e, player, hidden.player.hiddenUntil >= hidden.tick)) };

let active = cmd(createRun(812, "audit-inspect"), { type: "teach", principle: "no-harm", scope: "always" });
active = cmd(active, { type: "commit", plan: compilePlan(active, suggestions(active)[0].operations) });
const previousPlan = active.activePlan!.plan.name;
active = cmd(active, { type: "act", operation: { verb: "OBSERVE", target: "guardian" } });
results.examineCancelsPlan = { previousPlan, after: active.activePlan, notice: active.notice, turns: active.room.turn };

let choiceRun = cmd(createRun(812, "audit-autonomy"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
for (let i = 0; i < 8; i++) {
  choiceRun = act(choiceRun, [{ verb: "RETREAT" }]);
  choiceRun = cmd(choiceRun, { type: "descend" });
}
const moveForecast = previewPlan(choiceRun, compilePlan(choiceRun, [{ verb: "MOVE", at: { x: 2, y: 5 } }]));
const beforeChoice = choiceRun;
choiceRun = act(choiceRun, [{ verb: "MOVE", at: { x: 2, y: 5 } }]);
results.autonomousCosts = { chamber: beforeChoice.room.index + 1, title: beforeChoice.room.title, potions: beforeChoice.player.potions, initialEnergy: beforeChoice.relic.energy, steps: moveForecast.steps.map(s => ({ description: s.description, energy: s.energy, hp: s.hp, energyChanges: s.energyChanges })), newFacts: choiceRun.facts.slice(beforeChoice.facts.length).map(f => ({ actor: f.actor, text: f.text })) };

const idleForecast = previewPlan(beforeChoice, compilePlan(beforeChoice, [{ verb: "OBSERVE", target: "exit" }]));
results.scribeWarningForFreeExamine = { complications: idleForecast.complications, steps: idleForecast.steps.map(s => s.operation) };

const longRun = cmd(createRun(812, "audit-long-plan"), { type: "teach", principle: "no-harm", scope: "always" });
const desired: Operation[] = [{ verb: "MOVE", at: { x: 8, y: 7 } }, { verb: "MOVE", at: { x: 2, y: 1 } }, { verb: "MOVE", at: { x: 8, y: 7 } }, { verb: "MOVE", at: { x: 2, y: 1 } }, { verb: "RELEASE", target: "captive" }];
const truncated = compilePlan(longRun, desired);
results.truncatedPlan = { desired, compiledSteps: truncated.steps.length, retainedRelease: truncated.steps.some(s => s.verb === "RELEASE"), legal: previewPlan(longRun, truncated).legal, reason: previewPlan(longRun, truncated).reason, outcome: previewPlan(longRun, truncated).outcome };

async function main() {
  let sent: any;
  const request = { task: "director" as const, text: "", binding: bind(rescue, "audit-director", "audit-director"), save: envelope(rescue) };
  await interpretMind(request, rescue, new Request("https://delveworn.app/api/living-dungeon/mind"), {
    env: { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "audit-mock-no-real-key" }, authorize: async () => "allowed",
    fetchImpl: async (_url, init) => {
      sent = JSON.parse(JSON.parse(init!.body as string).input[0].content[0].text);
      return Response.json({ output_text: JSON.stringify({ principle: "none", scope: "always", steps: [], boundary: "none", family: "garden", line: "Another path waits.", clarification: false }) });
    },
  });
  results.directorInput = { task: sent.task, fields: Object.keys(sent), privatePrinciples: sent.privateRelic?.principles ?? [], privateManeuvers: sent.privateRelic?.maneuvers ?? [], deliveredReports: sent.antagonistKnowledge.reports.length, realProviderCalled: false };
  console.log(JSON.stringify(results, null, 2));
}
void main();
