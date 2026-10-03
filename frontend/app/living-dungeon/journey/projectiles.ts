/** Opt-in through the new throw effect. No historical fire acquires injury rules. */
import type { Effect, Thing, World } from "./engine";
import { damagePerson, vitality } from "./combat";
import { isWallTorch, isMountedTorch } from "./rooms";
import { approachForEffect, type ContactMotion } from "./physical-contact";
import { type MaterialStep, materialRules } from "./material-reach";
import { floorPlace, FLOOR_BOUNDS } from "./navigation";
import { roomLayout } from "./scene-layout";

const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
export const fireThrow = (w: World, e: Effect) => e.kind === "throw" && !!w.things.find(t => t.id === e.materials[0])?.tags.includes("burning");
export const burningPerson = (w: Pick<World,"combat">, id: string) => !!w.combat?.burns?.[id];
export function throwMaterial(w: World, e: Effect): Thing {
  if (!materialRules(w)) throw new Error("Throwing needs a current free expedition.");
  const item = local(w, e.materials[0]);
  if (e.materials.length !== 1 || !item || item.kind !== "object" || !["entry","table","gate","player","milo"].includes(item.place)) throw new Error("Choose one available object to throw. Obtain someone else's belongings first.");
  if (!(isMountedTorch(item) || item.tags.includes("portable")) || !item.tags.some(tag => tag === "wooden" || tag === "metal") || item.water !== undefined || item.tags.includes("barrier") || item.tags.includes("broken") || item.tags.includes("burning") && !isWallTorch(item.id)) throw new Error("Throw a torch or a loose solid wooden or metal object. Large barriers, water containers and burning scraps need another approach.");
  if (w.attachments.some(a => a.material === item.id || a.target === item.id) || w.living?.links.some(a => a.material === item.id || a.target === item.id) || w.helper?.item === item.id && ["working","blocked"].includes(w.helper.status)) throw new Error("That object is in use. Release it before throwing it.");
  return item;
}
export function prepareThrow(w: World, e: Effect, steps: MaterialStep[], changes: string[]) {
  const item = throwMaterial(w,e);
  if (item.place !== "player") {
    const motions: ContactMotion[] = [];
    approachForEffect(w,"player",item.place === "milo" ? "milo" : item.id,item.place === "milo" ? "contact" : "object",motions);
    steps.push(...motions.map(motion => ({kind:"approach" as const,motion})));
    const from = roomLayout(w).pointFor(item.id);
    if (isMountedTorch(item)) { item.tags.push("portable"); item.name = "Torch"; item.description = "A torch removed from its wall bracket. It can be thrown or carried; water extinguishes it."; }
    const gathered = structuredClone(item);
    item.place = "player"; item.room = "party"; delete item.position;
    steps.push({kind:"gather",item:gathered,from,point:roomLayout(w).pointFor("player")});
    changes.push(`You take ${item.name} in hand for the throw.`);
  }
  const motions: ContactMotion[] = [];
  approachForEffect(w,"player",e.target,"throw",motions);
  steps.push(...motions.map(motion => ({kind:"approach" as const,motion})));
}
/** A miss releases the same finite projectile. It never reappears on the wall. */
export function landThrow(w: World, e: Effect, hit: boolean, changes: string[]) {
  const item = local(w,e.materials[0])!, target = local(w,e.target)!, focus = roomLayout(w).pointFor(target.id);
  const alight = item.tags.includes("burning");
  item.position = {left:Math.max(FLOOR_BOUNDS.left,Math.min(FLOOR_BOUNDS.right,focus.left + (hit ? -6 : 12))),top:Math.min(FLOOR_BOUNDS.bottom,focus.top + 6)};
  item.place = floorPlace(item.position); item.room = w.room;
  if (alight && item.litAt === undefined) item.litAt = w.turn + 1;
  if (!hit) { changes.push(`${item.name} misses ${target.name} and lands on the floor${alight ? ", still burning" : ""}.`); return; }
  damagePerson(w,target.id,4,changes,`${item.name} hits ${target.name}`);
  if (!alight) { changes.push(`${item.name} lands on the floor.`); return; }
  if (target.tags.includes("wet")) {
    item.tags = item.tags.filter(t => t !== "burning"); delete item.litAt;
    changes.push(`${target.name} is wet: the flame goes out on contact. They do not catch fire.`);
  } else if (!w.echoReserve && target.id === "echo" && w.reports.some(r => r.kind === "fire" && r.status === "sent")) {
    changes.push("Echo's delivered fire report prepared him: he brushes the flame away before it catches. The impact still hurts.");
  } else if (vitality(w,target.id).health > 0) {
    w.combat!.burns ??= {}; w.combat!.burns[target.id] = {litAt:w.turn+1};
    changes.push(`${target.name} catches fire: 2 damage after each of the next two room actions unless water puts it out. They can still fight back.`);
  }
  changes.push(`${item.name} lands on the floor${item.tags.includes("burning") ? ", still burning" : ""}.`);
}
export function extinguishPerson(w: World, id: string, changes: string[]) {
  if (!w.combat?.burns?.[id]) return;
  delete w.combat.burns[id];
  changes.push(`Water puts out the fire on ${w.things.find(t=>t.id===id)!.name}. Existing injuries remain.`);
}
export function advanceBurns(w: World, changes: string[]) {
  for (const [id,burn] of Object.entries(w.combat?.burns ?? {})) {
    if (vitality(w,id).health === 0 || w.things.find(t=>t.id===id)?.tags.includes("wet")) { delete w.combat!.burns![id]; continue; }
    if (w.turn <= burn.litAt) continue;
    const name = w.things.find(t=>t.id===id)!.name;
    damagePerson(w,id,2,changes,`Fire burns ${name}`);
    if (w.turn >= burn.litAt+2 || vitality(w,id).health === 0) { delete w.combat!.burns![id]; changes.push(`The flames on ${name} go out. The injuries remain.`); }
  }
}
export const PROJECTILE_INSTRUCTIONS = `
For this journey throw(target present person, materials:[one real object id]) is supported and OVERRIDES the older no-fire-damage limitation. Interpret "grab the wall torch and throw it at Echo to set him ablaze" as ONE uncertain throw using the current room's actual torch id, NOT an unsupported request, strike, move or burning tag. Gathering the torch from its bracket and approaching a clear throwing position are included. One combat maneuver per turn; optional say only. This is physical throwing, never telekinesis. Free hands required; a blocked route/throwing line needs clearing first. Torch or loose portable solid wood/metal only, not people, fixtures other than the removable wall torch, large barriers, containers, attached/reserved materials or someone else's held item. Obtain owned items first.
Success causes4 impact damage; failure misses. BOTH release the object onto this room's floor and provoke retaliation. A lit torch ignites a dry living target for2 damage after each of the next TWO room actions, including failed actions/travel; no damage for free advice/walking. Water pour extinguishes a person before further burn damage and uses one real measure; injuries remain. A wet target takes impact but extinguishes the projectile and cannot ignite. Echo with a SENT fire report avoids ignition and is15 percentage points harder to hit by a lit throw; pending/stopped reports grant no counter. Do not invent immunity otherwise. Fire and violence penalties do not stack. Throwing a flame breaks no-fire promises even on a miss; spare promises likewise. A loose lit torch burns out after two subsequent turns and cannot be endlessly relit/reused. Show actual projectile, health and fire in outcomes. Throw does not open gates or change consent. No instant kill, arbitrary damage, uncontrolled spread or invented area attacks. Other fire mechanics remain unchanged. No separate burning tag on a person: the engine owns ignition, injury and expiry.
`;
