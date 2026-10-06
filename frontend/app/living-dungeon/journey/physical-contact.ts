/** Rule version 6: contact is checked before an effect, using the same floor
 * footprints as walking. Renderers receive these routes; they do not approve them. */
import { validateItemAgreement, isGiftAgreement, isCustodyReceipt, looseTradeStock } from "./item-agreements";
import type { Effect, Proposal, World } from "./engine";
import { characterCapabilities } from "./world-rules";
import { floorDistance, floorObstacles, validPoint, walkRoute, type Point } from "./navigation";
import { roomLayout } from "./scene-layout";
import { spacingRules, crowdingAt, chooseApproach } from "./approach-spacing";

export const contactRules = (world: World) => (world.living?.rules ?? 0) >= 6;
export type ContactMotion = { actor: string; route: Point[]; focus: Point };
type Reach = "contact" | "object" | "conversation" | "throw";
const reach = { contact: 12, object: 11, conversation: 21, throw: 45 };
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
const length = (route: Point[]) => route.slice(1).reduce((sum, p, i) => sum + floorDistance(route[i], p), 0);
const inside = (b: ReturnType<typeof floorObstacles>[number], p: Point) => p.left > b.left && p.left < b.right && p.top > b.top && p.top < b.bottom;
// Secured crossing materials are handled from this bank’s actual anchor,
// rather than by trying to stand in the middle of the water.
const contactPoint = (w: World, target: string | Point, kind: Reach): Point => typeof target !== "string" ? target
  : w.discovery && w.room === 13 && target === "safari-river" && kind === "object" ? {left:w.discovery.riverSide === "bank" ? 73 : 36,top:74}
  : roomLayout(w).pointFor(target);

export function clearContact(w: World, actor: string, target: string | Point, start: Point, kind: Reach = "contact", ignorePeople = false) {
  const focus = contactPoint(w,target,kind);
  const obstacles = floorObstacles(w, actor).filter(b => b.id !== target
    // A thrown object arcs over the low worktable; standing screens still block it.
    && !(kind === "throw" && (b.id === "workbench" || w.discovery && b.id === "safari-water"))
    // A maintained grip is not severed by another person's passing footprint.
    && !(ignorePeople && w.things.some(t => t.kind === "person" && t.id === b.id))
    // Reach onto a surface from its edge; people cannot reach through furniture.
    && !(kind === "object" && b.id === "workbench" && inside(b, focus)));
  const steps = Math.max(1, Math.ceil(floorDistance(start, focus) * 4));
  return Array.from({ length: steps + 1 }, (_, i) => ({ left: start.left + (focus.left - start.left) * i / steps, top: start.top + (focus.top - start.top) * i / steps })).every(p => !obstacles.some(b => inside(b, p)));
}

/** Empty route means already within reach; null means unreachable. */
export function contactRoute(w: World, actor: string, target: string | Point, kind: Reach = "contact", stepLimit?:number): Point[] | null {
  const person = local(w, actor), other = typeof target === "string" ? local(w, target) : null;
  if (!person || person.kind !== "person" || typeof target === "string" && !other) return null;
  const layout = roomLayout(w), start = layout.pointFor(actor), focus = contactPoint(w,target,kind);
  const clear = (p: Point) => kind === "conversation" || clearContact(w, actor, target, p, kind);
  const alreadyClose=floorDistance(start, focus) <= reach[kind] + .1 && clear(start);
  if (alreadyClose && (!spacingRules(w) || crowdingAt(w,actor,start)<.08)) return [];
  if (!characterCapabilities(w, actor).canMove) return alreadyClose ? [] : null;
  const candidates: Point[] = [];
  for (const radius of [reach[kind], reach[kind] - 2, Math.max(6, reach[kind] - 4)]) {
    for (let i = 0; i < 16; i++) {
      const angle = Math.PI * 2 * i / 16;
      candidates.push({ left: focus.left + Math.cos(angle) * radius, top: focus.top + Math.sin(angle) * radius / .667 });
    }
  }
  const routes=candidates.filter(p => validPoint(p) && clear(p)).map(p => walkRoute(w, p, start, actor)).filter((r): r is Point[] => !!r);
  return spacingRules(w) ? chooseApproach(w,actor,routes,alreadyClose,stepLimit) : routes.sort((a, b) => length(a) - length(b))[0] ?? null;
}

export function approachForEffect(w: World, actor: string, target: string | Point, kind: Reach, motions: ContactMotion[], optional = false) {
  const route = contactRoute(w, actor, target, kind);
  if (route === null) {
    if (optional) return false;
    const who = actor === "player" ? "You" : local(w, actor)?.name ?? actor;
    const what = typeof target === "string" ? local(w, target)?.name ?? "the target" : "that spot";
    throw new Error(`${who} cannot reach ${what}. ${local(w, actor)?.tags.includes("bound") ? "Free the bound person first." : "Clear a path or bring the target closer first."}`);
  }
  if (route.length) {
    const focus = contactPoint(w,target,kind);
    motions.push({ actor, route, focus }); w.actors = { ...w.actors, [actor]: route.at(-1)! };
    if (actor === "player" && w.navigation) w.navigation.point = route.at(-1)!;
  }
  return true;
}

export const CONTACT_GESTURES = { touch: "touch", handshake: "shake hands with", "hold-hands": "briefly hold hands with", hug: "hug" } as const;
export function validateContact(w: World, e: Effect, p: Proposal) {
  if (!contactRules(w)) throw new Error("Physical gestures need a current free expedition.");
  const target = local(w, e.target);
  if (!target || target.kind !== "person" || target.id === "player" || !characterCapabilities(w, target.id).canSpeak) throw new Error("Choose a person here who can respond to your gesture.");
  if (!Object.hasOwn(CONTACT_GESTURES, e.name) || e.materials.length) throw new Error("Choose touch, handshake, hold-hands or hug with a person in this room.");
  if (local(w, "player")?.tags.includes("bound")) throw new Error("Free your hands before attempting physical contact.");
  if (["handshake", "hold-hands", "hug"].includes(e.name) && target.tags.includes("bound")) throw new Error(`Free ${target.name} before asking them to join that gesture.`);
  if (!["milo"].includes(target.id) && !target.tags.includes("friendly") && !(target.id === "gary" && w.garyPermission) && p.risk === "safe") throw new Error(`${target.name} may refuse physical contact. Allow for uncertainty or ask for cooperation first.`);
}

/** Mutates only positions in the candidate world, never ownership or health. */
export function prepareContact(w: World, e: Effect, p: Proposal, motions: ContactMotion[]) {
  if (!contactRules(w)) return;
  const t = local(w, e.target);
  const approach = (actor: string, target: string | Point, kind: Reach = "contact", optional = false) => approachForEffect(w, actor, target, kind, motions, optional);
  if (e.kind === "agreement") {
    validateItemAgreement(w, e, p);
    const item = local(w, e.materials[0]);
    if (e.name === "trade") {
      const wanted = local(w,e.materials[1]);
      // Bring the owner to their table stock before the actual exchange.
      // Both approaches run in the candidate world; failed reach or refusal
      // transfers neither payment nor stock.
      if (wanted && looseTradeStock(w,wanted,e.target)) approach(e.target,wanted.id,"object");
      approach("player",e.target,"contact");
    }
    else if ((isGiftAgreement(e) || isCustodyReceipt(e)) && item && !["player", "milo"].includes(item.place)) prepareContact(w, {...e,kind:"move",target:item.id,place:"player"},p,motions);
    else approach("player",e.target,"conversation",true);
    return;
  }
  if (e.kind === "contact") { validateContact(w, e, p); approach("player", e.target); return; }
  if (e.kind === "say") {
    // Combat dialogue shares the maneuver's step. Do not walk away from the
    // melee target to stage a later line to another listener in that exchange.
    if (p.effects.some(x => ["strike", "disarm", "defend", "retreat", "throw", "rearm", "operate"].includes(x.kind))) return;
    // Ordinary conversation may be called across the room; it does not grant contact.
    if (t?.kind === "person" && t.id !== "player" && !/\b(shout|yell|call across|from across|rop|roper)\b/i.test(p.understanding + " " + p.effects.filter(x => x.kind === "say" && x.target === "player").map(x => x.text).join(" "))) approach("player", t.id, "conversation", true);
    return;
  }
  if (e.kind === "move" && t?.kind === "object" && t.place !== e.place) {
    const holder = local(w, t.place), recipient = local(w, e.place);
    if (holder?.kind === "person" && recipient?.kind === "person") {
      // Taking something means approaching its holder, including an unwilling one.
      const mover = recipient.id === "player" || holder.id !== "player" ? recipient : holder;
      const other = mover === recipient ? holder : recipient;
      approach(mover.id, other.id);
    } else if (recipient?.kind === "person") approach(recipient.id, t.id, "object");
    else {
      const carrier = holder?.kind === "person" ? holder.id : "player";
      if (!holder) approach(carrier, t.id, "object");
      const placed = structuredClone(w); placed.things.find(x => x.id === t.id)!.place = e.place; delete placed.things.find(x => x.id === t.id)!.position;
      approach(carrier, roomLayout(placed).pointFor(t.id), "object");
    }
    return;
  }
  if ((e.kind === "strike" || e.kind === "disarm" || e.kind === "rearm") && t) approach("player", t.id);
  if (e.kind === "tag" && t?.kind === "person" && ["bound", "disguised", "quiet"].includes(e.tag) && t.tags.includes(e.tag) !== e.enabled && t.id !== "player") approach("player", t.id);
  if (e.kind === "rest") approach("player", "kevin");
}

export function contactContext(w: World) {
  if (!contactRules(w)) return undefined;
  return { rule: "Transfers, physical gestures and melee require a clear reachable approach before their effects. Approaching is included in the step. Ordinary conversation can be called across the room. A blocked attempt changes nothing; clear the way first.",
    people: w.things.filter(t => t.kind === "person" && t.id !== "player" && (t.room === w.room || t.room === "party")).map(t => ({ id: t.id, reachable: contactRoute(w, "player", t.id) !== null })) };
}
