import type { Proposal, World } from "./engine";
import { materialRules } from "./material-reach";

export const RELEASE_INSTRUCTIONS = `
Read the actual restraint before interpreting a release. Milo's original captivity is a locked iron chain: use his Iron key or a bold attempt with a suitable metal tool or lever. For this original chain, use unshackle target:milo with materials:[the exact chosen tool id], never generic tag(bound:false). Iron key opens it safely. A suitable metal tool or constructed lever requires bold risk even when a key is also in the satchel. Preserve the player's chosen method; do not replace it with a more convenient key or tool. Unsupported materials require a concrete explanation, not an unrelated successful release. Unshackle preserves the selected tool. A later world.livingRules.links entry with kind restraint names the actual material binding its target. To untie that binding, use detach with the MATERIAL id, not the person's id. The player approaches the captive, releases the binding and keeps that real material; no key is needed for a rope knot. Do not invent, consume or unlock a second chain. A request to cut or destroy a material is different from untying it; preserve the requested method and apply its real tool and damage requirements.
`;

/** These equipment references were never valid in older stored journeys. */
export const OPENING_RELEASE_INSTRUCTIONS = `
Opening v16 adds physical chain tools described in world.chainRelease. The equipped sword remains combat gear, but it CAN be used as a lever on Milo's original iron chain when equippedSword.available is true. A request to wedge/twist/pry with your sword is ready unshackle(target:milo,materials:[equipped-sword]), bold risk. Do not reject it merely because the sword is not a loose inventory tool. It stays equipped and is never moved, gathered, consumed or crafted. Do not invent a second sword, breakage or an injury; a failed attempt slips, leaves the chain locked and costs time and suspicion. Bound, defeated or disarmed players cannot use it.
The actual intact loose planks can also provide leverage on the chain in this opening: unshackle(target:milo,materials:[planks]), bold. No mandatory bell-and-plank recipe. These rough boards can splinter under the force: engine failure makes them broken and leaves the chain locked. This does not grant every wooden object leverage. Preserve the requested sword or boards even if a key is available. Approach to Milo and collection of actual loose boards are included; no extra pickup or movement effects. These exceptions apply ONLY to this opening's unshackle action, not other repairs, crafting, cutting or lock-picking. Use normal combat effects for an attack, not unshackle.
`;

/** Canonicalize only fresh interpretations, never stored actions. A release of
 * an existing rope binding uses the same physical action as detaching its rope.
 * Earlier edits to that binding need the interpreter's full sequence instead. */
export function groundedRelease(world: World, proposal: Proposal, request = ""): Proposal {
  if (!materialRules(world) || proposal.status !== "ready") return proposal;
  // A destructive method must go through its own material/tool validation.
  // Conservatively leave even negated mentions to the interpreter's repair.
  if (/\b(?:cut|slice|sever|burn|break|snap|saw|force|smash|melt|chop|tear|shatter)\b/i.test(
    [request, proposal.understanding, proposal.assumption, proposal.reason].join(" "))) return proposal;
  const touched = new Set<string>();
  let changed = false, travelled = false;
  const effects = proposal.effects.map(effect => {
    let next = effect;
    const release = effect.kind === "tag" && effect.tag === "bound" && !effect.enabled
      || effect.kind === "detach";
    if (!travelled && release) {
      const person = world.things.find(t => t.id === effect.target && t.kind === "person" && t.tags.includes("bound")
        && (t.room === world.room || t.room === "party"));
      const links = world.living?.links.filter(link => link.kind === "restraint" && link.target === person?.id) ?? [];
      const link = links.length === 1 ? links[0] : undefined;
      const material = world.things.find(t => t.id === link?.material && t.kind === "object" && t.tags.includes("flexible")
        && !t.tags.some(tag => tag === "broken" || tag === "burning"));
      if (person && link && material && !touched.has(person.id) && !touched.has(material.id)
        && effect.materials.every(id => id === material.id)) {
        next = { ...effect, kind: "detach", target: material.id, materials: [] };
        changed = true;
      }
    }
    if (!["say", "reflect", "remember", "forget"].includes(effect.kind)) {
      touched.add(effect.target);
      for (const id of effect.materials) touched.add(id);
      touched.add(next.target);
    }
    if (effect.kind === "travel") travelled = true;
    return next;
  });
  return changed ? { ...proposal, effects } : proposal;
}
