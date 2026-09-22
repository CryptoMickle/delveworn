import test from "node:test";
import assert from "node:assert/strict";
import { cases, execute } from "../scripts/evaluate-rook-plans";
import { compilePlan, previewPlan } from "../app/living-dungeon/mind/planning";
import { rescuePreview } from "../app/living-dungeon/mind/rescue-preview";
import { hasDeliveredRescueReport } from "../app/living-dungeon/mind/rescue-evidence";
import { entity } from "../app/living-dungeon/mind/world";
import type { Operation } from "../app/living-dungeon/mind/types";
const rescue: Operation[] = [{ verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }];
const delivery: Operation[] = [{ verb: "MOVE", at: { x: 8, y: 1 } }, { verb: "REPORT", target: "guardian" }, ...Array.from({ length: 8 }, () => ({ verb: "WAIT" as const }))];
const garden = () => cases(42).find(c => c.id === "garden-public-report")!.run;

test("preview names the actual rescue witness, not the scribe named in AI prose or the captive", () => {
  const run = garden(), original = JSON.stringify(run);
  const plan = compilePlan(run, rescue), preview = previewPlan(run, plan);
  const after = execute(run, plan);
  assert.deepEqual(preview.rescue, rescuePreview(run, after));
  assert.deepEqual(preview.rescue?.witnesses, [{ name: "Velvet Rot · Zombie", newlySeen: true, available: true }]);
  assert.equal(preview.rescue?.deliveredAfter, false);
  assert.equal(preview.rescue?.freedNow, true);
  assert.equal(JSON.stringify(run), original);
});

test("delivery preview distinguishes an existing rescue witness from a new observation", () => {
  const initial = garden(), run = execute(initial, compilePlan(initial, rescue));
  const plan = compilePlan(run, delivery), preview = previewPlan(run, plan), after = execute(run, plan);
  assert.equal(preview.rescue?.freedNow, false);
  assert.equal(preview.rescue?.deliveredBefore, false);
  assert.equal(preview.rescue?.deliveredAfter, true);
  assert.ok(preview.rescue?.witnesses.every(w => !w.newlySeen));
  assert.equal(hasDeliveredRescueReport(after), true);
  assert.equal(previewPlan(after, compilePlan(after, [{ verb: "WAIT" }])).rescue, undefined, "do not keep announcing an old delivery");
});

test("hidden rescues, defeated witnesses and a closed conduit keep distinct meanings", () => {
  const c = cases().find(c => c.id === "milo-hidden-rescue")!;
  const hidden = previewPlan(c.run, compilePlan(c.run, c.reference)).rescue!;
  assert.deepEqual(hidden.witnesses, []);
  assert.equal(hidden.deliveredAfter, false);
  const initial = garden(), run = execute(initial, compilePlan(initial, rescue));
  const closed = previewPlan(run, compilePlan(run, [{ verb: "INTERRUPT_REPORT", target: "relay" }])).rescue!;
  assert.equal(closed.routeOpen, false); assert.equal(closed.deliveredAfter, false);
  const defeated = structuredClone(run); entity(defeated.room, "guardian")!.active = false;
  assert.equal(rescuePreview(run, defeated)?.witnesses[0].available, false);
});
