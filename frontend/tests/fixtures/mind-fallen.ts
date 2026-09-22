import assert from "node:assert/strict";
import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { compilePlan } from "../../app/living-dungeon/mind/planning";

/** A replayable death during a still-unfinished plan, with no fabricated state. */
export function fallenJourney() {
  let run = transition(createRun(42, "fallen-guard"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  const plan = compilePlan(run, [{ verb: "MOVE", at: { x: 6, y: 5 } }, ...Array.from({ length: 15 }, () => ({ verb: "WAIT" as const }))]);
  run = transition(run, { type: "commit", plan });
  for (let i = 0; run.status === "playing" && run.activePlan && i < 40; i++) run = transition(run, { type: "step" });
  assert.equal(run.status, "fallen");
  assert.ok(run.activePlan && run.activePlan.cursor < run.activePlan.plan.steps.length);
  return run;
}
