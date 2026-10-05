import { openingItemPermission } from './opening-rules';
import { EQUIPPED_SWORD } from "./unshackle";
import { prepareThrow } from "./projectiles";
import { isConstruction, isForging } from "./construction";
/** Rule 7: gathering, work and placement are ordered parts of one attempt. */
import type { Effect, Proposal, Thing, World } from "./engine";
import { approachForEffect, contactRoute, type ContactMotion } from "./physical-contact";
import { clearPlacement } from "./object-placement";
import { looseMaterial, personalMaterial } from "./world-rules";
import { BENCH_POSITION, roomLayout, type Point } from "./scene-layout";

export const materialRules = (w: World) => (w.living?.rules ?? 0) >= 7;
/** The river has no workbench: work on the actual dry side after gathering.
 * Its former bench lies underwater and blocked every supported construction.
 * All other rooms retain their exact historical workspace and replay route. */
export const materialWorkspacePoint = (w: World): Point => w.discovery && w.room === 13
  ? roomLayout(w).pointFor("player") : BENCH_POSITION;
export type MaterialStep = { kind: "approach"; motion: ContactMotion } | { kind: "gather"; item: Thing; from: Point; point: Point };
const local = (w: World) => w.things.filter(t => t.room === w.room || t.room === "party");
const get = (w: World, id: string) => { const t = local(w).find(t => t.id === id); if (!t) throw new Error("Choose a material in this room."); return t; };

/** Resolves an attachment to its anchor, including a sound-maker carried by Milo. */
export function materialAnchor(w: World, id: string, visited = new Set<string>()): string {
  if (visited.has(id)) throw new Error("This material has a circular attachment.");
  visited.add(id);
  const t = get(w, id);
  const link = w.attachments.find(a => a.material === id) ?? w.living?.links.find(a => a.material === id);
  if (link) return materialAnchor(w, link.target, visited);
  return t.kind === "object" && !["entry", "table", "gate"].includes(t.place) ? materialAnchor(w, t.place, visited) : id;
}

/** Explicit removal happens in the player's hands; automatic breakage still
 * leaves its material at the anchor under the existing release rules. */
export function collectDetached(w: World, id: string, changes: string[]) {
  if (!materialRules(w)) return;
  const item = get(w, id);
  delete item.position;
  item.place = "player"; item.room = "party";
  changes.push(`You keep ${item.name} in your satchel after removing it.`);
}

export function prepareMaterials(w: World, e: Effect, p: Proposal, steps: MaterialStep[], changes: string[]) {
  if (!materialRules(w)) return;
  if (e.kind === "throw") { prepareThrow(w,e,steps,changes); return; }
  const physical = isConstruction(e) || [ "fit-repair", "unshackle", "pour", "smother", "muffle", "brace", "detach", "sound", "consume", "repair", "climb", "connect"].includes(e.kind)
    || e.kind === "tag" && !["friendly", "distracted"].includes(e.tag);
  if (!physical) return;
  if (get(w, "player").tags.includes("bound")) throw new Error("Free your hands before working with materials.");
  const reach = (id: string | Point) => {
    const anchor = typeof id === "string" ? materialAnchor(w, id) : id;
    if (anchor === "player") return;
    const motions: ContactMotion[] = [];
    approachForEffect(w, "player", anchor, typeof anchor === "string" && get(w, anchor).kind === "person" ? "contact" : "object", motions);
    steps.push(...motions.map(motion => ({ kind: "approach" as const, motion })));
  };
  const gather = (id: string) => {
    const t = get(w, id); if (t.place === "player") return;
    if (openingItemPermission(w,t) === false) throw new Error(`Obtain ${t.name} with permission or a separate risky attempt before using it as a material.`);
    if (!t.tags.includes("portable") || !["entry", "table", "gate", "milo"].includes(t.place)) throw new Error(`Obtain ${t.name} before using it as a material.`);
    if (w.attachments.some(a => a.material === id || a.target === id) || w.living?.links.some(a => a.material === id || a.target === id)) throw new Error(`Detach ${t.name} before gathering it for another use.`);
    reach(id);
    const from = roomLayout(w).pointFor(id), item = structuredClone(t);
    delete t.position;
    t.place = "player"; t.room = "party";
    steps.push({ kind: "gather", item, from, point: roomLayout(w).pointFor("player") });
    changes.push(`You collect ${t.name} to use in this attempt.`);
  };
  // A detach acts on the anchor, not a stale zone or the material's old holder.
  if (e.kind === "detach") { reach(e.target); return; }
  if (e.kind === "sound") { reach(e.target); return; }
  if (e.kind === "consume") { gather(e.target); return; }
  const inputs = [...e.materials];
  const target = isConstruction(e) && !isForging(e) ? undefined : get(w, e.target);
  const pick = (predicate: (t: Thing) => boolean) => local(w).find(t => predicate(t) && looseMaterial(w, t));
  if (e.kind === "tag" && target && target.tags.includes(e.tag) === e.enabled) return;
  if (e.kind === "tag" && ["bound", "disguised"].includes(e.tag) && e.enabled) {
    const material = personalMaterial(w, e); if (material) inputs.push(material.id);
  }
  if (e.kind === "tag" && e.target === "milo" && e.tag === "bound" && !e.enabled) {
    const tool = pick(t => t.id === "key" && ["player", "milo"].includes(t.place))
      ?? (p.risk === "bold" ? pick(t => t.tags.includes("metal") && t.tags.includes("tool") || !!w.living?.functions[t.id]?.includes("lever")) : undefined);
    if (tool) inputs.push(tool.id);
  }
  if (e.kind === "repair" || e.kind === "tag" && e.tag === "broken" && e.enabled) {
    const tool = pick(t => ["player", "milo"].includes(t.place) && t.tags.includes("tool") && (t.tags.includes("metal") || e.kind !== "repair" && t.tags.includes("wooden")));
    if (tool) inputs.push(tool.id);
  }
  for (const id of new Set(inputs)) {
    // Equipped gear is already in hand. Only this checked opening action may
    // reference it; all other uses still require actual inventory materials.
    if (w.opening && e.kind === "unshackle" && id === EQUIPPED_SWORD) continue;
    gather(id);
  }
  if (isConstruction(e) && !isForging(e)) reach(materialWorkspacePoint(w));
  else if (target) reach(target.id);
}

/** The result is built at the workspace, then carried to its requested place. */
export function completeMaterials(w: World, e: Effect, motions: ContactMotion[]) {
  if (!materialRules(w) || !isConstruction(e) || e.place === "player") return;
  const made = w.things.at(-1)!;
  // Preserve every accepted historical placement. Only the river's unreachable
  // legacy output grid needs a new spot beside the actual dry workpoint.
  if (w.discovery && w.room === 13 && contactRoute(w, "player", made.id, "object") === null) {
    const workpoint = materialWorkspacePoint(w);
    const candidates = [11, 15, 19].flatMap(radius => Array.from({ length: 16 }, (_, i) => {
      const angle = i * Math.PI / 8;
      return { left: Math.round((workpoint.left + Math.cos(angle) * radius) * 100) / 100,
        top: Math.round((workpoint.top + Math.sin(angle) * radius / .667) * 100) / 100 };
    }));
    const point = candidates.find(candidate => {
      if (!clearPlacement(w, made, candidate)) return false;
      const placed = structuredClone(w);
      placed.things.find(t => t.id === made.id)!.position = candidate;
      return contactRoute(placed, "player", made.id, "object") !== null;
    });
    if (point) made.position = point;
  }
  approachForEffect(w, "player", made.id, "object", motions);
}
