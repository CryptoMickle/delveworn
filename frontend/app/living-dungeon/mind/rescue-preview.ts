import { entityName } from "./identities";
import { hasDeliveredRescueReport } from "./rescue-evidence";
import { entity } from "./world";
import type { RescuePreview, Run } from "./types";

/** Read the same simulated public facts as the goal check, never the AI's prose. */
export function rescuePreview(before: Run, after: Run): RescuePreview | undefined {
  const captive = entity(after.room, "captive");
  if (!captive?.freed) return;
  const freedNow = !entity(before.room, "captive")?.freed;
  const deliveredBefore = hasDeliveredRescueReport(before), deliveredAfter = hasDeliveredRescueReport(after);
  if (!freedNow && deliveredBefore === deliveredAfter && (after.room.goal !== "story" || deliveredBefore)) return;
  const releaseIds = new Set(after.facts.filter(f => f.room === after.room.index && !f.private && f.kind === "release" && f.operation?.verb === "RELEASE" && f.operation.target === "captive").map(f => f.id));
  const oldObservationIds = new Set(before.observations.map(o => o.id));
  const witnesses = after.room.entities.filter(e => ["guardian", "observer"].includes(e.role)).flatMap(w => {
    const seen = after.observations.filter(o => o.room === after.room.index && o.observer === `${after.room.index}:${w.id}` && releaseIds.has(o.factId));
    return seen.length ? [{ name: entityName(after.room, w), newlySeen: seen.some(o => !oldObservationIds.has(o.id)), available: w.active && w.hp > 0 }] : [];
  });
  return { freedNow, witnesses, deliveredBefore, deliveredAfter, routeOpen: !!entity(after.room, "relay")?.active };
}
