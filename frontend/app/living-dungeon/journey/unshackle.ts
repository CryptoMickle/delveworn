import type { Effect, Proposal, Thing, World } from "./engine";
import { looseMaterial } from "./world-rules";
import { swordHeldByPlayer } from "./sword-custody";
import { hasIronClasp, hasLockedChain } from "./restraint-description";

/** A new action records the chosen method. Historical tag releases keep their
 * original replay semantics; they must not start selecting different tools. */
export const EQUIPPED_SWORD = "equipped-sword";
const SWORD_NAME = "your equipped sword";

/** An equipment reference is not an inventory object or a crafting component. */
export function equippedSwordAvailable(w: World): boolean {
  const player = w.things.find(t => t.id === "player" && (t.room === w.room || t.room === "party"));
  return (!!w.opening || !!w.swordCustody) && !!player && swordHeldByPlayer(w) && !player.tags.includes("bound")
    && (w.combat?.health.player ?? 24) > 0 && !w.combat?.disarmed.includes("player");
}
export function chainToolName(w: World, id: string): string | undefined {
  return w.opening && id === EQUIPPED_SWORD ? SWORD_NAME : w.things.find(t => t.id === id)?.name;
}
const openingPlankLever = (w: World, tool: Thing) => !!w.opening && tool.id === "planks" && tool.tags.includes("wooden");

export function openingChainContext(w: World) {
  if (!w.opening) return undefined;
  const planks = w.things.find(t => t.id === "planks" && (t.room === w.room || t.room === "party"));
  return {
    action: "unshackle", target: "milo", risk: "bold",
    equippedSword: { id: EQUIPPED_SWORD, name: SWORD_NAME, available: equippedSwordAvailable(w), inventoryObject: false },
    loosePlanks: { id: "planks", available: !!planks && openingPlankLever(w, planks) && looseMaterial(w, planks) && planks.tags.includes("portable"), failure: "The boards splinter and become broken; the chain stays locked." },
    method: "Use exactly the chosen reference in materials. Approach to Milo is included. The sword stays equipped; never collect, consume, craft or duplicate it. Force can fail, spending a turn and raising suspicion. Never substitute the key."
  };
}

function woodenCampaignLever(w: World, e: Effect): Thing | undefined {
  if (w.campaign?.version !== 1 || e.kind !== "unshackle" || e.target !== "milo") return;
  return w.things.find(t => t.id === e.materials[0] && t.tags.includes("wooden") && !t.tags.includes("metal") && w.living?.functions[t.id]?.includes("lever"));
}
export function openingUnshackleFailureText(w: World, e: Effect): string | undefined {
  if (e.kind === "unshackle" && e.target === "thud") return "The tool slips against the iron. Thud’s clasp stays shut; you keep the tool.";
  if (!w.opening || e.kind !== "unshackle") return undefined;
  if (e.materials[0] === EQUIPPED_SWORD) return "Your equipped sword slips against the iron. Milo’s chain stays locked; you keep the sword equipped.";
  if (e.materials[0] === "planks") return "Loose planks splinter under the strain and become broken. Milo’s chain stays locked.";
  const wooden = woodenCampaignLever(w, e);
  if (wooden) return `${wooden.name} splinters under the strain and becomes broken. Milo’s chain stays locked.`;
}
export function afterUnshackleFailure(w: World, e: Effect, changes: string[]) {
  const text = openingUnshackleFailureText(w, e);
  if (!text) return;
  const fragile = e.target === "milo" && e.materials[0] === "planks" ? w.things.find(t => t.id === "planks") : woodenCampaignLever(w, e);
  if (fragile && !fragile.tags.includes("broken")) fragile.tags.push("broken");
  changes.push(text);
}

export function unshackleTool(w: World, e: Effect): Pick<Thing, "id" | "name"> {
  if ((w.living?.rules ?? 0) < 7) throw new Error("Choose a current expedition to use a specific tool on the chain.");
  const local = w.things.filter(t => t.room === w.room || t.room === "party");
  const captive = local.find(t => t.id === e.target);
  const clasp = !!captive && hasIronClasp(w, captive);
  if (!captive || !hasLockedChain(w, captive) && !clasp) throw new Error("This action opens Milo's locked chain or Thud's iron clasp. Untie an actual rope binding by detaching its material instead.");
  if (e.materials.length !== 1) throw new Error(clasp ? "Choose the exact metal tool or working lever to use on Thud’s clasp." : "Choose the exact key or tool to use on Milo's chain.");
  if (clasp && e.materials[0] === "key") throw new Error("The Iron key fits Milo’s chain, not Thud’s clasp. Use a suitable metal tool or working lever.");
  if (!clasp && w.opening && e.materials[0] === EQUIPPED_SWORD) {
    if (!equippedSwordAvailable(w)) throw new Error("Your equipped sword is unavailable while you are disarmed, bound or defeated.");
    return { id: EQUIPPED_SWORD, name: SWORD_NAME };
  }
  const tool = local.find(t => t.id === e.materials[0]);
  if (!tool || !looseMaterial(w, tool) || !tool.tags.includes("portable")) throw new Error("The chosen key or tool must be intact, loose and available here. Obtain or detach it first.");
  if (tool.id !== "key" && !(tool.tags.includes("metal") && tool.tags.includes("tool")) && !w.living?.functions[tool.id]?.includes("lever") && !(!clasp && openingPlankLever(w, tool))) throw new Error(clasp ? `${tool.name} cannot open Thud’s iron clasp as it is. Use a suitable metal tool or working lever.` : `${tool.name} cannot open the iron chain as it is. Use the Iron key or a suitable metal tool or constructed lever.`);
  return tool;
}

export function applyUnshackle(w: World, e: Effect, changes: string[]): boolean {
  if (e.kind !== "unshackle") return false;
  const tool = unshackleTool(w, e);
  const captive = w.things.find(t => t.id === e.target)!;
  captive.tags = captive.tags.filter(tag => tag !== "bound");
  if (captive.id === "thud") {
    changes.push(`You force Thud’s iron clasp open with ${tool.name}. Thud is free; you keep the tool.`);
    return true;
  }
  changes.push(tool.id === "key"
    ? `You unlock Milo's shackle with ${tool.name}. Milo is free; you keep the key.`
    : `You force Milo's iron chain open with ${tool.name}. Milo is free; ${tool.id === EQUIPPED_SWORD ? "the sword stays equipped" : "you keep the tool"}.`);
  return true;
}

/** Fresh legacy-shaped model output can name a tool explicitly. Preserve it,
 * including an invalid choice, so validation never falls back to a spare key. */
export function chosenChainRelease(w: World, p: Proposal): Proposal {
  if ((w.living?.rules ?? 0) < 7 || p.status !== "ready") return p;
  const captive = w.things.find(t => t.id === "milo" && (t.room === w.room || t.room === "party"));
  if (!captive || !hasLockedChain(w, captive)) return p;
  let changed = false, bindingChanged = false;
  const effects = p.effects.map(e => {
    const release = !bindingChanged && e.kind === "tag" && e.target === "milo" && e.tag === "bound" && !e.enabled;
    if (e.kind === "travel" || e.target === "milo" && (e.kind === "unshackle" || e.kind === "tag" && e.tag === "bound")) bindingChanged = true;
    if (!release || !e.materials.length) return e;
    changed = true;
    return { ...e, kind: "unshackle" as const };
  });
  return changed ? { ...p, effects } : p;
}

export function unspecifiedChainRelease(w: World, p: Proposal): boolean {
  // Fresh rope releases have already been grounded to detach. No remaining
  // generic release may sneak back into the historical tool-selection path,
  // including after an earlier effect in this same proposal.
  return (w.living?.rules ?? 0) >= 7 && p.effects.some(e => e.kind === "tag" && e.target === "milo" && e.tag === "bound" && !e.enabled);
}
