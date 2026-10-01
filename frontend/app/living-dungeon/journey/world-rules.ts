import type { Effect, Place, Thing, World } from "./engine";

/** Forward-only rules. Historical journal entries never acquire these implicitly. */
export const currentRules = (w: World) => (w.living?.rules ?? 0) >= 5;
export const looseMaterial = (w: World, t: Thing) => t.kind === "object"
  && !(w.helper?.item === t.id && ["working", "blocked"].includes(w.helper.status))
  && !t.tags.some(tag => tag === "broken" || tag === "burning")
  && ["entry", "table", "gate", "player", "milo"].includes(t.place)
  && !w.attachments.some(a => a.material === t.id || a.target === t.id)
  && !w.living?.links.some(a => a.material === t.id || a.target === t.id);
export function personalMaterial(w: World, e: Effect): Thing | undefined {
  if (e.materials.length > 1) return;
  return w.things.find(t => (t.room === w.room || t.room === "party") && looseMaterial(w, t)
    && (!e.materials.length || e.materials[0] === t.id)
    && (e.tag === "bound" ? t.tags.includes("flexible") : t.tags.includes("cloth") && t.place === "player"));
}
/** Hazard floors used by validation and by per-step execution. */
export function physicalRisk(w: World, effects: Effect[]): "safe" | "uncertain" | "bold" {
  if (effects.some(e => e.kind === "unshackle" && e.materials[0] !== "key")) return "bold";
  if (effects.some(e => e.kind === "tag" && e.target === "milo" && e.tag === "bound" && !e.enabled)
    && w.things.some(t => t.id === "milo" && t.tags.includes("bound"))
    && !w.things.some(t => t.id === "key" && !t.tags.includes("broken") && ["player", "milo"].includes(t.place) && (t.room === w.room || t.room === "party"))) return "bold";
  return effects.some(e => (e.kind === "move" || e.kind === "place") && w.things.some(t => t.id === e.target && t.kind === "object" && (e.kind === "place" || t.place !== e.place) && t.tags.includes("burning"))) ? "uncertain" : "safe";
}
export function characterCapabilities(w: World, id: string) {
  const t = w.things.find(t => t.id === id && t.kind === "person"), alive = !!t && (w.combat?.health[id] ?? 1) > 0;
  const canMove = alive && !t!.tags.includes("bound"), yielded = !!w.combat?.surrendered.includes(id);
  return { canSpeak: alive, canMove, canWatch: alive && !yielded, canInvestigate: canMove && !yielded };
}
/** Direct bells and remote lures share both state changes and descriptions. */
export function investigateSound(w: World, id: string | null, place: Place): string {
  const guard = w.things.find(t => t.id === id && t.room === w.room);
  if (!guard) return "There is no watcher here to draw away.";
  const abilities = characterCapabilities(w, guard.id);
  if (!abilities.canSpeak) return `${guard.name} is defeated and cannot respond.`;
  if (!abilities.canWatch) return `${guard.name} has yielded and stays where they are.`;
  if (!abilities.canMove) return `${guard.name} hears it but cannot follow while bound.`;
  guard.place = place; guard.tags = [...new Set([...guard.tags, "distracted" as const])];
  return `${guard.name} investigates there through your next attempt.`;
}
