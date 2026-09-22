import { entity } from "./world";
import type { Run } from "./types";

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

