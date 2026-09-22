import { createRun, transition } from "../../app/living-dungeon/mind/engine";
import { FIRST_EXPEDITION } from "../../app/living-dungeon/mind/campaign";
import { compilePlan } from "../../app/living-dungeon/mind/planning";
import { reportingStatus } from "../../app/living-dungeon/mind/report-status";
import type { Run, Operation } from "../../app/living-dungeon/mind/types";
function act(run: Run, ops: Operation[]) {
  run = transition(run, { type: "commit", plan: compilePlan(run, ops) });
  if (!run.activePlan) throw new Error("Fixture plan rejected");
  for (let step = 0; run.activePlan && step < 49; step++) {
    if (run.activePlan.interrupted) throw new Error(run.activePlan.interrupted);
    run = transition(run, { type: "step" });
  }
  return run;
}
export function reportJourney() {
  let run = transition(createRun(20260922, "public-report-status", FIRST_EXPEDITION), { type: "teach", principle: "no-harm", scope: "innocent-at-risk" });
  run = act(run, [{ verb: "EXTINGUISH_LIGHT", target: "light" }, { verb: "DISTRACT", target: "distraction" }, { verb: "RELEASE", target: "captive" }, { verb: "MOVE", at: { x: 8, y: 7 } }]);
  run = transition(run, { type: "descend" });
  const empty = run;
  run = act(run, [{ verb: "STORM", target: "guardian" }]);
  const seen = run;
  let pending: Run | null = null;
  for (let step = 0; !reportingStatus(run).currentDelivered && step < 18; step++) {
    if (reportingStatus(run).pending) pending = run;
    run = act(run, [{ verb: "WAIT" }]);
  }
  if (!pending || !reportingStatus(run).currentDelivered) throw new Error("Fixture did not produce a pending and delivered report");
  const delivered = run;
  const closed = act(run, [{ verb: "INTERRUPT_REPORT", target: "relay" }]);
  return { empty, seen, pending, delivered, closed };
}
