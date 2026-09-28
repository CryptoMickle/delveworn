import type { Effect, Proposal, Save, World } from "./engine";
import { looseMaterial } from "./world-rules";
import { ALCOVE_ROOM, ROOMS, roomDefinition } from "./rooms";

export const SIDE_SCENARIO = "stores-alcove-v1";
export const EXPEDITION_SCENARIO = "journey-alcove-v1";
export const EXPEDITION_SAVE_KEY = "delveworn:journey-expanded:v1";
export type JourneyScenario = typeof SIDE_SCENARIO | typeof EXPEDITION_SCENARIO;
export const SIDE_SAVE_KEY = "delveworn:journey-alcove:v1";
export const HATCH_POSITION = { left: 12, top: 35 };
export const sideTrip = (w: World) => (w.scenario === SIDE_SCENARIO || w.scenario === EXPEDITION_SCENARIO);
export const isHatch = (id: string) => id === "supply-hatch" || id === "alcove-return";
export function newSideSave(): Save {
  return {version:12,scenario:SIDE_SCENARIO,legacyEntries:0,contactEntries:0,materialEntries:0,helperEntries:0,reportEntries:0,soundEntries:0,spacingEntries:0,runId:crypto.randomUUID(),entries:[]};
}
export function newExpandedSave(): Save {
  return {...newSideSave(),version:13,scenario:EXPEDITION_SCENARIO};
}
export function seedExpandedJourney(w: World): World {
  w.scenario=EXPEDITION_SCENARIO;
  return addAlcoveThings(w);
}
/** A separate starting situation, never an insertion into a historical expedition. */
export function seedSideTrip(w: World): World {
  w.scenario=SIDE_SCENARIO;w.room=1;w.visited=[1];
  const milo=w.things.find(t=>t.id==="milo")!;
  milo.tags=milo.tags.filter(t=>t!=="bound");milo.place="entry";
  return addAlcoveThings(w);
}
/** Identical physical supplies; the starting party is determined by the saved scenario. */
function addAlcoveThings(w: World): World {
  w.things.push(
    {id:"supply-hatch",name:"Supply hatch",kind:"object",place:"gate",room:1,tags:["metal"],description:"A locked iron hatch into the optional Supply Alcove. Kevin carries its key. An intact metal tool or a crafted lever can try to pry the lock. The alcove leads back here, not onward to the archive."},
    {id:"alcove-return",name:"Hatch to Kevin’s stores",kind:"object",place:"gate",room:ALCOVE_ROOM,tags:["metal"],description:"The inside of the supply hatch. Its inside latch opens freely, even without the key. Return to Kevin’s stores with Milo and whatever you carry."},
    {id:"supply-key",name:"Supply key",kind:"object",place:"kevin",room:1,tags:["metal","portable"],description:"Kevin’s key to the supply hatch, not Gary’s key. Kevin is willing to lend it; a return promise still matters. It is not used up when you unlock the hatch."},
    {id:"alcove-torch",name:"Wall torch",kind:"object",place:"table",room:ALCOVE_ROOM,tags:["wooden","burning"],description:"A steady wall flame. Water or wet cloth can extinguish it."},
    {id:"spare-cord",name:"Coil of spare cord",kind:"object",place:"table",room:ALCOVE_ROOM,tags:["flexible","portable"],description:"One strong cord left among the spares. Yours to take. It can bind, tie a remote trigger, or become part of a construction; one use at a time."},
    {id:"spare-fabric",name:"Folded spare fabric",kind:"object",place:"table",room:ALCOVE_ROOM,tags:["cloth","flexible","portable"],description:"One piece of spare cloth, free to take. It can muffle, cover, or join a construction. Soak it before using it on a flame."},
    {id:"spare-slats",name:"Bundle of spare slats",kind:"object",place:"table",room:ALCOVE_ROOM,tags:["wooden","portable"],description:"One bundle of wooden slats, free to take. Useful for a screen, support or improvised lever. Consumed materials do not grow back when you revisit."},
  );
  return w;
}
export type RoomConnection = { destination: number; door: string | null; optional?: boolean };
export function roomConnections(w: World): RoomConnection[] {
  if (sideTrip(w) && w.room===ALCOVE_ROOM) return [{destination:1,door:"alcove-return"}];
  return [{destination:w.room+1,door:roomDefinition(w.room).door},...(w.room>0?[{destination:w.room-1,door:null}]:[]),...(sideTrip(w)&&w.room===1?[{destination:ALCOVE_ROOM,door:"supply-hatch",optional:true}]:[])];
}
export function destinationName(destination: number) {
  return destination===ROOMS.length ? "the surface" : roomDefinition(destination).name;
}
export function validateHatch(w: World, e: Effect, p: Proposal) {
  if(!sideTrip(w)||!isHatch(e.target)||e.kind!=="tag")return;
  const hatch=w.things.find(t=>t.id===e.target && t.room===w.room);
  if(!hatch)return; // Normal local-target validation supplies the error.
  if(e.tag==="open"&&!e.enabled&&hatch.tags.includes("broken"))throw new Error("The broken hatch cannot latch shut again.");
  const forcing=e.tag==="broken"&&e.enabled;
  if(!forcing&&!(e.tag==="open"&&e.enabled&&!hatch.tags.includes("open")))return;
  if(!forcing&&(e.target==="alcove-return"||hatch.tags.includes("broken")))return;
  const carried=w.things.filter(t=>["player","milo"].includes(t.place)&&t.room==="party"&&looseMaterial(w,t));
  if(!forcing&&carried.some(t=>t.id==="supply-key"))return;
  const tool=carried.some(t=>t.tags.includes("metal")&&t.tags.includes("tool")||w.living?.functions[t.id]?.includes("lever"));
  if(!tool)throw new Error("The supply hatch needs Kevin’s supply key, or an intact metal tool or crafted lever that you or Milo carry.");
  if(p.risk!=="bold")throw new Error("Prying the supply hatch without its key needs a bold attempt; the lock may resist.");
}
/** Two visible faces of one passage share their physical condition. */
export function syncHatch(before: World, next: World) {
  if(!sideTrip(next))return;
  const ids=["supply-hatch","alcove-return"];
  const changed=ids.map(id=>next.things.find(t=>t.id===id)!).find(t=>JSON.stringify(t.tags)!==JSON.stringify(before.things.find(old=>old.id===t.id)?.tags));
  if(!changed)return;
  if(changed.tags.includes("broken")&&!changed.tags.includes("open"))changed.tags.push("open");
  for(const id of ids)next.things.find(t=>t.id===id)!.tags=[...changed.tags];
}
export const SIDE_TRIP_INSTRUCTIONS = `
This separate practice uses scenario stores-alcove-v1. It STARTS with you and a free Milo in Kevin's stores; do not invent an earlier rescue or earned favour. world.connections.routes is the authoritative room graph. Room 5 is the optional Supply Alcove, connected ONLY to room 1. Destination 4 remains escape ONLY from room 3. Never add/subtract room indices to invent a route. Travel is one safe effect on its own. No branch is required to finish the main journey.
At Kevin's stores, supply-hatch is a separate locked iron door, unrelated to stores-door/loading ramp. Kevin has supply-key. While Kevin is friendly, free and able to speak, ordinary move(supply-key,player) is already allowed, just like his other available supplies. A new return promise is OPTIONAL, never a prerequisite you should invent. If the player explicitly says to take the key without a new promise or permanent ownership, use the safe move alone; possession remains a loan, not a gift. Only add a promise if the player actually offers or agrees to one. Borrowing can use promise(target:kevin,name:return-item,materials:[supply-key],text:a real return promise), then move(supply-key,player); a willing gift uses agreement. Existing talk, Milo fetching, tools and combat still follow their real rules. Nothing is transferred by dialogue alone. Gary's key does not fit. Opening from outside needs supply-key carried by you or Milo (safe), or a carried intact metal tool/crafted lever (bold). Use tag(open,true) on supply-hatch. Do not invent an unlock effect. A broken hatch stays open. From inside, tag(open,true) on alcove-return is always safe: the inside latch needs no key. Both faces refer to the same door. Close it with tag(open,false).
The alcove has exactly the visible finite spares: cord, fabric and slats. These are free to take, not an automatic reward, and do not respawn. Milo can fetch them or follow/wait under existing rules. Leaving still requires Milo ready to travel. Things left on the floor stay in that room. Kevin is not in the alcove and cannot speak or hand over items remotely. Return to room 1 to talk with him or return his key. Suggestions should build on the player's idea, not demand one recipe.
`;

export function sideTripInstructions(w: World): string {
  if(w.scenario===EXPEDITION_SCENARIO)return SIDE_TRIP_INSTRUCTIONS.replace(
    "This separate practice uses scenario stores-alcove-v1. It STARTS with you and a free Milo in Kevin's stores; do not invent an earlier rescue or earned favour.",
    "This is a full expedition, scenario journey-alcove-v1. It STARTS in the Watch Room with Milo bound and Gary guarding him. Only the actual journal and current state prove a rescue, a loan, a gift or a promise. Never describe the start as Kevin's practice. Kevin and his supply key are in room 1, not available to speak or transfer from the Watch Room. The optional alcove exists later in the same journey; it is not a separate practice once reached. Every effect still needs a person or material physically present."
  );
  return SIDE_TRIP_INSTRUCTIONS;
}
