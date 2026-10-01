import type { Effect, Proposal, Thing, World } from "./engine";
import { looseMaterial } from "./world-rules";
import { hasLockedChain } from "./restraint-description";

/** A new action records the chosen method. Historical tag releases keep their
 * original replay semantics; they must not start selecting different tools. */
export function unshackleTool(w: World, e: Effect): Thing {
  if ((w.living?.rules ?? 0) < 7) throw new Error("Choose a current expedition to use a specific tool on the chain.");
  const local = w.things.filter(t => t.room === w.room || t.room === "party");
  const captive = local.find(t => t.id === e.target);
  if (!captive || !hasLockedChain(w, captive)) throw new Error("This action opens Milo's locked chain. Untie an actual rope binding by detaching its material instead.");
  if (e.materials.length !== 1) throw new Error("Choose the exact key or tool to use on Milo's chain.");
  const tool = local.find(t => t.id === e.materials[0]);
  if (!tool || !looseMaterial(w, tool) || !tool.tags.includes("portable")) throw new Error("The chosen key or tool must be intact, loose and available here. Obtain or detach it first.");
  if (tool.id !== "key" && !(tool.tags.includes("metal") && tool.tags.includes("tool")) && !w.living?.functions[tool.id]?.includes("lever")) throw new Error(`${tool.name} cannot open the iron chain as it is. Use the Iron key or a suitable metal tool or constructed lever.`);
  return tool;
}

export function applyUnshackle(w: World, e: Effect, changes: string[]): boolean {
  if (e.kind !== "unshackle") return false;
  const tool = unshackleTool(w, e);
  const captive = w.things.find(t => t.id === e.target)!;
  captive.tags = captive.tags.filter(tag => tag !== "bound");
  changes.push(tool.id === "key"
    ? `You unlock Milo's shackle with ${tool.name}. Milo is free; you keep the key.`
    : `You force Milo's iron chain open with ${tool.name}. Milo is free; you keep the tool.`);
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
