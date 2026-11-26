import { HATCH_POSITION, sideTrip } from "./side-trip";
import { combatStatus } from "./combat";
import { CHARACTER_SCALE, PROP_SCALE, type SceneCharacter } from "../scene-scale";
import { onWorkbench, WALL_TORCH_POSITION, WORKBENCH_WIDTH, WORKBENCH_ASPECT } from "../item-layout";
import type { Thing, World } from "./engine";
import { roomDefinition, isMountedTorch } from "./rooms";
import { loosePropSize } from "./prop-shape";
import { discoveryPositions, discoveryPersonPosition, discoveryPersonPlacementAllowed, discoveryTorchPosition, discoveryWallMount, hasWorkbench } from "./discovery-scene";

export type Point = { left: number; top: number };
export const EXIT_POSITION = { left: 88, top: 39 };
export const CONDUIT_POSITION = { left: 12, top: 32 };
export const BENCH_POSITION = { left: 44, top: 54 };
const zones = ["entry", "table", "gate"];
const preferred: Record<string, Record<string, Point>> = {
  entry: { player: { left: 20, top: 82 }, milo: { left: 38, top: 84 }, npc: { left: 18, top: 51 } },
  table: { player: { left: 20, top: 56 }, milo: { left: 68, top: 63 }, npc: { left: 52, top: 40 } },
  gate: { player: { left: 87, top: 77 }, milo: { left: 64, top: 79 }, npc: { left: 70, top: 52 } },
};
export type Box = { left: number; right: number; top: number; bottom: number };
const overlaps = (a: Box, b: Box) => a.left < b.right + 1 && a.right > b.left - 1 && a.top < b.bottom + 1 && a.bottom > b.top - 1;
const box = (p: Point, width: number, height: number, above = 0, below = 0): Box => ({ left: p.left - width / 2, right: p.left + width / 2, top: p.top - height - above, bottom: p.top + below });
const inside = (b: Box) => b.left >= 3 && b.right <= 97 && b.top >= 2 && b.bottom <= 88;
export const hasPaintedProp = (t: Thing) => t.water !== undefined || t.id === "bell";
export const shortName = (t: Thing) => t.id === "milo" ? "Milo" : t.id === "kevin" ? "Kevin" : t.name;

/** Presentation only: actual locations and the saved simulation are never changed. */
export function roomLayout(world: World) {
  const things = world.things.filter(t => t.room === world.room || t.room === "party"), room = roomDefinition(world.room);
  const scenic: Record<string, Point> = ["journey-deeper-v1","journey-heart-v1"].includes(world.scenario??"") ? world.room === 6 ? {
    "works-pump": {left:17,top:47}, "works-sluice": {left:77,top:47},
  } : world.room === 8 ? {"lift-winch":{left:77,top:47}} : world.room === 9 ? {"foundry-forge":{left:22,top:41},"foundry-basin":{left:73,top:47}} : world.room===10 ? {"office-register":{left:22,top:40}} : world.room===11 ? {"heart-manifold":{left:20,top:45},"heart-governor":{left:74,top:44}} : {} : {};
  Object.assign(scenic, discoveryPositions(world));
  if (world.campaign && world.room === 8 && things.some(t => t.id === 'lift-route-plan' && t.place === 'table')) scenic['lift-route-plan'] = { left: 25, top: 30 };
  const exitPoint: Point = discoveryPositions(world)[room.door] ?? (world.scenario === "journey-heart-v1" && [9,10,11].includes(world.room) ? {left:88,top:44} : ["journey-deeper-v1","journey-heart-v1"].includes(world.scenario??"") && world.room === 8 ? {left:50,top:32} : ["journey-deeper-v1","journey-heart-v1"].includes(world.scenario??"") && world.room === 7 ? {left:83,top:34} : ["journey-deeper-v1","journey-heart-v1"].includes(world.scenario??"") && world.room === 6 ? {left:92,top:46} : EXIT_POSITION);
  const torchPoint: Point = discoveryTorchPosition(world) ?? (["journey-deeper-v1","journey-heart-v1"].includes(world.scenario??"") && [6,7,8,9,10,11].includes(world.room) ? {left:8,top:26} : WALL_TORCH_POSITION);
  const points = new Map<string, Point>([[room.door, exitPoint], ["conduit", CONDUIT_POSITION], ...Object.entries(scenic)]);
  if(things.some(t=>t.id===room.torch && isMountedTorch(t))) points.set(room.torch,torchPoint);
  if(sideTrip(world)&&world.room===1)points.set("supply-hatch",HATCH_POSITION);
  const people = things.filter(t => t.kind === "person");
  const fixtures = [box(exitPoint, 13, 20, 0, 5)];
  if (things.some(t => t.id === "conduit")) fixtures.push(box(CONDUIT_POSITION, 11, 24, 0, 5));
  if(sideTrip(world)&&world.room===1)fixtures.push(box(HATCH_POSITION,13,20,0,5));
  const occupied: Box[] = [];
  const bodies: Box[] = [];
  const workbench = box(BENCH_POSITION, WORKBENCH_WIDTH / 10, WORKBENCH_WIDTH / WORKBENCH_ASPECT / 6.67);
  for (const t of [...people].sort((a, b) => CHARACTER_SCALE[b.id as SceneCharacter].height - CHARACTER_SCALE[a.id as SceneCharacter].height)) {
    const size = CHARACTER_SCALE[t.id as SceneCharacter];
    const start = discoveryPersonPosition(world, t) ?? preferred[t.id === "player" ? world.navigation?.anchorPlace ?? t.place : t.place]?.[t.id === "player" || t.id === "milo" ? t.id : "npc"] ?? preferred.entry.player;
    const candidates = [start];
    for (const y of [start.top, 40, 49, 62, 77, 84, 87]) for (const x of [18, 28, 40, 55, 68, 80, 87]) candidates.push({ left: x, top: y });
    candidates.sort((a, b) => Math.abs(a.left - start.left) + Math.abs(a.top - start.top) - Math.abs(b.left - start.left) - Math.abs(b.top - start.top));
    const bounds = (p: Point) => box(p, Math.max(size.height * size.aspect / 10, Math.min(30, Math.max(15, shortName(t).length * 1.9))), size.height / 6.67, 8);
    const point = candidates.find(p => inside(bounds(p)) && discoveryPersonPlacementAllowed(world,t.id,p) && !occupied.some(b => overlaps(bounds(p), b))
      // A person can stand behind the worktable, but not through its front or surface.
      && (!hasWorkbench(world) || p.top <= BENCH_POSITION.top - 14 || !overlaps(box(p, size.height * size.aspect / 10, size.height / 6.67), workbench))
      && !fixtures.some(b => overlaps(box(p, size.height * size.aspect / 10, size.height / 6.67), b))) ?? start;
    points.set(t.id, point); occupied.push(bounds(point));
    bodies.push(box(point, size.height * size.aspect / 10, size.height / 6.67));
  }
  // Small floor props can sit beside a figure without reserving the entire name caption.
  const floorOccupied = [...bodies, ...fixtures];
  if (hasWorkbench(world)) floorOccupied.push(box(BENCH_POSITION, WORKBENCH_WIDTH / 10, WORKBENCH_WIDTH / WORKBENCH_ASPECT / 6.67, 7, 5));
  const loose = things.filter(t => t.kind === "object" && zones.includes(t.place) && !isMountedTorch(t) && t.id !== room.door && t.id !== "conduit" && t.id !== "supply-hatch" && !world.attachments.some(a => a.material === t.id));
  const positioned = loose.filter(t => t.position || scenic[t.id]);
  for (const t of positioned) { const point=t.position ?? scenic[t.id]; points.set(t.id,point); floorOccupied.push(box(point,12,14,0,6)); }
  const bench = loose.filter(t => !t.position && !scenic[t.id] && hasWorkbench(world) && onWorkbench(t));
  bench.forEach((t, i) => {
    const x = [26, 60, 86][i];
    if (x !== undefined) points.set(t.id, { left: BENCH_POSITION.left - WORKBENCH_WIDTH / 20 + x / 100 * WORKBENCH_WIDTH / 10, top: BENCH_POSITION.top - WORKBENCH_WIDTH / WORKBENCH_ASPECT / 6.67 * (1 - (24 + i * 5) / 100) });
  });
  // Existing placements also validate saved walks. Keep them identical, then fill gaps with small materials.
  const legacyFloor = loose.filter(t => !t.position && !scenic[t.id] && (!hasWorkbench(world) || !onWorkbench(t)) && (hasPaintedProp(t) || t.id.startsWith("made-")));
  const floor = [...legacyFloor, ...loose.filter(t => !t.position && !scenic[t.id] && (!hasWorkbench(world) || !onWorkbench(t)) && !legacyFloor.includes(t))];
  const renderedFloor: Thing[] = [...positioned];
  for (const t of floor) {
    const columns = t.place === "entry" ? [8, 36, 24] : t.place === "gate" ? [90, 76, 65] : [38, 48, 60, 72];
    const rows = t.place === "entry" ? [80, 62] : t.place === "gate" ? [54, 68, 85] : [68, 34];
    // Keep each object in its real area; overflow stays inspectable in the list.
    const candidates = columns.flatMap(left => rows.map(top => ({ left, top })));
    const size = t.water !== undefined ? PROP_SCALE.jug : t.id === "bell" ? PROP_SCALE.bell : t.id.startsWith("made-") ? { height: 35, aspect: 1 } : loosePropSize(t);
    const bounds = (p: Point) => box(p, Math.max(t.id.startsWith("made-") ? 12 : 8, size.height * size.aspect / 10), t.id.startsWith("made-") ? 14 : size.height / 6.67, 0, 6);
    const point = candidates.find(p => inside(bounds(p)) && !floorOccupied.some(b => overlaps(bounds(p), b)));
    if (point) { points.set(t.id, point); floorOccupied.push(bounds(point)); renderedFloor.push(t); }
  }
  if (world.miloWaiting?.room === world.room) points.set("milo",world.miloWaiting.point);
  if (world.navigation) points.set("player", world.navigation.point);
  for (const person of people) if (world.actors?.[person.id]) points.set(person.id, world.actors[person.id]);
  const pointFor = (id: string, visited = new Set<string>()): Point => {
    const known = points.get(id); if (known) return known;
    if (visited.has(id)) return BENCH_POSITION;
    visited.add(id);
    const attachment = world.attachments.find(a => a.material === id);
    if (attachment) return pointFor(attachment.target, visited);
    const thing = things.find(t => t.id === id);
    if (thing && !zones.includes(thing.place)) return pointFor(thing.place, visited);
    return thing?.place === "entry" ? { left: 12, top: 78 } : thing?.place === "gate" ? EXIT_POSITION : BENCH_POSITION;
  };
  const placeFor = (id: string): string | undefined => {
    const thing = things.find(t => t.id === id);
    if (!thing) return undefined;
    return zones.includes(thing.place) ? thing.place : things.find(t => t.id === thing.place)?.place;
  };
  // A sound belongs to where it happened, even if the source was moved afterwards.
  const sound = world.lastSound;
  const soundPoint = sound?.point ?? (sound ? placeFor(sound.source) === sound.place ? pointFor(sound.source)
    : sound.place === "entry" ? { left: 10, top: 76 } : sound.place === "gate" ? EXIT_POSITION : BENCH_POSITION : null);
  return { navigationFloor: renderedFloor.filter(t => t.position || scenic[t.id] || legacyFloor.includes(t)), soundPoint, people, bench: bench.slice(0, 3), floor: renderedFloor, omitted: floor.length + positioned.length - renderedFloor.length + Math.max(0, bench.length - 3), points, pointFor };
}

export function sceneLocation(world: World, thing: Thing): string {
  const attached = world.attachments.find(a => a.material === thing.id);
  if (attached) return `Attached to ${world.things.find(t => t.id === attached.target)?.name ?? "an object"}`;
  if (thing.id === "supply-hatch") return "Left passage · to the supply alcove";
  if (thing.id === "alcove-return") return "Return passage · to Kevin’s stores";
  if (isMountedTorch(thing) || discoveryWallMount(world, thing.id)) return "Back wall";
  if (thing.position && zones.includes(thing.place)) { const p=thing.position; return `On the floor · ${p.top < 40 ? "back" : p.top > 72 ? "front" : "middle"} ${p.left < 33 ? "left" : p.left > 67 ? "right" : "centre"}`; }
  const actual = world.actors?.[thing.id] ?? (thing.id === "player" ? world.navigation?.point : undefined);
  if (thing.kind === "person" && actual) {
    const layout = roomLayout(world);
    const near = layout.people.filter(t => t.id !== thing.id).map(t => ({ person: t, gap: Math.hypot(actual.left-layout.pointFor(t.id).left,(actual.top-layout.pointFor(t.id).top)*.667) })).sort((a,b) => a.gap-b.gap)[0];
    if (near?.gap <= 24) return near.person.id === "player" ? "Near you" : `Near ${shortName(near.person)}`;
    return actual.top < 40 ? "Back of the room" : actual.top > 76 ? "Front of the room" : actual.left < 30 ? "Left side of the room" : actual.left > 70 ? "Right side of the room" : "Middle of the room";
  }
  const locations: Record<string, string> = { entry: "Entrance", table: "Workspace", gate: "Exit", player: "Your satchel" };
  return locations[thing.place] ?? `Carried by ${world.things.find(t => t.id === thing.place)?.name ?? thing.place}`;
}

/** Name labels have their own collision layout; saved feet never move to make
 * room for text. Coordinates use the painting, not each actor's small box. */
export function characterLabels(world: World, focus: string | null = null, visible?: Map<string, Point & { height: number }>, geometry?: {
  sizes: Map<string, {width:number; height:number}>; obstacles: Box[];
  objects?: Map<string, Point & {width:number; height:number}>;
}, layout = roomLayout(world)) {
  const occupied: Box[] = layout.floor.filter(t=>t.position).map(t=>{
    const size=loosePropSize(t);return box(t.position!,Math.max(10,size.height*size.aspect/10),size.height/6.67,0,4);
  }), labels = new Map<string, Point>();
  if (geometry) occupied.push(...geometry.obstacles);
  const captions = layout.people.map(person => {
    const feet=visible?.get(person.id)??layout.pointFor(person.id), height=visible?.get(person.id)?.height??CHARACTER_SCALE[person.id as SceneCharacter].height/6.67;
    const status=combatStatus(world,person.id), size=geometry?.sizes.get(person.id);
    const captionHeight=size?.height??(status||person.tags.includes("bound")?12:6);
    return {id:person.id,left:feet.left,top:Math.max(6,feet.top-height-(size?captionHeight/2+1.5:6)),
      width:size?.width??Math.min(34,Math.max(status?31:13,shortName(person).length*1.65+5)),height:captionHeight};
  });
  for(const [id,caption] of geometry?.objects ?? []) captions.push({id,...caption});
  captions.sort((a,b)=>Number(b.id===focus)-Number(a.id===focus));
  for (const caption of captions) {
    const {width,height}=caption, candidates:Point[]=[];
    // The mounted avatar and animal share a physical route. Keep the rider
    // caption above that rendered avatar; collision avoidance may stack it
    // vertically, but must not suggest a separate rider out over the river.
    const mountedRider = caption.id === "player" && world.room === 13 && !!world.discovery?.riding;
    for(const dy of [0,-7,7,-14,14,21,-21,28,-28]) for(const dx of mountedRider ? [0] : [0,-14,14,-25,25,-40,40]) {
      const point={left:Math.max(width/2+1,Math.min(99-width/2,caption.left+dx)),top:Math.max(height/2+1,Math.min(99-height/2,caption.top+dy))};
      if(!candidates.some(p=>p.left===point.left&&p.top===point.top))candidates.push(point);
    }
    candidates.sort((a,b)=>Math.abs(a.left-caption.left)+Math.abs(a.top-caption.top)*1.2-Math.abs(b.left-caption.left)-Math.abs(b.top-caption.top)*1.2);
    const bounds=(p:Point)=>({left:p.left-width/2,right:p.left+width/2,top:p.top-height/2,bottom:p.top+height/2});
    const blocked=(p:Point)=>occupied.reduce((sum,b)=>{
      const a=bounds(p);return sum+Math.max(0,Math.min(a.right,b.right+1)-Math.max(a.left,b.left-1))*Math.max(0,Math.min(a.bottom,b.bottom+1)-Math.max(a.top,b.top-1));
    },0);
    const position=candidates.find(p=>!occupied.some(b=>overlaps(bounds(p),b)))??[...candidates].sort((a,b)=>blocked(a)-blocked(b))[0];
    labels.set(caption.id,position);occupied.push(bounds(position));
  }
  return labels;
}
