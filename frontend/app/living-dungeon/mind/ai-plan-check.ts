import { transition } from "./engine";
import { previewPlan } from "./planning";
import { entity } from "./world";
import type { Plan, Run } from "./types";

export const PLAN_GOALS = ["room-complete", "captive-free", "record-recovered", "report-delivered", "rescue-witnessed", "rescue-report-delivered", "conduit-closed"] as const;
export const PLAN_CONSTRAINTS = ["guard-unharmed", "captive-stays-bound", "conduit-stays-open"] as const;
export type PlanGoal = typeof PLAN_GOALS[number];
export type PlanConstraint = typeof PLAN_CONSTRAINTS[number];
const goalLabel: Record<PlanGoal, string> = { "room-complete": "complete the room", "captive-free": "free the captive", "record-recovered": "recover the record", "report-delivered": "deliver a witness report", "rescue-witnessed": "let a surviving guard or scribe witness the rescue", "rescue-report-delivered": "deliver a witness report of the rescue itself", "conduit-closed": "close the conduit" };
const constraintLabel: Record<PlanConstraint, string> = { "guard-unharmed": "leave the guard unharmed", "captive-stays-bound": "leave the captive bound", "conduit-stays-open": "keep the conduit open" };

export function hasWitnessedRescue(run: Run): boolean {
  return run.observations.some(o => {
    if (o.room !== run.room.index) return false;
    const witness = entity(run.room, o.observer.slice(o.observer.indexOf(":") + 1));
    const fact = run.facts.find(f => f.id === o.factId && f.room === run.room.index);
    return !!witness?.active && witness.hp > 0 && ["guardian", "observer"].includes(witness.role) && !!fact && !fact.private && fact.kind === "release" && fact.operation?.verb === "RELEASE" && fact.operation.target === "captive";
  });
}

/** A claim of mercy alone is not proof that the captive's release was witnessed. */
export function hasDeliveredRescueReport(run: Run, room = run.room.index): boolean {
  return run.reports.some(report => report.room === room && report.delivered !== null && !report.intercepted && report.observations.some(id => {
    const observation = run.observations.find(o => o.id === id && o.room === room && o.observer === report.originator);
    const fact = observation && run.facts.find(f => f.id === observation.factId && f.room === room);
    return !!fact && !fact.private && fact.kind === "release" && fact.operation?.verb === "RELEASE" && fact.operation.target === "captive";
  }));
}

/** Verify the AI's declared promises in a disposable simulation, never the player's run. */
export function checkAiPlan(run: Run, plan: Plan, goals: PlanGoal[], constraints: PlanConstraint[]) {
  const preview = previewPlan(run, plan);
  let after = run;
  for (const step of preview.steps) {
    if (step.interruption) break;
    after = transition(after, { type: "act", operation: step.operation }, after.revision, false);
  }
  const captive = entity(after.room, "captive"), guardian = entity(after.room, "guardian"), relay = entity(after.room, "relay");
  const completed: Record<PlanGoal, boolean> = {
    "room-complete": after.room.solved && !after.room.escaped,
    "captive-free": !!captive?.freed && captive.active,
    "record-recovered": after.facts.some(f => f.room === run.room.index && f.operation?.verb === "REVEAL_EVIDENCE"),
    "report-delivered": after.reports.some(r => r.room === run.room.index && r.delivered !== null && !r.intercepted),
    "rescue-witnessed": hasWitnessedRescue(after),
    "rescue-report-delivered": hasDeliveredRescueReport(after, run.room.index),
    "conduit-closed": !!relay && !relay.active,
  };
  const held: Record<PlanConstraint, boolean> = {
    "guard-unharmed": !!guardian && guardian.hp === entity(run.room, "guardian")?.hp,
    "captive-stays-bound": !!captive?.active && !captive.freed,
    "conduit-stays-open": !!relay?.active,
  };
  const unmet = goals.filter(goal => !completed[goal]);
  const violated = constraints.filter(constraint => !held[constraint]);
  const interruption = preview.steps.find(step => step.interruption)?.interruption;
  return {
    ok: preview.legal && !interruption && !unmet.length && !violated.length,
    reason: !preview.legal ? preview.reason : interruption ?? (unmet.length ? `These steps do not ${unmet.map(g => goalLabel[g]).join(" or ")}. Try a shorter part of that plan first.` : violated.length ? `These steps do not ${violated.map(c => constraintLabel[c]).join(" or ")}. Try a different approach.` : null),
    unmet, violated, completed, turns: after.room.turn - run.room.turn,
    healthCost: preview.healthCost, energyCost: preview.energyCost,
    // The repair sees what was actually witnessed, not a guessed claim of visibility.
    observations: after.observations.filter(o => o.room === run.room.index).slice(-32).map(o => ({ witness: o.observer.split(":").at(-1), claim: o.signature, action: after.facts.find(f => f.id === o.factId)?.operation?.verb })),
    reports: after.reports.filter(r => r.room === run.room.index).slice(-24).map(r => ({ witness: r.originator.split(":").at(-1), claim: r.claim, delivered: r.delivered !== null, intercepted: r.intercepted })),
    entities: after.room.entities.filter(e => ["guardian", "observer", "captive", "relay", "player"].includes(e.role)).map(e => ({ id: e.id, x: e.x, y: e.y, active: e.active, intent: e.intent })),
  };
}
