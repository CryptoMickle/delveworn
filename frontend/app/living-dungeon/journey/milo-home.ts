import type { Effect, Proposal, World } from "./engine";
import { companyRules } from "./milo-company";
import { activeHold, cancelHelper } from "./milo-help";
import { opponents } from "./combat";
import { characterCapabilities } from "./world-rules";
import { roomConnections } from "./side-trip";
import { liftReady } from "./deep-rules";
import { approachForEffect, contactRoute, type ContactMotion } from "./physical-contact";
import { roomLayout } from "./scene-layout";
import { floorPlace } from "./navigation";

export type MiloHome = { from: number; turn: number };
export const miloIsHere = (w: World) => w.things.some(t => t.id === "milo" && (t.room === "party" || t.room === w.room));

/** Only a real surface passage can remove Milo from the travelling party.
 * A new journalled action owns this state; old saves retain their old party. */
export function homePassage(w: World) {
  if (!companyRules(w)) throw new Error("Sending Milo home needs a current journey.");
  if (w.miloHome) throw new Error("Milo is already safe at home. You can keep exploring alone.");
  if (!miloIsHere(w) || !characterCapabilities(w, "milo").canMove) throw new Error("Milo must be here, alive and free of his restraints before he can leave.");
  if (opponents(w).length) throw new Error("End the fight or create a safe opening before sending Milo home.");
  const milo = w.things.find(t => t.id === "milo")!;
  if (w.combat?.burns?.milo || milo.tags.includes("burning")) throw new Error("Put out the flames on Milo before sending him home.");
  if (w.living?.links.some(link => link.target === "milo" && link.kind === "tether")) throw new Error("Untie Milo's tether before he leaves.");
  const exit = roomConnections(w).find(route => route.destination === 4);
  if (!exit) throw new Error("There is no direct way to the surface here. Bring Milo to a surface exit first; you can return alone after he leaves.");
  const door = w.things.find(t => t.id === exit.door);
  if (exit.door && (!door?.tags.includes("open") || door.tags.includes("burning"))) throw new Error(`Open ${door?.name ?? "the surface exit"} and put out any fire on it before Milo leaves.`);
  if (w.room === 8 && !liftReady(w)) throw new Error("The old lift has no power. Restore it before sending Milo to the surface.");
  if (activeHold(w)) throw new Error("Milo is still holding a support. Secure it independently and release him from that task before he leaves.");
  const target = exit.door ?? { left: 15, top: 86 };
  if (contactRoute(w, "milo", target, "object") === null) throw new Error("Milo cannot reach the surface exit. Clear a path before sending him home.");
  return { target, name: door?.name ?? "the emergency passage" };
}

export function applyMiloHome(w: World, e: Effect, p: Proposal, changes: string[], approaches: ContactMotion[]) {
  if (e.kind !== "help" || e.name !== "home") return false;
  if (e.target !== "milo" || p.risk !== "safe" || p.agreements.length || e.materials.length) throw new Error("Ask Milo to go home as a safe request, without materials or new promises.");
  const passage = homePassage(w);
  if (w.company) { w.company.status = "ended"; w.company.message = "Milo leaves for home. You continue alone."; }
  // No invisible inventory transfer or loss. He sets carried expedition items
  // down at his actual feet before walking out; ownership and loans remain.
  const point = roomLayout(w).pointFor("milo");
  const items = w.things.filter(t => t.kind === "object" && t.place === "milo" && (t.room === "party" || t.room === w.room));
  for (const item of items) { item.place = floorPlace(point); item.room = w.room; item.position = { ...point }; }
  if (items.length) changes.push(`Milo sets down ${items.map(t => t.name).join(", ")} before leaving. They remain here for you; ownership and promises are unchanged.`);
  cancelHelper(w, "Milo stops his errand to go home.", changes);
  approachForEffect(w, "milo", passage.target, "object", approaches);
  delete w.miloWaiting;
  w.things.find(t => t.id === "milo")!.room = 4;
  w.miloHome = { from: w.room, turn: w.turn + 1 };
  if (w.actors) delete w.actors.milo;
  changes.push(`Milo goes through ${passage.name} and reaches the surface safely. You stay in the dungeon and can continue alone.`);
  return true;
}

export function miloHomeContext(w: World) {
  if (!companyRules(w)) return undefined;
  try { const passage = homePassage(w); return { status: "with-you", canGoHome: true, passage: passage.name }; }
  catch (error) { return { status: w.miloHome ? "safe-at-home" : w.miloWaiting ? "waiting-in-room" : "with-you", canGoHome: false, reason: (error as Error).message }; }
}

export const MILO_HOME_INSTRUCTIONS = `
Milo can leave independently through a real, open surface exit: use help(target:milo,name:home,materials:[],place:player) with safe risk. This costs one turn, moves Milo to the actual exit and records him safe at home; it does NOT end the player's journey. Consult world.miloDeparture for the exact current obstacle. Do not repeat an old claim that Milo can never go home alone. If this room has no surface exit, explain that he needs to reach one first; never invent a shortcut through unknown rooms. You may open a safely openable surface gate before help(home). For "tell Milo to go home and return to Witness" at Echo's open exit, use help(home) then travel(target:2). Say any goodbye BEFORE help(home), never target Milo afterwards. The player then travels alone, can revisit rooms and eventually escape alone. Milo stays safely home through later travel, reload and returning from the surface. He cannot be summoned or assigned errands remotely. He leaves any carried expedition items on the floor before departing; no item is lost or magically handed over, and loans/promises are unchanged. Sending him home grants no guard consent, healing, forgiveness or completed player escape. Questions about whether he can go home are information, not an order to send him away.
`;
