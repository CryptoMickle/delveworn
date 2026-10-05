import type { Effect, Proposal, World } from "./engine";
import { materialRules } from "./material-reach";
import { characterCapabilities } from "./world-rules";
import { hasLockedChain } from "./restraint-description";
import { approachForEffect, type ContactMotion } from "./physical-contact";

/** Previously invalid operation shape: valid historical gate operations and
 * player unshackle entries keep their exact original execution paths. */
export const isNpcUnshackle = (e: Effect) => e.kind === "operate" && e.target === "milo" && e.tag === "bound" && !e.enabled;
const local = (w: World, id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
export function garyReleaseAvailable(w: World) {
  const actor = local(w, "gary"), captive = local(w, "milo"), key = local(w, "key");
  return materialRules(w) && w.room === 0 && !!actor && actor.kind === "person" && characterCapabilities(w, "gary").canMove
    && !!captive && captive.kind === "person" && characterCapabilities(w, "milo").canSpeak && hasLockedChain(w, captive)
    && !!key && key.kind === "object" && key.place === "gary" && key.tags.includes("portable")
    && !key.tags.some(t => t === "broken" || t === "burning")
    && !w.attachments.some(a => a.material === key.id || a.target === key.id)
    && !w.living?.links.some(a => a.material === key.id || a.target === key.id)
    && !(w.helper?.item === key.id && ["working", "blocked"].includes(w.helper.status));
}
export function validateNpcUnshackle(w: World, e: Effect, p: Proposal) {
  if (!isNpcUnshackle(e) || e.name !== "gary" || e.materials.length !== 1 || e.materials[0] !== "key" || e.traits.length)
    throw new Error("Ask Gary to unlock Milo's chain with the Iron key he holds.");
  if (!garyReleaseAvailable(w)) throw new Error("Gary needs his intact Iron key, free hands and Milo here in his original locked chain. He cannot unlock it remotely or substitute a missing key.");
  if (p.effects.filter(x => x.kind === "operate").length !== 1 || p.effects.some(x => !["operate", "say"].includes(x.kind)) || p.agreements.length || p.garyDecision !== "none")
    throw new Error("Ask Gary for one release, optionally with dialogue. Keep any other preparation or agreement as its own step.");
  if (!w.garyPermission && p.risk === "safe") throw new Error("Gary has not agreed to release Milo. Ask with uncertain or bold risk; he can refuse.");
  return { actor: local(w, "gary")!, gate: local(w, "milo")! };
}
export function applyNpcUnshackle(w: World, e: Effect, p: Proposal, changes: string[], motions: ContactMotion[]) {
  const { actor, gate: captive } = validateNpcUnshackle(w, e, p);
  approachForEffect(w, actor.id, captive.id, "contact", motions);
  captive.tags = captive.tags.filter(tag => tag !== "bound");
  changes.push("Gary unlocks Milo's chain with his Iron key. Milo is free; Gary keeps the key.");
}
export const GARY_RELEASE_REFUSAL = "Gary keeps his key. He is not convinced to release Milo; the chain stays locked.";
