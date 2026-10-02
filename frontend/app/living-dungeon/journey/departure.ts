import { travelsAlone } from "./milo-wait";
import { miloIsHere } from "./milo-home";
import type { Proposal, World } from "./engine";
import { materialRules } from "./material-reach";
import { roomConnections } from "./side-trip";
import { contactRoute } from "./physical-contact";

/** A departure is a final step after actions in this room. No instructions
 * about unseen rooms or old single-step journeys are reinterpreted. */
export function departureParts(world:World,p:Proposal) {
  if(p.effects.length<2||!p.effects.some(e=>e.kind==="travel"))return null;
  if(!materialRules(world))throw new Error("This older journey needs travel as its own action.");
  if(p.effects.filter(e=>e.kind==="travel").length!==1||p.effects.at(-1)!.kind!=="travel")throw new Error("Choose one destination and put leaving last. Explore the next room before planning actions there.");
  const leave=p.effects.at(-1)!,destination=Number(leave.target);
  if(!Number.isInteger(destination)||String(destination)!==leave.target||!roomConnections(world).some(c=>c.destination===destination))throw new Error("Choose a passage that actually leads out of this room.");
  if(p.effects.some(e=>["remember","forget","reflect"].includes(e.kind)))throw new Error("Keep advice and memory updates separate from leaving the room.");
  return {
    preparation:{...p,effects:p.effects.slice(0,-1)},
    travel:{...p,effects:[leave],risk:"safe" as const,agreements:[],garyDecision:"none" as const},
  };
}
export function validateDepartureReach(world:World,p:Proposal) {
  const route=roomConnections(world).find(c=>String(c.destination)===p.effects[0].target);
  const target=route?.door??{left:15,top:86};
  for(const actor of (!travelsAlone(world)&&miloIsHere(world)?["player","milo"]:["player"])) if(contactRoute(world,actor,target,"object")===null)throw new Error(`${actor==="player"?"You":"Milo"} cannot reach the passage. Clear a path before leaving.`);
}
export const DEPARTURE_INSTRUCTIONS = `
In current journeys a single request can include preparing a passage and entering it. "Open and enter the alcove" means tag(open,true,supply-hatch) then travel(target=5), using the real supply key or an explicitly chosen feasible method. Never ask to split opening and travel into separate requests or to confirm the ordinary turn cost. Use exactly one travel as the LAST effect after the requested current-room actions and any current-room dialogue. Every preparation keeps its actual risk/cost; the final travel itself is safe and costs one turn. Earlier successful steps remain if a later step fails. The engine rechecks the actual door, Milo, fighting, flooding, lift power, promises and carried belongings before departing. Missing keys, a damaged route, a blocked companion or an ambiguous destination are real obstacles; ask about those instead of inventing a new permission requirement. Ordinary named travel through an intact, safely openable door includes opening it; omit opening if already open. Do not silently force locks, steal keys, attack guards, repair machines, collect extra materials or choose between multiple exits. A request only to open a door does not authorize travel. A request naming an NPC opener uses operate with that NPC before the final travel. Do not add effects or speech in the unseen destination room.
`;
