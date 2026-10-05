import { DISCOVERY_ROOMS } from './discovery-rooms';
import { INITIAL } from "../freeplay/v3/engine";
import type { Thing } from "./engine";
import { HEART_ROOMS } from './heart-rooms';
export const ROOMS = [
  { name: "The Watch Room", art: "/living-dungeon/milo-room-v1.webp", watcher: "gary", door: "door", torch: "torch", goal: "Free Milo and find a way past Gary.", story: "Milo insists his map is right. Gary insists nobody leaves. Tilly wants to hear your idea.", example: "Ask Gary what he wants in exchange for freeing Milo." },
  { name: "Kevin’s Stores", art: "/living-dungeon/kevin-room-v1.webp", watcher: null, door: "stores-door", torch: "stores-torch", goal: "Prepare for the archive, or keep moving.", story: "Quartermaster Kevin has supplies and opinions. Bring what you made, ask for help, and choose what to carry.", example: "Tell Kevin how we got Milo out, and ask what might help us deal with a witness." },
  { name: "The Listening Archive", art: "/living-dungeon/archive-room-v1.webp", watcher: "witness", door: "archive-door", torch: "archive-torch", goal: "Find a way through. Decide what Echo gets to learn.", story: "The witness records visible tricks. Reports take two further turns to reach Echo through the conduit. A closed or broken conduit stops undelivered reports.", example: "Ask the witness why they send reports, and what would persuade them to let us pass." },
  { name: "Echo’s Threshold", art: "/living-dungeon/echo-room-v1.webp", watcher: "echo", door: "echo-door", torch: "echo-torch", goal: "Get yourself and Milo through the final gate.", story: "Echo prepares for the tricks that were actually reported. Talk, bluff, build, distract or change your approach. Tilly remembers how you got here.", example: "Look at what Echo learned about us. Help me use a different approach to get Milo and me out." },
] as const;
/** New rooms have stable IDs after the legacy surface destination (4) and alcove (5). */
export const WORKS_ROOM = 6;
export const PENS_ROOM = 7;
export const LIFT_ROOM = 8;
export const DEEPER_ROOMS = {
  [WORKS_ROOM]: {name:"The Flooded Works",art:"/living-dungeon/flooded-works-v1.webp",watcher:null,door:"works-exit",torch:"works-torch",goal:"Make a way to the old lift while the water is rising.",story:"A broken waterworks and a sluice stand between you and the old lift. Pump, redirect or work around the water; what you change here reaches the lift.",example:"Look at the pump and sluice. What can Milo and I actually do with the tools we carry?"},
  [PENS_ROOM]: {name:"The Beast Pens",art:"/living-dungeon/beast-pens-v1.webp",watcher:"thud",door:"pens-exit",torch:"pens-torch",goal:"Find another way to the old lift.",story:"The dungeon calls this a beast pen. Thud, the captive orc, objects. His hauling harness could work the lift, but it is his to give or defend.",example:"Ask Thud why he is held here, and what he would accept for the harness."},
  [LIFT_ROOM]: {name:"The Old Lift",art:"/living-dungeon/old-lift-v1.webp",watcher:null,door:"lift-exit",torch:"lift-torch",goal:"Get yourself and Milo safely back to the surface.",story:"The lift can be powered or worked by hand. What you brought and changed below determines your choices.",example:"Inspect the lift and tell me which way we could raise it with what we actually have."},
} as const;
export const ALCOVE_ROOM = 5;
export const ALCOVE = {name:"The Supply Alcove",art:"/living-dungeon/overgrown-room-v1.webp",watcher:null,door:"alcove-return",torch:"alcove-torch",goal:"Choose what to take, then return to Kevin’s stores.",story:"A forgotten supply nook. Cord, fabric and slats wait on the floor. Take what helps your idea, ask Milo to carry something, or leave it for later. The hatch leads back to Kevin.",example:"Ask Milo to bring me the spare cord, then return together to Kevin’s stores."};
export function roomDefinition(index: number) {
  const room = index === ALCOVE_ROOM ? ALCOVE : DISCOVERY_ROOMS[index as keyof typeof DISCOVERY_ROOMS] ?? HEART_ROOMS[index as keyof typeof HEART_ROOMS] ?? DEEPER_ROOMS[index as keyof typeof DEEPER_ROOMS] ?? ROOMS[index];
  if (!room) throw new Error("That room is not connected to this journey.");
  return room;
}
/** Current guidance is separate from the exact wording retained in historical travel memories. */
export function roomDisplayDefinition(index: number) {
  const room = roomDefinition(index);
  return index === WORKS_ROOM ? { ...room, goal: "Make a way past the floodwater to the old lift." } : room;
}
export const isMountedTorch = (t: Thing) => isWallTorch(t.id) && !t.tags.includes("portable");
export const isWallTorch = (id: string) => ROOMS.some(r=>r.torch===id) || id===ALCOVE.torch || [...Object.values(DEEPER_ROOMS),...Object.values(HEART_ROOMS),...Object.values(DISCOVERY_ROOMS)].some(r=>r.torch===id);
export function startingThings(): Thing[] {
  const first: Thing[] = INITIAL.map(t => ({ ...t, tags: [...t.tags], room: t.id === "player" || t.id === "milo" || t.place === "player" ? "party" : 0 }));
  first.find(t => t.id === "door")!.description = "The gate leads to Kevin’s stores. Open it and free Milo before travelling together. You can return for belongings you leave here.";
  const later: Thing[] = [];
  for (let room = 1; room < ROOMS.length; room++) {
    later.push({ id: ROOMS[room].door, name: room === 3 ? "Final gate" : "Onward door", kind: "object", place: "gate", room, tags: room === 1 ? ["wooden", "open"] : ["wooden"], description: "An unlocked passage. A watcher can oppose opening it. A real brace can keep it open." });
    later.push({ id: ROOMS[room].torch, name: "Wall torch", kind: "object", place: "table", room, tags: ["wooden", "burning"], description: "A steady flame. Extinguishing it darkens this room." });
  }
  later.push(
    { id: "kevin", name: "Quartermaster Kevin", kind: "person", place: "table", room: 1, tags: ["friendly"], description: "A practical quartermaster with an alarming stocktaking system. He will offer his spare supplies to help Milo, but cannot create replacements." },
    { id: "hammer", name: "Kevin’s spare hammer", kind: "object", place: "kevin", room: 1, tags: ["metal", "tool", "portable"], description: "A sturdy spare hammer. Kevin is willing to give it to you. Useful for leverage, striking and construction." },
    { id: "canvas", name: "Spare canvas", kind: "object", place: "kevin", room: 1, tags: ["cloth", "flexible", "portable"], description: "One piece of durable canvas, available from Kevin. It can cover, muffle or become part of a construction." },
    { id: "stores-water", name: "Kevin’s water jug", kind: "object", place: "kevin", room: 1, tags: ["metal", "portable"], water: 2, description: "Kevin's one spare jug. Two measures; no refill." },
    { id: "witness", name: "The Witness", kind: "person", place: "gate", room: 2, tags: [], description: "A meticulous scribe who reports visible fire, construction, restraint and theft to Echo. Can be distracted, persuaded or restrained. Friendly witnesses stop reporting; delivered reports cannot be recalled." },
    { id: "conduit", name: "Report conduit", kind: "object", place: "table", room: 2, tags: ["metal", "open"], description: "Visible reports are queued for two further turns. Close its shutter or break it with a suitable tool to stop pending and future reports. This cannot erase reports Echo already received." },
    { id: "archive-boards", name: "Archive shelving boards", kind: "object", place: "table", room: 2, tags: ["wooden", "portable"], description: "Loose wooden boards. Useful building material, and flammable." },
    { id: "echo", name: "Echo", kind: "person", place: "gate", room: 3, tags: [], description: "The dungeon’s final guardian. Echo adapts only to reports actually delivered. Can be engaged in dialogue, deceived, distracted or overcome by a plausible risky attempt. Never an automatic victory from a wish." },
  );
  return [...first, ...later];
}
