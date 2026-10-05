import { discoveryConnections } from './discovery-rules';
import { UNDERCROFT_ROOM, SAFARI_ROOM, FACE_PASSAGE_ROOM } from './discovery-rooms';
import type { Effect, Proposal, Save, World } from "./engine";
import { looseMaterial } from "./world-rules";
import { ALCOVE_ROOM, WORKS_ROOM, PENS_ROOM, LIFT_ROOM, ROOMS, DEEPER_ROOMS, roomDefinition } from "./rooms";
import {HEART_INSTRUCTIONS} from "./heart-rules";
import {HEART_SCENARIO,heartJourney,extendHeartJourney,FOUNDRY_ROOM,OFFICE_ROOM,HEART_ROOM} from './heart-rooms';

export const SIDE_SCENARIO = "stores-alcove-v1";
export const EXPEDITION_SCENARIO = "journey-alcove-v1";
export const DEEPER_SCENARIO = "journey-deeper-v1";
export const DEEP_ECHO_STORY = "Echo knows only what actually reached him. Beyond his gate, daylight is one choice. The flooded works and beast pens offer a way to learn what lies below.";
export { EXPEDITION_SAVE_KEY, SIDE_SAVE_KEY } from "./save-keys";
export type JourneyScenario = typeof SIDE_SCENARIO | typeof EXPEDITION_SCENARIO | typeof DEEPER_SCENARIO | typeof HEART_SCENARIO;
export const HATCH_POSITION = { left: 12, top: 35 };
export const sideTrip = (w: World) => (w.scenario === SIDE_SCENARIO || w.scenario === EXPEDITION_SCENARIO || deeperJourney(w));
export const deeperJourney = (w: World) => w.scenario === DEEPER_SCENARIO || heartJourney(w);
export const isHatch = (id: string) => id === "supply-hatch" || id === "alcove-return";
export function newSideSave(): Save {
  return {version:12,scenario:SIDE_SCENARIO,legacyEntries:0,contactEntries:0,materialEntries:0,helperEntries:0,reportEntries:0,soundEntries:0,spacingEntries:0,runId:crypto.randomUUID(),entries:[]};
}
export function newExpandedSave(): Save {
  return {...newSideSave(),version:13,scenario:EXPEDITION_SCENARIO};
}
export function newDeeperSave(): Save {
  return {...newExpandedSave(),version:14,scenario:DEEPER_SCENARIO};
}
export function newOpeningSave(): Save { return {...newDeeperSave(),version:16,echoReserveVersion:1,scenario:HEART_SCENARIO}; }
/** A new campaign starts its own journal; historical openings are never upgraded. */
export function newCampaignSave(): Save { return {...newOpeningSave(),campaignVersion:1,discoveryVersion:1,discoveryEntries:0,repairSupportEntries:0}; }
export function newHeartSave(): Save { return {...newDeeperSave(),version:15,scenario:HEART_SCENARIO}; }
export function seedHeartJourney(w: World): World { return extendHeartJourney(seedDeeperJourney(w)); }
export function seedExpandedJourney(w: World): World {
  w.scenario=EXPEDITION_SCENARIO;
  return addAlcoveThings(w);
}
/** Only the new scenario gets these places and finite materials. */
export function seedDeeperJourney(w: World): World {
  seedExpandedJourney(w);
  return extendDeeperJourney(w);
}
/** Adds the new chapter after a complete replay of an older expedition. */
export function extendDeeperJourney(w: World): World {
  if(!w.things.some(t=>t.id==="supply-hatch"))addAlcoveThings(w);
  w.scenario=DEEPER_SCENARIO;
  if(w.living)w.living.suspicion=Array.from({length:9},(_,i)=>w.living!.suspicion[i]??0);
  for(const [number,room] of Object.entries(DEEPER_ROOMS)){
    w.things.push({id:room.door,name:number===String(LIFT_ROOM)?"Lift to the surface":"Passage to the old lift",kind:"object",place:"gate",room:Number(number),tags:["wooden"],description:"A physical passage. Open it before travelling with Milo."});
    w.things.push({id:room.torch,name:"Wall torch",kind:"object",place:"table",room:Number(number),tags:["wooden","burning"],description:"An interactive wall flame. Water or wet cloth can put it out."});
  }
  w.things.push(
    {id:"works-pump",name:"Broken water pump",kind:"object",place:"table",room:WORKS_ROOM,tags:["metal","broken"],description:"A damaged pump. Its repair and the sluice determine whether water power reaches the old lift."},
    {id:"works-sluice",name:"Sluice wheel",kind:"object",place:"gate",room:WORKS_ROOM,tags:["metal"],description:"This wheel controls where the water runs. Turning it changes the flooded passage."},
    {id:"works-timber",name:"Loose pump timber",kind:"object",place:"entry",room:WORKS_ROOM,tags:["wooden","portable"],description:"One sound length of timber. It could support a repair or another construction; there is no replacement."},
    {id:"works-spar",name:"Loose bracing spar",kind:"object",place:"table",room:WORKS_ROOM,tags:["wooden","portable"],description:"One sturdy spar. Wedge the turned sluice with it, or take it for another purpose. It will not reappear."},
    {id:"thud",name:"Thud",kind:"person",place:"gate",room:PENS_ROOM,tags:["bound"],description:"An orc imprisoned under a sign that calls him a beast. He can speak, refuses to be owned, and guards the hauling harness strapped beside him. He wants the painful clasp opened or a real act of trust before sharing it."},
    {id:"pens-harness",name:"Thud’s hauling harness",kind:"object",place:"thud",room:PENS_ROOM,tags:["cloth","flexible","portable"],description:"Thud's strong harness. It can run the old lift's manual winch. It remains his until he gives it away."},
    {id:"pens-bar",name:"Loose iron pry bar",kind:"object",place:"entry",room:PENS_ROOM,tags:["metal","tool","portable"],description:"A short iron bar left beside the pen. It can open the restraint clasp or fit metal salvage into the lift winch."},
    {id:"lift-winch",name:"Lift winch",kind:"object",place:"table",room:LIFT_ROOM,tags:["metal","broken"],description:"A manual winch for the lift. It needs a real repair or a source of power."},
    {id:"lift-salvage",name:"Lift salvage",kind:"object",place:"entry",room:LIFT_ROOM,tags:["metal","portable"],description:"One small cache of salvage. It can make a slower local repair if both routes below failed."},
  );
  return w;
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
  const discoveries=discoveryConnections(w);
  if(discoveries)return discoveries;
  const routes=baseConnections(w);
  if(w.discovery && w.room===0) routes.push({destination:UNDERCROFT_ROOM,door:"discovery-stairs",optional:true},{destination:SAFARI_ROOM,door:"discovery-wall",optional:true},{destination:FACE_PASSAGE_ROOM,door:"discovery-face",optional:true});
  // Operating the manifold opens real escape routes on the map, not just an epilogue line.
  if(heartJourney(w)&&w.things.find(t=>t.id==='heart-manifold')?.tags.includes('open')&&[6,7,9,10].includes(w.room))return [{destination:4,door:null},...routes];
  return routes;
}
function baseConnections(w: World): RoomConnection[] {
  if(heartJourney(w)) {
    if(w.room===LIFT_ROOM)return [{destination:4,door:'lift-exit'},{destination:FOUNDRY_ROOM,door:'lift-exit'},{destination:OFFICE_ROOM,door:'lift-exit'},{destination:WORKS_ROOM,door:null},{destination:PENS_ROOM,door:null}];
    if(w.room===FOUNDRY_ROOM)return [{destination:HEART_ROOM,door:'foundry-exit'},{destination:LIFT_ROOM,door:null}];
    if(w.room===OFFICE_ROOM)return [{destination:HEART_ROOM,door:'office-exit'},{destination:LIFT_ROOM,door:null}];
    if(w.room===HEART_ROOM)return [{destination:4,door:'heart-exit'},{destination:FOUNDRY_ROOM,door:null},{destination:OFFICE_ROOM,door:null}];
  }
  if (deeperJourney(w)) {
    if(w.room===3)return [{destination:4,door:"echo-door"},{destination:WORKS_ROOM,door:"echo-door"},{destination:PENS_ROOM,door:"echo-door"},{destination:2,door:null}];
    if(w.room===WORKS_ROOM)return [{destination:LIFT_ROOM,door:"works-exit"},{destination:3,door:null}];
    if(w.room===PENS_ROOM)return [{destination:LIFT_ROOM,door:"pens-exit"},{destination:3,door:null}];
    if(w.room===LIFT_ROOM)return [{destination:4,door:"lift-exit"},{destination:WORKS_ROOM,door:null},{destination:PENS_ROOM,door:null}];
  }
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
This separate practice uses scenario stores-alcove-v1. It STARTS with you and a free Milo in Kevin's stores; do not invent an earlier rescue or earned favour. world.connections.routes is the authoritative room graph. Room 5 is the optional Supply Alcove, connected ONLY to room 1. Destination 4 remains escape ONLY from room 3. Never add/subtract room indices to invent a route. Travel is one safe step; it may be the final effect after requested actions in this room, including opening the hatch. No branch is required to finish the main journey.
At Kevin's stores, supply-hatch is a separate locked iron door, unrelated to stores-door/loading ramp. Kevin has supply-key. While Kevin is friendly, free and able to speak, ordinary move(supply-key,player) is already allowed, just like his other available supplies. A new return promise is OPTIONAL, never a prerequisite you should invent. If the player explicitly says to take the key without a new promise or permanent ownership, use the safe move alone; possession remains a loan, not a gift. Only add a promise if the player actually offers or agrees to one. Borrowing can use promise(target:kevin,name:return-item,materials:[supply-key],text:a real return promise), then move(supply-key,player); a willing gift uses agreement. Existing talk, Milo fetching, tools and combat still follow their real rules. Nothing is transferred by dialogue alone. Gary's key does not fit. Opening from outside needs supply-key carried by you or Milo (safe), or a carried intact metal tool/crafted lever (bold). Use tag(open,true) on supply-hatch. Do not invent an unlock effect. A broken hatch stays open. From inside, tag(open,true) on alcove-return is always safe: the inside latch needs no key. Both faces refer to the same door. Close it with tag(open,false).
The alcove has exactly the visible finite spares: cord, fabric and slats. These are free to take, not an automatic reward, and do not respawn. Milo can fetch them or follow/wait under existing rules. Travelling together requires Milo free and ready. If world.miloWaiting records an explicitly waiting companion, the player may use a checked route alone; Milo and his belongings stay in that actual room. Things left on the floor stay in that room. Kevin is not in the alcove and cannot speak or hand over items remotely. Return to room 1 to talk with him or return his key. Suggestions should build on the player's idea, not demand one recipe.
`;

export function sideTripInstructions(w: World): string {
  const instructions = w.opening ? SIDE_TRIP_INSTRUCTIONS.replace(/While Kevin is friendly[\s\S]*?a willing gift uses agreement\./,
    "This opt-in opening uses scoped permissions in world.openingRules. Kevin explicitly offers only hammer and stores-boards while his warning has not resolved as acted. supply-key, canvas and stores-water need an actual agreement(handover), gift or trade, even when he is friendly. Borrowing may use an explicitly accepted return-item promise plus handover; do not invent a promise. Dialogue or a promise alone never transfers an item. Gary friendship alone grants neither key nor passage. His formal deal grants those specified uses; requesting a separate service uses uncertain/bold operate even if he is friendly. Other rules stay unchanged.") : SIDE_TRIP_INSTRUCTIONS;
  if(deeperJourney(w))return instructions.replace(
    "This separate practice uses scenario stores-alcove-v1. It STARTS with you and a free Milo in Kevin's stores; do not invent an earlier rescue or earned favour.",
    (heartJourney(w)?"This is an eleven-room expedition, scenario journey-heart-v1. It starts":"This is a longer expedition, scenario journey-deeper-v1. It starts")+" in the Watch Room with Milo bound. Room 3 Echo offers a real choice: destination 4 is the surface and ENDS this run; destinations 6 Flooded Works and 7 Beast Pens continue below, and each independently connects to room 8 Old Lift. Room 8 can return to the surface through destination 4. world.connections.routes is the authoritative graph. Never infer a route by adding room numbers. Only actual history proves any rescue or promise."
  ).replace("Destination 4 remains escape ONLY from room 3.","Destination 4 is the surface from Echo or Old Lift, following the exact route listed in world.connections.routes.").replace("No branch is required to finish the main journey.","The lower branches are optional; either branch can reach the Old Lift. Never require parts from both.") + `
In Flooded Works, works-sluice controls the water. tag(works-sluice,open,true) turns it; without a wooden brace, a tied flexible line or Milo actively holding it, it springs back on the following turn. brace(works-sluice,materials:[one loose wooden support or flexible line]) fixes it open; a line stays attached until detached. A repaired works-pump plus open sluice powers the Old Lift; repair(works-pump,materials:[one loose wooden part]) needs a carried metal tool or working lever. The wooden part remains installed. An open or broken sluice clears the works passage. A bold climb(works-exit,materials:[one loose flexible safety line]) can cross floodwater without draining it, anchoring the line. Opening the works door without either is impossible. Milo can hold the sluice using help(milo,name:hold,materials:[loose rope or wood id,works-sluice],place:gate); his grip is temporary and leaving releases it. In Beast Pens, Thud the orc starts bound by an iron clasp. Read his current tags, item ownership and locations: earlier release, handover and repair persist on return. He can talk, fight and own items. Release needs an actual carried metal tool or lever; a real food handover or freeing him can win trust. His harness belongs to him until an actual gift or trade. Taking it boldly changes possession, not ownership. A polite line alone does not transfer it. The Old Lift rises with power from the works OR repair(lift-winch,materials:[one flexible harness or metal salvage]); metal salvage also needs a carried metal tool. A repair part stays fitted. The local lift salvage makes a fallback route even if both lower branches were abandoned. Open lift-exit only when powered or repaired. These facts are visible in world.deepRules and the actual objects. Do not claim an unperformed repair, transfer or opened route.
` + (heartJourney(w)?HEART_INSTRUCTIONS:"");
  if(w.scenario===EXPEDITION_SCENARIO)return instructions.replace(
    "This separate practice uses scenario stores-alcove-v1. It STARTS with you and a free Milo in Kevin's stores; do not invent an earlier rescue or earned favour.",
    "This is a full expedition, scenario journey-alcove-v1. It STARTS in the Watch Room with Milo bound and Gary guarding him. Only the actual journal and current state prove a rescue, a loan, a gift or a promise. Never describe the start as Kevin's practice. Kevin and his supply key are in room 1, not available to speak or transfer from the Watch Room. The optional alcove exists later in the same journey; it is not a separate practice once reached. Every effect still needs a person or material physically present."
  );
  return instructions;
}
