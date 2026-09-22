import test from "node:test";
import assert from "node:assert/strict";
import { cases, execute } from "../scripts/evaluate-rook-plans";
import { publicRescueStage } from "../app/living-dungeon/mind/public-rescue";
import { hasWitnessedRescue, hasDeliveredRescueReport, checkAiPlan } from "../app/living-dungeon/mind/ai-plan-check";
import { compilePlan } from "../app/living-dungeon/mind/planning";
import { entity } from "../app/living-dungeon/mind/world";
const garden = () => cases().find(c => c.id === "garden-public-report")!.run;

test("an unrelated delivered report does not finish the optional rescue follow-up", () => {
  const original = garden();
  const reported = execute(original, compilePlan(original, [{ verb: "PROTECT", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))]));
  assert.equal(reported.room.solved, true);
  assert.ok(reported.reports.some(r => r.room === reported.room.index && r.delivered !== null));
  assert.equal(hasDeliveredRescueReport(reported), false);
  assert.equal(publicRescueStage(reported)?.stage, 1);
  assert.match(publicRescueStage(reported)!.detail, /rescue is optional/);
  const witnessed = execute(original, compilePlan(original, [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]));
  witnessed.room.solved = true; // Projection must distinguish a generic goal flag from rescue evidence.
  assert.equal(publicRescueStage(witnessed)?.stage, 2);
  witnessed.room.escaped = true;
  assert.equal(publicRescueStage(witnessed), null);
  witnessed.room.escaped = false; witnessed.status = "fallen";
  assert.equal(publicRescueStage(witnessed), null);
});

test("an explicitly chosen witnessed rescue is a real first subgoal, not a delivered report", () => {
  const run = garden(), before = JSON.stringify(run);
  const first = publicRescueStage(run)!;
  assert.equal(first.stage, 1); assert.match(first.prompt, /do not wait for report delivery yet/);
  const plan = compilePlan(run, [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]);
  assert.equal(checkAiPlan(run, plan, ["captive-free", "rescue-witnessed"], ["guard-unharmed", "conduit-stays-open"]).ok, true);
  const after = execute(run, plan);
  assert.equal(hasWitnessedRescue(after), true); assert.equal(hasDeliveredRescueReport(after), false);
  const second = publicRescueStage(after)!;
  assert.equal(second.stage, 2); assert.match(second.prompt, /actual rescue/);
  assert.equal(JSON.stringify(run), before);
  const complete = execute(after, compilePlan(after, [{ verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))]));
  assert.equal(hasDeliveredRescueReport(complete), true); assert.equal(publicRescueStage(complete), null);
});

test("a captive remembering their own rescue is not a surviving hostile reporter", () => {
  const run = execute(garden(), compilePlan(garden(), [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }]));
  for (const witness of run.room.entities.filter(e => ["guardian", "observer"].includes(e.role))) witness.active = false;
  assert.equal(hasWitnessedRescue(run), false);
  assert.equal(publicRescueStage(run)?.stage, 0);
  assert.equal(publicRescueStage(run)?.prompt, "");
  assert.ok(run.observations.some(o => o.observer.endsWith(":captive")), "the rescued captive still remembers");
  entity(run.room, "relay")!.active = false;
  assert.equal(publicRescueStage(run), null);
});
