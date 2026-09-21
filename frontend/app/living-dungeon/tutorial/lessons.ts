import { createRun, transition } from "../mind/engine";
import { compilePlan, generalizeManeuver, previewPlan, suggestions } from "../mind/planning";
import { entity } from "../mind/world";
import { PRINCIPLES } from "../mind/catalogue";
import type { Command, Operation, Plan, Run } from "../mind/types";

export const LESSONS = ["Read the room", "Ask, check, act", "Teach and correct", "Who saw you?", "Change your strategy"];

export function startTutorial(): Run { return createRun(812, "living-dungeon-tutorial"); }

/** Prepared practice scenes use accepted commands, so they can be replayed by the AI service.
 * They never read or write an expedition save. Skipped travel is labelled in the tutorial.
 */
function accept(run: Run, command: Command): Run {
  const next = transition(run, command);
  if (next === run) throw new Error("This practice scene could not be prepared.");
  return next;
}
export function performPracticePlan(run: Run, plan: Plan): Run {
  if (!previewPlan(run, plan).legal) throw new Error("This practice plan is no longer possible.");
  run = accept(run, { type: "commit", plan });
  for (let i = 0; run.activePlan && i < 50; i++) {
    run = accept(run, { type: "step" });
    if (run.activePlan?.interrupted || run.status !== "playing") throw new Error("This practice scene needs a restart.");
  }
  if (run.activePlan) throw new Error("This practice plan did not finish.");
  return run;
}
function perform(run: Run, operations: Operation[]): Run { return performPracticePlan(run, compilePlan(run, operations)); }

function nextRoom(run: Run): Run {
  if (!entity(run.room, "captive")?.freed) {
    const learned = run.relic.maneuvers[0];
    const reused = learned ? generalizeManeuver(run, learned) : null;
    const plan = reused && previewPlan(run, reused).legal ? reused : compilePlan(run, suggestions(run)[0].operations, { boundary: "no-harm" });
    run = performPracticePlan(run, plan);
  }
  run = perform(run, [{ verb: "MOVE", at: { x: 8, y: 7 } }]);
  return accept(run, { type: "descend" });
}

export function correctionScene(from: Run): Run {
  let run = from;
  while (run.room.index < 2) run = nextRoom(run);
  return run;
}

export function correctLesson(run: Run): Run {
  const principle = run.relic.principles[0];
  if (!principle || !run.relic.misunderstanding) return run;
  let next = accept(run, { type: "correct", principle: principle.id, scope: PRINCIPLES[principle.id].scope });
  const learned = next.relic.maneuvers[0];
  if (learned) next = accept(next, { type: "correct-maneuver", id: learned.id, boundary: "no-harm" });
  return next;
}

export function witnessScene(from: Run): Run {
  let run = from;
  if (run.relic.misunderstanding) run = correctLesson(run);
  while (run.room.index < 4) run = nextRoom(run);
  return run;
}

export function witnessPlan(run: Run, closeRoute: boolean): Plan {
  return compilePlan(run, [
    ...(closeRoute ? [{ verb: "INTERRUPT_REPORT" as const, target: "relay" }] : []),
    { verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" },
  ], { name: closeRoute ? "Close the conduit, then use Storm" : "Use Storm in sight of the witness" });
}

/** A labelled example expedition with corroborated reports, never attributed to the learner.
 * One sighting is deliberately NOT enough to conjure a boss defense.
 */
export function echoScene(): Run {
  let run = accept(createRun(812, "tutorial-example-expedition"), { type: "teach", principle: "protect", scope: "innocent-at-risk" });
  for (let room = 0; room < 11; room++) {
    if (run.relic.misunderstanding) run = correctLesson(run);
    if ([4, 5, 7, 10].includes(room)) run = perform(run, [{ verb: "STORM", target: "guardian" }, { verb: "STORM", target: "guardian" }]);
    run = nextRoom(run);
  }
  if (!run.room.components.some(c => c.id === "storm-ward")) throw new Error("The example has no Storm Ward to explain.");
  return run;
}

export function echoPlan(run: Run, hidden: boolean): Plan {
  return compilePlan(run, hidden
    ? [...(run.room.light ? [{ verb: "EXTINGUISH_LIGHT" as const, target: "light" }] : []), { verb: "HIDE" }, { verb: "ATTACK", target: "guardian" }]
    : [{ verb: "STORM", target: "guardian" }], { name: hidden ? "Hide and strike with steel" : "Use Storm against the ward" });
}

export function roomStormReports(run: Run) {
  return run.reports.filter(r => r.room === run.room.index && r.claim === "storm" && r.delivered !== null && !r.intercepted);
}
