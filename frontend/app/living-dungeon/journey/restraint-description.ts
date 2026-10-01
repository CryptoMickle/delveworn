import type { Thing, World } from "./engine";

/** Presentation only: keep the historical bound tag and saved world unchanged.
 * Player-added bindings have a real material link; Milo's original chain does not. */
export function hasLockedChain(world: Pick<World, "living">, thing: Thing): boolean {
  return thing.id === "milo" && thing.tags.includes("bound")
    && !world.living?.links.some(link => link.kind === "restraint" && link.target === thing.id);
}

export function restraintLabel(world: Pick<World, "living">, thing: Thing): string {
  if (!thing.tags.includes("bound")) return "";
  return hasLockedChain(world, thing) ? "Chained · locked" : "Bound";
}

export function restraintDescription(world: Pick<World, "living" | "things">, thing: Thing): string | null {
  if (thing.id === "key") return "The Iron key fits the lock on Milo’s iron chain. It is not a gate key and is not used up when you unlock his shackle.";
  if (thing.id !== "milo" || !thing.tags.includes("bound")) return null;
  if (hasLockedChain(world, thing)) return `${thing.description} An iron chain and a locked shackle keep him captive. The Iron key opens the lock; a suitable metal tool or lever can also force the chain in a bold attempt. There is no rope knot to untie.`;
  const link = world.living?.links.find(link => link.kind === "restraint" && link.target === thing.id);
  const material = world.things.find(item => item.id === link?.material);
  return `${thing.description} He is bound with ${material?.name ?? "the attached material"}. Untie and detach that material to free him and recover it. This binding does not need the Iron key.`;
}

export function releaseMiloIdea(world: Pick<World, "living">, thing: Thing): string {
  return hasLockedChain(world, thing)
    ? "Unlock Milo’s chain with the Iron key, or tell me which tool could force it."
    : "Untie the material restraining Milo and keep it.";
}
