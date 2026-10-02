import type { Proposal, World } from "./engine";
import type { Point } from "./navigation";
import { roomDefinition } from "./rooms";
import { roomLayout } from "./scene-layout";

export type MiloWaiting = { room: number; point: Point };
export const travelsAlone = (w: World) => !!(w.miloHome || w.miloWaiting);
export const miloIsPresent = (w: World) => w.things.some(t => t.id === "milo" && (t.room === "party" || t.room === w.room));
export const waitingMessage = (w: World, nameRoom = false) => `Milo is waiting ${!nameRoom && !w.won && w.miloWaiting?.room === w.room ? "here" : `in ${roomDefinition(w.miloWaiting!.room).name}`}.`;

/** Adopt an existing waiting order only at a recorded replay boundary. No turn,
 * new instruction or movement is introduced; the earlier journal stays exact. */
export const hasLegacyWait = (w: World) => (w.living?.rules ?? 0) >= 9 && !w.won && !w.miloHome && !w.miloWaiting && w.company?.status === "waiting" && w.company.room === w.room && miloIsPresent(w);
export function adoptLegacyWait(w: World) {
  if (!hasLegacyWait(w)) throw new Error("There is no waiting instruction to continue here.");
  w.miloWaiting = {room:w.room,point:{...roomLayout(w).pointFor("milo")}};
  w.company!.message = "Milo is waiting here. You can explore other rooms and return for him.";
  syncWaitingMilo(w);
}

/** New wait-here orders own this state. Historical stay orders replay unchanged. */
export function syncWaitingMilo(w: World) {
  if (!w.miloWaiting) return;
  const wait = w.miloWaiting;
  if (wait.room === w.room && w.actors?.milo) wait.point = { ...w.actors.milo };
  for (const item of w.things.filter(t => t.id === "milo" || t.kind === "object" && t.place === "milo")) item.room = wait.room;
}

/** Call only after a present Milo accepts a replacement order. His belongings
 * rejoin the party at their actual holder, never remotely. */
export function rejoinMilo(w: World) {
  if (!w.miloWaiting) return;
  if (!miloIsPresent(w)) throw new Error(`${waitingMessage(w)} Return there before changing his task.`);
  w.actors = { ...w.actors, milo: w.actors?.milo ?? { ...w.miloWaiting.point } };
  for (const item of w.things.filter(t => t.id === "milo" || t.kind === "object" && t.place === "milo")) item.room = "party";
  delete w.miloWaiting;
}

export function waitHereProposal(): Proposal {
  return { status:"ready", garyDecision:"none", agreements:[], risk:"safe", understanding:"Milo, wait here while I explore.", assumption:"You can leave this room and return for him.", reason:"Milo and anything he carries stay at this spot.", effects:[{kind:"help",target:"milo",name:"wait-here",place:"player",tag:"quiet",enabled:false,materials:[],traits:[],text:""}] };
}

export const MILO_WAIT_INSTRUCTIONS = `
Milo can wait independently in a room while the player explores elsewhere. For "wait here", "stay here", "stay put" or "wait while I go", use one safe help(target:milo,name:wait-here,materials:[],place:player). This replaces the old name:stay restriction for NEW requests: never claim that the player must recall Milo before leaving. Milo stays at his actual floor position with anything he carries. A requested final travel may follow this order in the same request; only the player leaves. For waiting elsewhere in this room, a real move of Milo can precede wait-here. Ordinary "wait a turn" is still kind:wait. world.miloWaiting records the room and position, not a rescue or immunity. When the player returns, Milo is still waiting; help(name:follow,target:milo) makes him rejoin and carry his things with the party again. A new local fetch/hold/operate/move order replaces waiting. While in another room, the player cannot summon, command, speak to, or hand items to Milo remotely: explain his actual waiting room and return there first. Do not pretend he travelled with the player or reached home. The player may leave for the surface alone, but Milo remains in the dungeon and the ending must say so; Return from the surface allows collecting him afterwards. Questions about waiting are information, not an order.
`;
