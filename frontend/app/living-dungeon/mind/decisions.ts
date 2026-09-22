import { COMPONENTS, THEORY_COPY } from "./catalogue";
import { entityName, witnessName, worldText } from "./identities";
import { compilePlan, previewPlan } from "./planning";
import type { Operation, Run } from "./types";
import { entity } from "./world";

/** Compare complete rescues only when requested. Costs come from the same forecast as execution. */
export function rescueComparisons(run: Run) {
  const captive = entity(run.room, "captive");
  if (!captive?.active || captive.freed || run.room.solved || !["rescue", "escort"].includes(run.room.goal)) return [];
  const dark: Operation[] = run.room.light ? [{ verb: "EXTINGUISH_LIGHT", target: "light" }] : [];
  const candidates: { title: string; operations: Operation[] }[] = [
    { title: "Go straight to the captive", operations: [{ verb: "RELEASE", target: "captive" }] },
    ...(dark.length ? [{ title: "Use the darkness", operations: [...dark, { verb: "RELEASE" as const, target: "captive" }] }] : []),
    { title: "Create a hidden opening", operations: [...dark, { verb: "DISTRACT", target: "distraction" }, { verb: "HIDE" }, { verb: "RELEASE", target: "captive" }] },
  ];
  return candidates.flatMap(candidate => {
    const plan = compilePlan(run, candidate.operations, { name: candidate.title, boundary: "no-harm" });
    const forecast = previewPlan(run, plan);
    // A legal partial route is not a successful rescue.
    return forecast.legal && !forecast.steps.some(s => s.interruption) && forecast.targets?.some(t => t.id === captive.id && t.freed)
      ? [{ ...candidate, plan, forecast }] : [];
  });
}

export function rescueMemory(run: Run) {
  const rescue = run.facts.findLast(f => f.operation?.verb === "RELEASE" && f.kind === "release");
  if (!rescue) return null;
  const beforeRescue = run.facts.filter(f => f.room === rescue.room && f.tick <= rescue.tick);
  const violent = beforeRescue.some(f => f.target === "guardian" && ["ATTACK", "STORM"].includes(f.operation?.verb ?? ""));
  const maneuver = run.relic.maneuvers.findLast(m => m.examples.includes(rescue.id));
  const name = witnessName(run, rescue.room, "captive").split(" · ")[0];
  const guard = witnessName(run, rescue.room, "guardian").split(" · ")[0];
  const method = beforeRescue.some(f => f.operation?.verb === "DISTRACT") ? "a distraction" : beforeRescue.some(f => f.operation?.verb === "EXTINGUISH_LIGHT") ? "darkness" : "a direct approach";
  return { rescue, name, guard, maneuver, violent, summary: `You freed ${name} using ${method}.${violent ? ` You also struck ${guard}.` : ` You left ${guard} unharmed.`}` };
}
export function rescueName(run: Run): string {
  const verbs = run.lastSequence?.steps.map(s => s.verb) ?? [];
  return verbs.includes("STORM") ? "Lightning rescue" : verbs.includes("ATTACK") ? "Fighting rescue" : verbs.includes("DISTRACT") ? "Quiet Mercy" : verbs.includes("EXTINGUISH_LIGHT") ? "Rescue in the dark" : "Straight to the rescue";
}

/** One causal row per observed action. Private instructions never enter this projection. */
export function reportTrail(run: Run) {
  return run.observations.flatMap(observation => {
    const fact = run.facts.find(f => f.id === observation.factId);
    if (!fact || fact.private) return [];
    const id = observation.observer.split(":").slice(1).join(":");
    if (id !== "guardian" && !/^observer(?:-\d+)?$/.test(id)) return [];
    const matching = run.reports.filter(r => r.observations.includes(observation.id));
    // A later, successfully delivered report takes precedence over a stopped attempt.
    const delivered = matching.find(r => r.delivered !== null && !r.intercepted);
    const pending = matching.find(r => r.delivered === null && !r.intercepted);
    const stopped = matching.some(r => r.intercepted);
    const current = observation.room === run.room.index;
    const witness = current ? entity(run.room, id) : null;
    const routeClosed = current && !entity(run.room, "relay")?.active;
    const status = delivered ? "Delivered to the dungeon" : routeClosed ? "Seen · report route closed" : witness && (!witness.active || witness.hp <= 0) ? "Seen · witness defeated" : pending ? "Report on its way" : stopped ? "Report stopped" : "Seen · not delivered";
    const components = delivered ? run.room.components.filter(c => c.sources.includes(delivered.id)).map(c => COMPONENTS[c.id].name) : [];
    const adapted = delivered && run.room.adaptationSources.includes(delivered.id);
    const effect = components.length ? `Helped shape this room: ${components.join(", ")}.` : adapted ? `Helped shape this room: ${run.room.adaptation}.` : delivered ? `Evidence for “${THEORY_COPY[delivered.claim]}”. One report alone does not guarantee a defence.` : "The dungeon has not received this observation.";
    return [{ id: observation.id, tick: observation.tick, room: observation.room, actor: fact.actor === "relic" ? "Tilly acted" : fact.actor === "player" ? "You acted" : "An action was seen", action: worldText(fact.text), witness: witnessName(run, observation.room, id), status, effect, delivered: !!delivered, causesDefence: !!components.length || !!adapted }];
  }).sort((a, b) => Number(b.causesDefence) - Number(a.causesDefence) || b.room - a.room || b.tick - a.tick);
}

export function captiveLabel(run: Run) {
  const captive = entity(run.room, "captive");
  return captive ? entityName(run.room, captive).split(" · ")[0] : "the captive";
}
