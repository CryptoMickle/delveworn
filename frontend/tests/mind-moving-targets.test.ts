import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRun, transition } from "../app/living-dungeon/mind/engine";
import { FIRST_EXPEDITION } from "../app/living-dungeon/mind/campaign";
import { compilePlan, previewPlan } from "../app/living-dungeon/mind/planning";
import { envelope, restore } from "../app/living-dungeon/mind/storage";
import { entity } from "../app/living-dungeon/mind/world";
import type { Operation, Run, SaveEnvelope } from "../app/living-dungeon/mind/types";

function execute(run: Run, operations: Operation[]) {
  const plan = compilePlan(run, operations), forecast = previewPlan(run, plan);
  assert.equal(forecast.legal, true, forecast.reason ?? "");
  const hp = run.player.hp - forecast.healthCost, energy = run.relic.energy - forecast.energyCost;
  run = transition(run, { type: "commit", plan }); assert.ok(run.activePlan);
  for (let i = 0; run.activePlan && i < 49; i++) {
    assert.equal(run.activePlan.interrupted, null); run = transition(run, { type: "step" });
  }
  assert.equal(run.activePlan, null); assert.equal(run.player.hp, hp); assert.equal(run.relic.energy, energy);
  assert.deepEqual(restore(envelope(run)), run);
  return run;
}
function kiln(seed: number) {
  let run = transition(createRun(seed, `moving-${seed}`, FIRST_EXPEDITION), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  run = execute(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
  run = transition(run, { type: "descend" }); assert.equal(run.room.index, 1);
  return run;
}

test("an attack follows the guard's simulated movement instead of its old location", () => {
  for (const seed of [42, 43, 20260922]) {
    const run = kiln(seed), before = JSON.stringify(run);
    const desired: Operation[] = [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }, { verb: "ATTACK", target: "guardian" }, { verb: "RELEASE", target: "captive" }];
    const plan = compilePlan(run, desired);
    assert.deepEqual(plan.intentions, desired); assert.equal(JSON.stringify(run), before);
    const result = execute(run, desired);
    assert.ok(entity(result.room, "guardian")!.hp < entity(run.room, "guardian")!.hp);
    assert.equal(entity(result.room, "captive")!.freed, true);
  }
});

test("a chasing guard is attacked when it comes into reach, without walking past it", () => {
  const run = kiln(20260922);
  const plan = compilePlan(run, [{ verb: "ATTACK", target: "guardian" }]);
  const preview = previewPlan(run, plan);
  assert.equal(preview.legal, true, preview.reason ?? "");
  let simulated = run;
  for (const step of plan.steps) {
    if (step.verb === "MOVE") {
      const player = entity(simulated.room, "player")!, guard = entity(simulated.room, "guardian")!;
      assert.ok(Math.abs(player.x - guard.x) + Math.abs(player.y - guard.y) > 1, "Stop walking once the moving guard is in sword range");
    }
    simulated = transition(simulated, { type: "act", operation: step }, simulated.revision, false);
  }
  execute(run, [{ verb: "ATTACK", target: "guardian" }]);
});

test("unreachable targets and insufficient action budgets stop without executing a truncated chase", () => {
  const run = kiln(42), trapped = structuredClone(run);
  const guard = entity(trapped.room, "guardian")!;
  trapped.room.walls = [{ x: guard.x, y: guard.y }];
  const blocked = compilePlan(trapped, [{ verb: "ATTACK", target: "guardian" }]);
  assert.ok(blocked.steps.length <= 48); assert.equal(previewPlan(trapped, blocked).legal, false);
  const desired: Operation[] = Array.from({ length: 9 }, (_, i) => ({ verb: "MOVE", at: i % 2 ? { x: 2, y: 1 } : { x: 8, y: 7 } }));
  desired.push({ verb: "ATTACK", target: "guardian" });
  const long = compilePlan(run, desired);
  assert.ok(long.steps.length <= 48); assert.ok(long.problem); assert.equal(previewPlan(run, long).legal, false);
  assert.equal(transition(run, { type: "commit", plan: long }), run);
});

test("an approved old route keeps its exact saved steps while newly proposed routes improve", () => {
  const fixture = JSON.parse(readFileSync(new URL("./fixtures/mind-moving-72aa9a2.json", import.meta.url), "utf8")) as { before: SaveEnvelope; midPlan: SaveEnvelope; legacySteps: number; finalStateSha256: string };
  const before = restore(fixture.before)!;
  const improved = compilePlan(before, [{ verb: "ATTACK", target: "guardian" }]);
  assert.ok(improved.steps.length < fixture.legacySteps);
  let old = restore(fixture.midPlan)!;
  assert.equal(old.activePlan!.plan.steps.length, fixture.legacySteps);
  for (let i = 0; old.activePlan && i < 49; i++) {
    assert.equal(old.activePlan.interrupted, null); old = transition(old, { type: "step" });
  }
  assert.equal(createHash("sha256").update(JSON.stringify(old)).digest("hex"), fixture.finalStateSha256);
  assert.deepEqual(restore(envelope(old)), old);
});
