import type { World } from "./engine";
import { roomDefinition } from "./rooms";
import { sideTrip } from "./side-trip";

/** Present state only: a missing input was used, not secretly respawned. */
export function alcoveSupplies(w: World) {
  if(!sideTrip(w)||!w.visited.includes(5))return [];
  return [["spare-cord","Spare cord"],["spare-fabric","Spare fabric"],["spare-slats","Spare slats"]].map(([id,name])=>{
    const item=w.things.find(t=>t.id===id);
    if(!item)return {id,name,status:"Used or transformed"};
    const attachment=[...w.attachments,...(w.living?.links??[])].find(a=>a.material===id);
    const use=attachment && w.things.find(t=>t.id===attachment.target);
    const location=item.place==="player" ? "In your satchel" : item.place==="milo" ? "Milo carries it" : typeof item.room==="number" ? `In ${roomDefinition(item.room).name}` : "With the party";
    const status=use ? `Attached to ${use.name}` : item.tags.includes("broken") ? `Damaged · ${location}` : item.tags.includes("burning") ? `Burning · ${location}` : location;
    return {id,name,status};
  });
}
