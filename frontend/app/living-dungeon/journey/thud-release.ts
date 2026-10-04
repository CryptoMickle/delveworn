import type { Proposal, World } from "./engine";
import { hasIronClasp } from "./restraint-description";
import { materialRules } from "./material-reach";
import { looseMaterial } from "./world-rules";

export const THUD_RELEASE_INSTRUCTIONS = `
Thud's original restraint is an iron clasp, distinct from Milo's keyed shackle. Use unshackle(target:thud,materials:[the exact chosen real metal tool or working lever id]), bold risk. The loose iron pry bar pens-bar is suitable if it still exists here and is intact and available. Gathering that chosen loose tool and approaching Thud are included. Preserve the requested method, and never invent or substitute a tool. Milo's Iron key does not fit Thud's clasp. The equipped-sword and raw-plank exceptions apply only to Milo's opening chain. Success frees Thud and keeps the actual tool; failure leaves the clasp shut and spends time. Neither result automatically grants friendship, harness ownership, following or a journey home. A later player-added rope restraint has a real restraint link: detach its material instead of opening the former clasp. Current restraint and available tool candidates are in world.thudRelease when his original clasp is still present.
`;

export function thudReleaseContext(world: World) {
  const captive = world.things.find(t => t.id === "thud" && (t.room === world.room || t.room === "party"));
  if (!materialRules(world) || !captive || !hasIronClasp(world, captive)) return undefined;
  return {
    target: "thud", restraint: "iron clasp", action: "unshackle", risk: "bold", keyFits: false,
    tools: world.things.filter(t => (t.room === world.room || t.room === "party") && t.tags.includes("portable") && looseMaterial(world, t)
      && (t.tags.includes("metal") && t.tags.includes("tool") || world.living?.functions[t.id]?.includes("lever")))
      .map(t => ({ id: t.id, name: t.name, place: t.place })),
    method: "Choose one actual tool in materials. Gathering and approach are included and checked. The tool is retained. Release grants no ownership or further movement."
  };
}

/** Fresh model output only. Historical generic releases retain their exact
 * original tool-selection, risk and replay behavior. Never guess a method. */
export function chosenThudRelease(world: World, proposal: Proposal): Proposal {
  if (!materialRules(world) || proposal.status !== "ready" || !thudReleaseContext(world)) return proposal;
  let changed = false, bindingChanged = false;
  const effects = proposal.effects.map(effect => {
    const release = !bindingChanged && effect.kind === "tag" && effect.target === "thud" && effect.tag === "bound" && !effect.enabled;
    if (effect.kind === "travel" || effect.target === "thud" && (effect.kind === "unshackle" || effect.kind === "tag" && effect.tag === "bound")) bindingChanged = true;
    if (!release || !effect.materials.length) return effect;
    changed = true;
    return { ...effect, kind: "unshackle" as const };
  });
  return changed ? { ...proposal, effects } : proposal;
}

export function unspecifiedThudRelease(world: World, proposal: Proposal): boolean {
  return materialRules(world) && proposal.effects.some(effect => effect.kind === "tag" && effect.target === "thud" && effect.tag === "bound" && !effect.enabled);
}
