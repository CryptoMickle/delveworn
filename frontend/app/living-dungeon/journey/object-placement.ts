/** Explicit placements are opt-in actions. Old zone-based histories keep their
 * original layout; coordinates are derived by replay, never trusted AI input. */
import type { Effect, Thing, World, Proposal } from "./engine";
import { materialAnchor, type MaterialStep } from "./material-reach";
import { approachForEffect, clearContact, contactRoute, type ContactMotion } from "./physical-contact";
import { floorDistance, floorObstacles, floorPlace, validPoint, walkRoute } from "./navigation";
import { roomLayout, type Point } from "./scene-layout";
import { characterCapabilities } from "./world-rules";
import { roomDefinition } from "./rooms";

export const placementRules = (w: World) => (w.living?.rules ?? 0) >= 9;
const ground = (t: Thing) => ["entry", "table", "gate"].includes(t.place);
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
const length = (route: Point[]) => route.slice(1).reduce((n,p,i)=>n+floorDistance(p,route[i]),0);
const round = (p: Point): Point => ({left:Math.round(p.left*100)/100,top:Math.round(p.top*100)/100});
const radial = (p: Point, radius: number, angle: number): Point => round({left:p.left+Math.cos(angle)*radius,top:p.top+Math.sin(angle)*radius/.667});

/** A base on free floor, with space for the object's footprint and nearby feet. */
export function clearPlacement(w: World, item: Thing, p: Point) {
  if (!validPoint(p) || p.left < 9 || p.left > 91 || p.top < 24 || p.top > 86) return false;
  const radius = item.tags.includes("barrier") ? 6 : 3;
  const layout = roomLayout(w);
  const obstacles = floorObstacles(w,"__placement__").filter(b=>b.id!==item.id);
  // Small loose materials that historically do not block walking still need
  // their own space when a new item is deliberately set beside them.
  for(const t of layout.floor.filter(t=>t.id!==item.id && !layout.navigationFloor.includes(t))) {
    const at=layout.pointFor(t.id);obstacles.push({id:t.id,left:at.left-3,right:at.left+3,top:at.top-2,bottom:at.top+2});
  }
  return !obstacles.some(b=>p.left+radius>b.left-1 && p.left-radius<b.right+1 && p.top+2>b.top-1 && p.top-3<b.bottom+1);
}

function dropRoute(w:World,item:Thing,point:Point,protectedPoint?:Point,keepBehind=false):Point[]|null {
  const start=roomLayout(w).pointFor("player"), radius=item.tags.includes("barrier")?11:9;
  const side=(p:Point)=>!protectedPoint || (p.left-point.left)*(protectedPoint.left-point.left)+(p.top-point.top)*(protectedPoint.top-point.top)*.667**2 > (keepBehind ? .8*floorDistance(p,point)*floorDistance(protectedPoint,point) : 1);
  const clear=(p:Point)=>floorDistance(p,point)>=7 && floorDistance(p,point)<=11.1 && side(p) && clearContact(w,"player",point,p,"object");
  if(clear(start))return [];
  const behind = protectedPoint && keepBehind ? [radial(point,radius,Math.atan2((protectedPoint.top-point.top)*.667,protectedPoint.left-point.left))] : [];
  return [...behind,...Array.from({length:16},(_,i)=>radial(point,radius,i*Math.PI/8))].filter(p=>validPoint(p)&&clear(p))
    .map(p=>walkRoute(w,p,start)).filter((r):r is Point[]=>!!r).sort((a,b)=>length(a)-length(b))[0]??null;
}

export function preparePlacement(w:World,e:Effect,steps:MaterialStep[],changes:string[],requestedPlayer?:Point):Point {
  if(!placementRules(w))throw new Error("Precise placement needs a current Living Dungeon journey.");
  const item=local(w,e.target),player=local(w,"player")!;
  if(!item || item.kind!=="object" || !item.tags.includes("portable"))throw new Error("Choose a real portable object. Fixed furniture cannot be carried.");
  if(player.tags.includes("bound") || !characterCapabilities(w,"player").canMove)throw new Error("Free your hands before carrying and placing things.");
  if(!["near","between"].includes(e.name) || e.materials.length!==(e.name==="between"?2:1) || new Set(e.materials).size!==e.materials.length || e.materials.includes(e.target) || e.traits.length || e.text || e.enabled)throw new Error("Name one real anchor to place beside, or two distinct anchors to place between.");
  if([...w.attachments,...(w.living?.links??[])].some(a=>a.material===item.id||a.target===item.id))throw new Error(`Detach ${item.name} and its connections before moving it.`);
  if(!ground(item) && !["player","milo"].includes(item.place))throw new Error(`Obtain ${item.name} from its holder before placing it.`);
  const anchors=e.materials.map(id=>{const t=local(w,id);if(!t)throw new Error("Choose an anchor that is actually in this room.");if(t.kind==="object"&&!ground(t))throw new Error("Use the holder as the anchor for a carried object.");return t;});
  const layout=roomLayout(w),anchorPoint=(t:Thing)=>t.id === "player" && requestedPlayer ? requestedPlayer : layout.pointFor(t.kind === "object" ? materialAnchor(w,t.id) : t.id),a=anchorPoint(anchors[0]),b=anchors[1]?anchorPoint(anchors[1]):null;
  if(b && floorDistance(a,b)<18)throw new Error("Those anchors are too close for a separate object between them. Move apart first.");
  const candidates=b ? [.5,.4,.6,.3,.7,.2,.8].map(f=>round({left:a.left+(b.left-a.left)*f,top:a.top+(b.top-a.top)*f}))
    : [11,15,19].flatMap(radius=>Array.from({length:16},(_,i)=>radial(a,radius,i*Math.PI/8)));
  const protectedPoint=b && anchors.some(t=>t.id==="player") ? requestedPlayer ?? layout.pointFor("player") : undefined;
  // Anchor positions describe the request BEFORE collecting the item. "Between
  // me and Gary" must not silently mean between Gary and the later pickup spot.
  const legal=candidates.filter(p=>clearPlacement(w,item,p));
  if(!legal.length)throw new Error("There is no clear floor at that placement. Choose another anchor or move into the open first.");
  if(item.place!=="player") {
    const motions:ContactMotion[]=[];
    approachForEffect(w,"player",item.place==="milo"?"milo":item.id,item.place==="milo"?"contact":"object",motions);
    steps.push(...motions.map(motion=>({kind:"approach" as const,motion})));
    const from=roomLayout(w).pointFor(item.id),previous=structuredClone(item);
    delete item.position;item.place="player";item.room="party";
    steps.push({kind:"gather",item:previous,from,point:roomLayout(w).pointFor("player")});
    changes.push(`You collect ${item.name} to place it.`);
  }
  for(const point of legal) {
    const route=dropRoute(w,item,point,protectedPoint,!!requestedPlayer && item.tags.includes("barrier"));
    if(!route)continue;
    if(route.length) {
      steps.push({kind:"approach",motion:{actor:"player",route,focus:point}});
      w.actors={...w.actors,player:route.at(-1)!};if(w.navigation)w.navigation.point=route.at(-1)!;
    }
    return point;
  }
  throw new Error("You cannot carry that object to a reachable side of the chosen spot. Clear a path first.");
}
export function applyPlacement(w:World,e:Effect,point:Point,changes:string[]) {
  const t=local(w,e.target)!;t.position=point;t.place=floorPlace(point);t.room=w.room;
  const anchors=e.materials.map(id=>id==="player"?"you":local(w,id)!.name).join(" and ");
  changes.push(`${t.name} is now on the floor ${e.name==="between"?"between":"beside"} ${anchors}.`);
}
export function clearHeldPositions(w:World) {
  for(const t of w.things) if(t.position && (!ground(t)||[...w.attachments,...(w.living?.links??[])].some(a=>a.material===t.id)))delete t.position;
}

/** Only deliberately positioned sound sources opt into this path. Legacy zone
 * reactions remain identical; a new sound attracts an actual reachable guard. */
export function respondToPlacedSound(before:World,w:World,p:Proposal,success:boolean,motions:ContactMotion[],changes:string[]) {
  if(!success || !p.effects.some(e=>["sound","trigger"].includes(e.kind)) || !w.lastSound?.point || !local(w,w.lastSound.source)?.position)return;
  const id=roomDefinition(w.room).watcher;if(!id || !characterCapabilities(w,id).canInvestigate)return;
  const guard=local(w,id)!;const original=roomLayout(before).pointFor(id);
  w.actors={...w.actors,[id]:original};guard.place=local(before,id)!.place;
  const route=contactRoute(w,id,w.lastSound.source,"object");
  // Replace the coarse promise that they investigated when a path may be blocked.
  for(let i=0;i<changes.length;i++)changes[i]=changes[i].replace(`${guard.name} investigates there through your next attempt.`,`${guard.name} hears the sound.`);
  if(route===null){changes.push(`${guard.name} cannot reach the sound; the way is blocked.`);return;}
  if(route.length){motions.push({actor:id,route,focus:w.lastSound.point});w.actors[id]=route.at(-1)!;guard.place=floorPlace(route.at(-1)!);}
  changes.push(`${guard.name} investigates the actual sound source through your next attempt.`);
}

export const PLACEMENT_INSTRUCTIONS = `
Precise object placement: use place(target:one real portable item,name:near,materials:[one actual anchor id]) to set it beside a person or object, or name:between,materials:[anchorA,anchorB] to put it between two real anchors. Defaults: place:table,tag:quiet,enabled:false,traits:[],text:"". Here materials are ANCHORS, not consumed inputs. Use player as an anchor for "me/here"; current room door id for "the door". The engine finds free reachable floor, gathers/carries/drops the item as one action, and stores its actual position. Do not invent coordinates, targets or materials. Do not add redundant pickup moves for loose/player/Milo-held items. Obtain NPC-held things explicitly first. Detach occupied materials and connections before moving them. Burning items still require uncertain/bold risk; water quantity and ownership do not change. Safe placement is normal for a reachable loose item. A failed risky placement can leave it carried, not at its requested destination. The anchors refer to the positions when asked; it will NOT keep tracking them afterwards. New things must be crafted first; use the explicit construction-result rules below for the same proposal and never guess a not-yet-created id. A placed screen blocks only the actual line of sight. A bell/lure sounds at its placed location, not throughout a whole zone. Placing a bell does not ring it or grant a remote trigger: sound requires reaching it; trigger requires a real tether/lure. Tiny objects are not walls; putting a thing near a door does not brace/open/repair the door. A request "between me and Witness" needs materials:["player","witness"] and name:between, never a broad move-to-gate. If there is no clear spot, explain what needs moving rather than silently changing the requested relationship.
`;
