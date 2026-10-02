import { here, type Thing, type World } from "./engine";
import { roomLayout } from "./scene-layout";
import { roomDefinition, isMountedTorch } from "./rooms";
import { activeHold } from "./milo-help";

/** Display only. Do not change the layout used to replay old walks. */
export function roomMaterials(world: World, layout = roomLayout(world)) {
  const fixed = [...world.things.filter(isMountedTorch).map(t=>t.id), roomDefinition(world.room).door, "conduit", "supply-hatch"] as string[];
  const attached = new Set([...world.attachments, ...(world.living?.links ?? [])].map(a => a.material));
  const bench = layout.bench.filter(t => !attached.has(t.id));
  const floor = layout.floor.filter(t => !attached.has(t.id));
  const painted = new Set([...bench, ...floor].map(t => t.id));
  const overflow = here(world).filter(t => t.kind === "object" && ["entry", "table", "gate"].includes(t.place)
    && !fixed.includes(t.id) && !attached.has(t.id) && !painted.has(t.id));
  return { bench, floor, overflow };
}

/** Let players inspect either end without pretending an occupied material is loose. */
export function connectedThings(world: World, id: string): Thing[] {
  const ids = new Set([...world.attachments, ...(world.living?.links ?? [])]
    .flatMap(a => a.target === id ? [a.material] : a.material === id ? [a.target] : []));
  if(activeHold(world) && ["milo",world.helper!.item,world.helper!.target].includes(id)) for(const target of ["milo",world.helper!.item,world.helper!.target!]) if(target !== id) ids.add(target);
  return here(world).filter(t => ids.has(t.id));
}
