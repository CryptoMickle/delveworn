/** Voluntary company is opt-in. Old journals without these orders keep their
 * exact behaviour; following never advances errands, reports or room time. */
import { miloIsPresent, rejoinMilo } from "./milo-wait";
import type { Effect, Proposal, World } from "./engine";
import type { RoomBeat } from "./room-events";
import { activeHelper, cancelHelper } from "./milo-help";
import { characterCapabilities } from "./world-rules";
import { opponents } from "./combat";
import { contactRoute } from "./physical-contact";
import { roomLayout } from "./scene-layout";
import { floorPlace, validPoint, type Point } from "./navigation";

export type MiloCompany = { beforeInteraction?: true; status: "following" | "blocked" | "waiting" | "ended"; room: number; started: number; message: string };
/** A checked final visual position, like an action's saved scene. Recording it
 * once prevents later art/layout updates from changing a walking history. */
export type CompanyPosition = { point: Point; blocked: boolean };
export const companyRules = (w: World) => (w.living?.rules ?? 0) >= 9;
export const activeCompany = (w: World) => !!w.company && w.company.status !== "ended";
export const following = (w: World) => w.company?.status === "following" || w.company?.status === "blocked";
export const canFollow = (w: World) => companyRules(w) && miloIsPresent(w) && !w.miloHome && !w.won && characterCapabilities(w,"milo").canMove && characterCapabilities(w,"player").canMove && !opponents(w).length;
const followingMessage = "Milo is following you. Walking together costs no turn.";
const blockedMessage = "Milo cannot reach you. He waits here until you clear a path or come closer.";

function end(w: World, message: string, changes: string[]) {
  if (!activeCompany(w)) return;
  rejoinMilo(w);
  w.company!.status = "ended"; w.company!.message = message; changes.push(message);
}
export function interruptCompany(w: World, e: Effect, changes: string[]) {
  if (!activeCompany(w)) return;
  if (e.kind === "help" && ["bring","hold"].includes(e.name)) end(w,"Milo stops following or waiting to take on your new task.",changes);
  else if (e.kind === "move" && e.target === "milo") end(w,"Milo ends his previous instruction and goes where you asked.",changes);
}
export function applyCompany(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== "help" || !["follow","alongside","stay","wait-here"].includes(e.name) && !(e.name === "cancel" && activeCompany(w) && !activeHelper(w))) return false;
  if (e.name === "alongside" && !w.opening) throw new Error("Staying alongside during an interaction needs the current opening.");
  if (!companyRules(w) || e.target !== "milo" || p.risk !== "safe" || p.agreements.length || e.materials.length) throw new Error("Ask Milo to follow you or wait here as a safe request, without materials.");
  if (!miloIsPresent(w)) throw new Error("Return to Milo before changing his instructions. He cannot hear you from another room.");
  if (e.name === "cancel" && w.miloWaiting) { end(w,"Milo rejoins your travelling party.",changes); return true; }
  if (e.name === "cancel") { end(w,"Milo stops following and stays where he is. He is still part of your travelling party.",changes); return true; }
  if (!canFollow(w)) throw new Error("Free Milo and yourself, and end any fight before asking him to follow or wait.");
  if ((e.name === "follow" || e.name === "alongside" && w.company?.beforeInteraction) && w.company?.status === "following" || e.name === "stay" && w.company?.status === "waiting") throw new Error(["follow","alongside"].includes(e.name) ? "Milo is already following you." : "Milo is already waiting here.");
  if (e.name === "wait-here" && w.miloWaiting) throw new Error("Milo is already waiting here. You can leave and return for him.");
  if (e.name !== "wait-here") rejoinMilo(w);
  cancelHelper(w,"Milo stops his errand to follow your new instruction.",changes);
  if (e.name === "wait-here") {
    w.miloWaiting = {room:w.room,point:{...roomLayout(w).pointFor("milo")}};
    for (const t of w.things.filter(t=>t.id==="milo" || t.kind==="object"&&t.place==="milo")) t.room=w.room;
    w.company={status:"waiting",room:w.room,started:w.turn+1,message:"Milo is waiting here. You can explore other rooms and return for him."};
    changes.push(w.company.message); return true;
  }
  w.company = { ...(e.name === "alongside" ? {beforeInteraction:true as const} : {}), status:["follow","alongside"].includes(e.name) ? "following" : "waiting", room:w.room, started:w.turn+1, message:["follow","alongside"].includes(e.name) ? followingMessage : "Milo is waiting here. Ask him to follow before leaving this room together." };
  changes.push(w.company.message); return true;
}

/** Positions for this free walk only. An interrupted animation supplies Milo's
 * actual feet, so redirection never starts him at the old future destination. */
export function companyRoute(w: World, from?: Point): Point[] | null {
  if (!following(w) || !canFollow(w) || w.company!.room !== w.room) return [];
  if (from && !validPoint(from)) throw new Error("Milo's position is unavailable.");
  const candidate = from ? {...w,actors:{...w.actors,milo:from}} : w;
  return contactRoute(candidate,"milo","player");
}
export function applyCompanyPosition(w: World, position: CompanyPosition) {
  if (!companyRules(w) || !following(w) || !canFollow(w) || w.company!.room !== w.room || !position || Object.keys(position).sort().join() !== "blocked,point" || !validPoint(position.point) || typeof position.blocked !== "boolean") throw new Error("Invalid companion walking position.");
  w.actors = {...w.actors,milo:{...position.point}};
  w.things.find(t=>t.id === "milo")!.place = floorPlace(position.point);
  w.company!.status = position.blocked ? "blocked" : "following";
  w.company!.message = position.blocked ? blockedMessage : followingMessage;
}

/** Keep company after an action too, with an explicit, playable approach. */
export function advanceCompany(w: World, changes: string[]): RoomBeat[] {
  if (!activeCompany(w) || w.miloWaiting) return [];
  if (!canFollow(w)) { end(w,w.won ? "Milo leaves with you; your following agreement is complete." : "Milo stops following or waiting because the party can no longer move safely. Ask him again when it is safe.",changes); return []; }
  if (w.company!.room !== w.room) { w.company!.room=w.room;changes.push("Milo comes through with you and keeps following in this room."); }
  if (!following(w)) return [];
  const route=companyRoute(w), start=roomLayout(w).pointFor("milo"), previous=w.company!.status;
  const before=structuredClone(w);
  applyCompanyPosition(w,{point:route?.at(-1) ?? start,blocked:route === null});
  const beats:RoomBeat[]=[];
  if (route?.length) beats.push({kind:"approach",target:"milo",name:"Milo",text:"Milo follows and stops beside you.",from:route[0],point:route.at(-1)!,route,frame:before});
  if (previous !== w.company!.status) {changes.push(w.company!.message);beats.push({kind:"notice",target:"milo",name:"Milo",text:w.company!.message,point:roomLayout(w).pointFor("milo"),frame:structuredClone(w)});}
  return beats;
}
export function checkCompanyTravel(w: World) {
  if (w.miloWaiting) return;
  if (w.company?.status === "waiting") throw new Error("Milo is waiting here. Ask him to follow before leaving this room together.");
  if (following(w) && contactRoute(w,"milo","player") === null) throw new Error("Milo cannot reach you to leave together. Clear a path or come closer.");
}
export function companyProposal(name: "follow" | "stay" | "cancel"): Proposal {
  return {status:"ready",garyDecision:"none",agreements:[],risk:"safe",understanding:name === "follow" ? "Milo, follow me." : name === "stay" ? "Milo, wait here until I call you." : "Milo, stop following me.",assumption:"",reason:"",effects:[{kind:"help",target:"milo",name,place:"player",tag:"quiet",enabled:false,materials:[],traits:[],text:""}]};
}
