import test from "node:test";
import assert from "node:assert/strict";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { compilePlan } from "../app/living-dungeon/mind/planning";
import { checkAiPlan, hasDeliveredRescueReport } from "../app/living-dungeon/mind/ai-plan-check";
import { prepareReport, deliverReports } from "../app/living-dungeon/mind/knowledge";
import type { Run, Operation } from "../app/living-dungeon/mind/types";
const fresh = () => transition(createRun(8, "rescue-report-proof"), { type: "teach", principle: "no-harm", scope: "always" });
function act(run: Run, operations: Operation[]) {
  run = transition(run, { type: "commit", plan: compilePlan(run, operations) });
  assert.ok(run.activePlan);
  while (run.activePlan) { assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" }); }
  return run;
}
function publicRescue() {
  const run = act(fresh(), [{ verb: "RELEASE", target: "captive" }]);
  assert.ok(prepareReport(run, "guardian"));
  return run;
}
test("a free captive and a delivered unrelated report do not prove a witnessed rescue", () => {
  let run = act(fresh(), [{ verb: "STORM", target: "guardian" }]);
  assert.ok(prepareReport(run, "guardian")); deliverReports(run, "guardian");
  run = act(run, [{ verb: "RELEASE", target: "captive" }]);
  const plan = compilePlan(run, [{ verb: "WAIT" }]);
  assert.equal(checkAiPlan(run, plan, ["captive-free", "report-delivered"], []).ok, true);
  assert.equal(checkAiPlan(run, plan, ["rescue-report-delivered"], []).ok, false);
  assert.equal(hasDeliveredRescueReport(run), false);
});
test("a queued rescue observation is not delivered; its real source chain proves arrival", () => {
  const run = publicRescue();
  assert.equal(hasDeliveredRescueReport(run), false);
  deliverReports(run, "guardian");
  assert.equal(hasDeliveredRescueReport(run), true);
  assert.equal(checkAiPlan(run, compilePlan(run, [{ verb: "WAIT" }]), ["rescue-report-delivered"], []).ok, true);
  run.reports.forEach(r => { r.intercepted = true; });
  assert.equal(hasDeliveredRescueReport(run), false);
});
test("another room, another witness, private facts and invented mercy cannot satisfy rescue reporting", () => {
  const run = publicRescue(); deliverReports(run, "guardian");
  const before = JSON.stringify(run);
  assert.equal(hasDeliveredRescueReport(run, run.room.index + 1), false);
  for (const change of [
    (r: Run) => { r.reports.forEach(report => { report.originator = "0:observer"; }); },
    (r: Run) => { r.facts.filter(f => f.kind === "release").forEach(f => { f.private = true; }); },
    (r: Run) => { r.facts.filter(f => f.kind === "release").forEach(f => { f.operation = { verb: "PLANT_EVIDENCE", target: "evidence", signature: "mercy" }; }); },
  ]) { const altered = structuredClone(run); change(altered); assert.equal(hasDeliveredRescueReport(altered), false); }
  assert.equal(JSON.stringify(run), before);
});
