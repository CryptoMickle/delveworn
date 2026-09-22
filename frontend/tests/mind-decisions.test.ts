import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { createRun as createV5, transition as stepV5 } from "../app/living-dungeon/mind/legacy-v5/engine";
import { envelope as envelopeV5 } from "../app/living-dungeon/mind/legacy-v5/storage";
import { bind as bindV5 } from "../app/living-dungeon/mind/legacy-v5/protocol";
import { decodeSave, envelope } from "../app/living-dungeon/mind/storage";
import { compilePlan, generalizeManeuver, previewPlan, suggestedBoundary } from "../app/living-dungeon/mind/planning";
import { rescueComparisons, rescueMemory, rescueName, reportTrail } from "../app/living-dungeon/mind/decisions";
import { prepareReport, deliverReports } from "../app/living-dungeon/mind/knowledge";
import { buildRoom, entity } from "../app/living-dungeon/mind/world";
import { hash } from "../app/living-dungeon/mind/protocol";
import type { Operation, Plan, Run } from "../app/living-dungeon/mind/types";

const fresh = (seed = 812) => transition(createRun(seed, `decisions-${seed}`), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
function execute(run: Run, plan: Plan) {
  const forecast = previewPlan(run, plan);
  assert.ok(forecast.legal, forecast.reason ?? "");
  const health = run.player.hp - forecast.healthCost, energy = run.relic.energy - forecast.energyCost;
  run = transition(run, { type: "commit", plan });
  assert.ok(run.activePlan);
  for (let steps = 0; run.activePlan && steps < 49; steps++) { run = transition(run, { type: "step" }); assert.equal(run.activePlan?.interrupted ?? null, null); }
  assert.equal(run.activePlan, null);
  assert.equal(run.player.hp, health); assert.equal(run.relic.energy, energy);
  return run;
}
const act = (run: Run, operations: Operation[]) => execute(run, compilePlan(run, operations));

test("three honest rescue tradeoffs survive different seeds and match actual execution", () => {
  for (const seed of [1, 42, 812, 2099, 4294967295]) {
    const run = fresh(seed), choices = rescueComparisons(run);
    assert.equal(choices.length, 3);
    const [direct, dark, quiet] = choices;
    assert.deepEqual(choices.map(c => [c.plan.steps.length, c.forecast.healthCost, c.forecast.energyCost]), [[10, 3, 0], [11, 0, 0], [13, 0, 2]]);
    assert.ok(direct.forecast.observations.some(n => n.includes("Gary")));
    assert.ok(dark.forecast.observations.some(n => n.includes("Gary")));
    assert.ok(!quiet.forecast.observations.some(n => n.includes("Gary")));
    for (const choice of choices) {
      const result = execute(run, choice.plan);
      assert.ok(entity(result.room, "captive")?.freed);
      assert.equal(entity(result.room, "guardian")?.hp, 12);
      assert.deepEqual(decodeSave(JSON.stringify(envelope(result))), result);
    }
  }
});

test("comparison omits an unaffordable or fatal rescue rather than advertising a partial success", () => {
  const run = fresh(); run.relic.energy = 0; run.player.hp = 3;
  const choices = rescueComparisons(run);
  assert.deepEqual(choices.map(c => c.title), ["Use the darkness"]);
});

test("v5 approved rescue retains its cost mid-plan; new guards apply from the following room", () => {
  let old = stepV5(createV5(812, "old-approved"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  const provisional = { ...old, balanceFromRoom: 1 } as unknown as Run;
  const plan = compilePlan(provisional, [{ verb: "RELEASE", target: "captive" }]); plan.binding = bindV5(old);
  old = stepV5(old, { type: "commit", plan }); old = stepV5(old, { type: "step" });
  let migrated = decodeSave(JSON.stringify(envelopeV5(old)))!;
  assert.equal(migrated.balanceFromRoom, 1); assert.equal(migrated.balancedAt, old.revision);
  while (old.activePlan) {
    old = stepV5(old, { type: "step" }); migrated = transition(migrated, { type: "step" });
    assert.deepEqual(migrated.room, old.room); assert.deepEqual(migrated.player, old.player);
    assert.deepEqual(decodeSave(JSON.stringify(envelope(migrated))), migrated);
  }
  assert.equal(migrated.player.hp, 40);
  migrated = act(migrated, [{ verb: "MOVE", at: { x: 8, y: 7 } }]); migrated = transition(migrated, { type: "descend" });
  assert.equal(migrated.room.index, migrated.balanceFromRoom);
  const direct = compilePlan(migrated, [{ verb: "RELEASE", target: "captive" }]);
  assert.ok(previewPlan(migrated, direct).healthCost > 0);
  const result = execute(migrated, direct);
  assert.deepEqual(decodeSave(JSON.stringify(envelope(result))), result);
});

test("migration boundaries and stale plan bindings cannot be forged", () => {
  const run = fresh(); const plan = compilePlan(run, [{ verb: "RELEASE", target: "captive" }]);
  const altered = { ...run, balanceFromRoom: 1 };
  assert.equal(transition(altered, { type: "commit", plan }), altered);
  for (const marker of [-1, 0.5, 99]) {
    const { checksum: unused, ...data } = envelope(run); void unused;
    const altered = { ...data, balancedAt: marker };
    assert.equal(decodeSave(JSON.stringify({ ...altered, checksum: hash(altered) })), null);
  }
});

test("Tilly recalls an actual rescue, preserves the custom name, and applies a changed boundary", () => {
  let run = execute(fresh(), rescueComparisons(fresh())[1].plan);
  assert.match(rescueMemory(run)!.summary, /Milo.*darkness.*Gary unharmed/);
  assert.equal(rescueName(run), "Rescue in the dark");
  run = transition(run, { type: "save-maneuver", name: "My own way", boundary: suggestedBoundary(run) });
  run = act(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]); run = transition(run, { type: "descend" });
  assert.equal(rescueMemory(run)!.maneuver!.name, "My own way");
  let plan = generalizeManeuver(run, run.relic.maneuvers[0]);
  assert.ok(previewPlan(run, plan).legal); assert.equal(plan.boundary, "no-harm");
  const withStorm = [{ verb: "STORM" as const, target: "guardian" }, ...plan.intentions!];
  assert.equal(previewPlan(run, compilePlan(run, withStorm, { boundary: plan.boundary })).legal, false);
  run = transition(run, { type: "correct-maneuver", id: run.relic.maneuvers[0].id, boundary: "free-target" });
  plan = generalizeManeuver(run, run.relic.maneuvers[0]);
  assert.equal(plan.boundary, "free-target");
  assert.ok(previewPlan(run, compilePlan(run, withStorm, { boundary: plan.boundary })).legal);
  assert.equal(run.reports.length, 0, "private memory changes are not reports");
  assert.deepEqual(decodeSave(JSON.stringify(envelope(run))), run);
});

test("Tilly distinguishes a violent rescue from sparing the guard", () => {
  const run = act(fresh(), [{ verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" }, { verb: "RELEASE", target: "captive" }]);
  assert.equal(rescueMemory(run)!.violent, true); assert.match(rescueMemory(run)!.summary, /struck Gary/);
  assert.equal(rescueName(run), "Lightning rescue");
});

test("the report chain separates sight, stopped reports, delivery and an actual defence", () => {
  const run = act(fresh(), [{ verb: "STORM", target: "guardian" }]);
  let rows = reportTrail(run); assert.ok(rows.length); assert.ok(rows.every(r => !r.delivered && !r.causesDefence));
  assert.ok(rows.every(r => /not delivered/.test(r.status)));
  assert.ok(prepareReport(run, "guardian"));
  assert.ok(reportTrail(run).some(r => r.status === "Report on its way"));
  run.reports[0].intercepted = true;
  assert.ok(reportTrail(run).some(r => r.status === "Report stopped"));
  assert.ok(prepareReport(run, "guardian")); deliverReports(run, "guardian");
  const delivered = run.reports.find(r => r.delivered !== null)!;
  rows = reportTrail(run); assert.ok(rows.some(r => r.delivered)); assert.ok(rows.every(r => !r.causesDefence));
  run.room = buildRoom(run.seed, 11, [], []); run.history[11] = "echo";
  run.room.components = [{ id: "storm-ward", theory: "storm", cost: 2, confidence: 0.7, sources: [delivered.id] }];
  rows = reportTrail(run);
  assert.ok(rows[0].causesDefence); assert.match(rows[0].effect, /Storm/);
  assert.ok(rows.every(r => !/Learned:/.test(r.action)));
});
