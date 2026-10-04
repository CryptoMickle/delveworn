import { thudEscortDescription } from "./sword-custody";
import type { Effect, Proposal, World } from "./engine";
import { heartJourney } from "./heart-rooms";
import { escapeRoutesOpen } from "./heart-rules";
import { liftReady, worksPowered } from "./deep-rules";
import { characterCapabilities } from "./world-rules";
import { opponents } from "./combat";
import { itemOwner } from "./item-agreements";
import { approachForEffect, contactRoute, type ContactMotion } from "./physical-contact";
import { roomLayout } from "./scene-layout";
import { floorPlace, type Point } from "./navigation";
import { PENS_ROOM, LIFT_ROOM } from "./rooms";

export type ThudHome = { version: 1; from: 7; turn: number; route: "emergency" | "lift"; liftPower?: "manual" | "water" };
type Passage = { target: string | Point; route: ThudHome["route"]; liftPower?: ThudHome["liftPower"]; name: string };
const emergency = { left: 15, top: 86 };
const thing = (w: World, id: string) => w.things.find(t => t.id === id);
const intact = (w: World, id: string) => !!thing(w,id) && !thing(w,id)!.tags.some(tag => tag === "broken" || tag === "burning");

/** Read-only capability check. Knowing a route is not sending a person through it. */
export function thudHomePassage(w: World): Passage {
  if (!heartJourney(w)) throw new Error("Thud's way home belongs to the journey to the Heart.");
  if (w.thudHome) throw new Error("Thud is already safe at the surface. He cannot be called back into the pens.");
  const thud = thing(w,"thud");
  if (w.room !== PENS_ROOM || thud?.room !== w.room) throw new Error("Return to Thud in the Beast Pens before inviting him to leave. Opening a route does not send him away remotely.");
  if (!characterCapabilities(w,"thud").canMove) throw new Error("Thud must be alive and free of his clasp before he can leave. An open escape route does not release his restraints.");
  if (opponents(w).length || w.combat?.engaged.includes("thud") && !w.combat.surrendered.includes("thud") && !thud.tags.includes("friendly")) throw new Error("End the fight before offering Thud a way home.");
  if (thud.tags.includes("burning") || w.combat?.burns?.thud) throw new Error("Put out the flames on Thud before he leaves.");
  if (w.living?.links.some(link => link.target === "thud" && ["tether","restraint"].includes(link.kind))) throw new Error("Release Thud's attached restraints before he leaves.");
  const emergencyBlocked = escapeRoutesOpen(w) && contactRoute(w,"thud",emergency,"object") === null;
  if (escapeRoutesOpen(w) && !emergencyBlocked) return { target: emergency, route: "emergency", name: "the emergency passage opened at the Heart" };
  const unavailable = (message: string): never => { throw new Error(`${emergencyBlocked ? "Thud cannot reach the emergency passage. " : ""}${message}`); };
  if (!w.visited.includes(LIFT_ROOM)) unavailable("Explore the Old Lift before offering its route to Thud; a working lift is another way home.");
  const penExit = thing(w,"pens-exit"), liftExit = thing(w,"lift-exit");
  if (!penExit?.tags.includes("open") || penExit.tags.includes("burning")) unavailable("Open the passage from the pens to the Old Lift and put out any fire on it before Thud leaves.");
  if (!liftReady(w) || !intact(w,"lift-winch") && !worksPowered(w)) unavailable("The Old Lift cannot carry Thud yet. Repair its manual winch with a real flexible part or metal salvage and a tool, or restore water power. The Heart's emergency passage is another way home.");
  if (!liftExit?.tags.includes("open") || liftExit.tags.includes("burning")) unavailable("Open the lift exit before offering Thud that way home.");
  if (contactRoute(w,"thud","pens-exit","object") === null) unavailable("Thud cannot reach the passage to the Old Lift. Clear his path before he leaves.");
  // Validate the actual next room without moving the real player, Milo or their
  // carried inventory there, and without reusing positions from the pens.
  const lift = structuredClone(w);
  lift.room = LIFT_ROOM; delete lift.navigation; lift.actors = {};
  for (const t of lift.things) if (t.room === "party") t.room = PENS_ROOM;
  const traveller = thing(lift,"thud")!; traveller.room = LIFT_ROOM; traveller.place = "entry";
  lift.actors.thud = { ...emergency };
  const motions: ContactMotion[] = [];
  const manual = intact(w,"lift-winch");
  if (manual) approachForEffect(lift,"thud","lift-winch","object",motions);
  approachForEffect(lift,"thud","lift-exit","object",motions);
  return { target: "pens-exit", route: "lift", liftPower: manual ? "manual" : "water", name: manual ? "the repaired manual lift" : "the water-powered lift" };
}

/** New, formerly invalid action: no old accepted effect gains a new outcome. */
export function applyThudHome(w: World, e: Effect, p: Proposal, changes: string[], approaches: ContactMotion[]) {
  if (e.kind !== "help" || e.target !== "thud" || e.name !== "home") return false;
  if (p.risk !== "safe" || p.agreements.length || e.materials.length) throw new Error("Offer free Thud a checked way home as a safe invitation, without materials or new promises.");
  const passage = thudHomePassage(w), point = roomLayout(w).pointFor("thud");
  const carried = w.things.filter(t => t.kind === "object" && t.place === "thud" && t.room === w.room);
  const left = carried.filter(t => itemOwner(w,t.id) !== "thud");
  for (const item of left) { item.place = floorPlace(point); item.position = { ...point }; }
  const droppedDisguise = w.living?.links.some(link => link.kind === "disguise" && link.target === "thud" && left.some(item => item.id === link.material));
  if (droppedDisguise && w.living) {
    w.living.links = w.living.links.filter(link => !(link.kind === "disguise" && link.target === "thud" && left.some(item => item.id === link.material)));
    if (!w.living.links.some(link => link.kind === "disguise" && link.target === "thud")) thing(w,"thud")!.tags = thing(w,"thud")!.tags.filter(tag => tag !== "disguised");
  }
  if (left.length) changes.push(`Thud sets down ${left.map(t => t.name).join(", ")} before leaving. The items and their ownership stay here.`);
  approachForEffect(w,"thud",passage.target,"object",approaches);
  for (const item of carried) if (item.place === "thud") { item.room = 4; delete item.position; }
  const thud = thing(w,"thud")!; thud.room = 4; delete thud.position;
  if (w.actors) delete w.actors.thud;
  w.thudHome = { version: 1, from: 7, turn: w.turn + 1, route: passage.route, ...(passage.liftPower ? { liftPower: passage.liftPower } : {}) };
  changes.push(`Thud chooses to leave through ${passage.name} and reaches the surface. You stay here. His belongings remain his; equipment fitted elsewhere stays in place.`);
  return true;
}

export function thudHomeContext(w: World) {
  if (!heartJourney(w) || !w.visited.includes(PENS_ROOM) && w.room !== PENS_ROOM) return undefined;
  const escort=thudEscortDescription(w);
  if (escort) return { status: w.swordCustody!.escort!.reachedSurface ? "safe-at-surface" : w.swordCustody!.escort!.following ? "accompanying-player" : "waiting-in-room", canGoHome:false, reason:escort };
  if (w.thudHome) return { status: "safe-at-surface", canGoHome: false, route: w.thudHome.route, reason: "Thud already left through a checked route. He is not in the dungeon." };
  if (w.room !== PENS_ROOM || thing(w,"thud")?.room !== PENS_ROOM) return { status: "not-here", canGoHome: false, reason: "Talk to Thud in the Beast Pens. A remote change to the Heart does not send him home." };
  try { const passage = thudHomePassage(w); return { status: "in-pens", canGoHome: true, route: passage.route, passage: passage.name }; }
  catch (error) { return { status: "in-pens", canGoHome: false, reason: (error as Error).message }; }
}

/** A known person's interest explains the control before the player chooses. */
export function thudHeartOpportunity(w: World): string {
  if (w.swordCustody?.escort) return thudEscortDescription(w) ?? "";
  if (!heartJourney(w) || !w.visited.includes(PENS_ROOM) || w.thudHome || !characterCapabilities(w,"thud").canSpeak) return "";
  return thing(w,"thud")?.tags.includes("bound")
    ? "Thud is still clasped in the pens. An emergency route could give him a way home after he is actually freed; opening it alone does not release him."
    : "Thud wants a way out. An open emergency route gives him one from the pens; return to invite him. A usable Old Lift is another route, without changing the Heart.";
}

/** The epilogue speaks only for people and outcomes actually present. */
export function personalEnding(w: World) {
  const introduction = w.miloWaiting ? "You reach the surface alone. Milo is still waiting in the dungeon." : w.miloHome ? "You reach the surface. Milo is already safely home." : "Milo unfolds his map in the daylight and marks the way you actually took.";
  if (!heartJourney(w) || !w.visited.includes(PENS_ROOM)) return { introduction, thud: null };
  const thud = thing(w,"thud");
  const detail = thudEscortDescription(w) ?? (w.thudHome ? `Thud is safe at the surface. He left by ${w.thudHome.route === "emergency" ? "the escape route you opened at the Heart" : w.thudHome.liftPower === "manual" ? "the repaired manual lift" : "the water-powered lift"}.` : !characterCapabilities(w,"thud").canSpeak ? "Thud did not make it out. He was defeated in the dungeon." : thud?.tags.includes("bound") ? "Thud is still held in the Beast Pens. Opening passages did not release his clasp." : "Thud is free of his clasp but still in the Beast Pens. An available route alone did not send him home.");
  return { introduction, thud: detail };
}

export const HEART_PERSONAL_INSTRUCTIONS = `
Thud values his own freedom, not service to the party. In this Heart journey, free Thud can choose to go home when invited locally: help(target:thud,name:home,materials:[],place:player), safe risk. Consult world.thudDeparture for the checked route or blocker. This is a distinct action; saying a route exists, freeing his clasp, opening the Heart manifold or wishing him away does NOT send him home. Do not add friendship, a gift, healing, a new promise or player travel. Ask and say goodbye before the departure; he cannot answer after it.
An open Heart escape manifold gives him a direct emergency passage from the pens. An actual open pens-to-lift route and an explored, ready lift with an open exit are an independent alternative; its manual winch can be repaired using suitable flexible material or metal salvage and a carried tool, without visiting the Heart. Working water power is also valid. The engine checks his physical path, including the lift. He keeps belongings he still owns and carries; borrowed things are set down, and fitted parts stay fitted. A harness he gave away is not reclaimed. Defeated, restrained, burning, tethered or fighting Thud cannot leave until the actual obstacle is resolved. This costs one departure turn and does not end the player's journey. The governor does not control lift power or Foundry cooling in this ruleset. Never claim that it does.
`;
