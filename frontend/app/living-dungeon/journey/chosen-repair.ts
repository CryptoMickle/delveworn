import type { Effect, Proposal, Thing, World } from "./engine";
import { looseMaterial } from "./world-rules";
import { applyLivingEffect } from "./living-world";
import { applyDeepEffect, validateDeepEffect } from "./deep-rules";
import { applyHeartEffect } from "./heart-rules";
import { deeperJourney } from "./side-trip";
import { heartJourney } from "./heart-rooms";

export const REPAIR_TARGETS = ["stores-door", "works-pump", "lift-winch", "foundry-forge"] as const;
export const repairName = (w: World, id: string) => ({"stores-door":"the loading ramp","works-pump":"the water pump","lift-winch":"the lift winch","foundry-forge":"the forge"}[id] ?? w.things.find(t=>t.id===id)?.name ?? id);

/** Explicit part/tool roles belong to a new action. Stored repair actions keep
 * their original implicit selection and exact historical world results. */
export function chosenRepairInputs(w: World, e: Effect): { part: Thing; tool?: Thing } {
  if ((w.living?.rules ?? 0) < 7) throw new Error("Choosing a repair tool needs a current expedition.");
  const local = (id: string) => w.things.find(t => t.id === id && (t.room === w.room || t.room === "party"));
  const target = local(e.target);
  if (!REPAIR_TARGETS.some(id=>id===e.target) || !target?.tags.includes("broken")
    || ["works-pump","lift-winch"].includes(e.target) && !deeperJourney(w)
    || e.target === "foundry-forge" && !heartJourney(w)) throw new Error("Choose a damaged ramp or machine in this room that can actually be repaired.");
  if (e.materials.length < 1 || e.materials.length > 2 || new Set(e.materials).size !== e.materials.length) throw new Error("Choose one repair part and a separate tool. The same item cannot be both.");
  const part = local(e.materials[0]);
  if (!part || !looseMaterial(w,part) || !part.tags.includes("portable")) throw new Error("The chosen repair part must be intact, loose and available here. Obtain or detach it first.");
  const handFit = e.target === "lift-winch" && part.tags.includes("flexible");
  const tool = e.materials[1] ? local(e.materials[1]) : undefined;
  if (!handFit || e.materials.length === 2) {
    if (!tool || !looseMaterial(w,tool) || !tool.tags.includes("portable")) throw new Error("Choose the actual intact, loose tool for this repair. Another tool in your satchel cannot replace it.");
    if (!(tool.tags.includes("metal") && tool.tags.includes("tool")) && !(e.target !== "stores-door" && w.living?.functions[tool.id]?.includes("lever"))) throw new Error(`${tool.name} cannot fit this repair. Use a suitable metal tool${e.target === "stores-door" ? "" : " or working lever"}.`);
  }
  return {part,tool};
}

export function applyChosenRepair(w: World, e: Effect, p: Proposal, changes: string[]): boolean {
  if (e.kind !== "fit-repair") return false;
  const {part,tool} = chosenRepairInputs(w,e);
  const repair: Effect = {...e,kind:"repair",materials:[part.id]};
  // Reuse the existing target-specific part, cooling and risk rules. The
  // chosen tool has already been checked and physically gathered, so these
  // legacy checks cannot substitute an unsuitable selected tool.
  validateDeepEffect(w,repair,p);
  if (!(applyDeepEffect(w,repair,p,changes) || applyHeartEffect(w,repair,p,changes) || applyLivingEffect(w,repair,p,changes))) throw new Error("That repair is not available here.");
  changes.push(`You fit ${part.name} to ${repairName(w,e.target)}${tool ? ` using ${tool.name}. You keep the tool in your satchel` : " by hand"}. The part stays fitted here.`);
  return true;
}

/** Normalize only explicit fresh choices; never guess a tool from inventory. */
export function chosenRepair(w: World, p: Proposal): Proposal {
  if ((w.living?.rules ?? 0) < 7 || p.status !== "ready") return p;
  let changed = false;
  const effects = p.effects.map(e => {
    if (e.kind !== "repair" || !REPAIR_TARGETS.some(id=>id===e.target) || e.materials.length < 2) return e;
    changed = true; return {...e,kind:"fit-repair" as const};
  });
  return changed ? {...p,effects} : p;
}

export const REPAIR_INSTRUCTIONS = `
Explicit repair choices replace the earlier repair syntax for NEW attempts in this journey. Use fit-repair with materials:[part id,tool id], in that order, for stores-door, works-pump, lift-winch and foundry-forge. The first item is fitted and stays occupied at the machine; the second is the actual tool used, gathered and kept in your satchel. Preserve the player's chosen tool even when a different one is available. Never substitute, consume or fit the working tool as though it were the repair part. The two items must be distinct, real, loose, intact and reachable. No redundant pickup step is needed for accessible materials; an NPC-owned item needs a permitted handover first. A tool's name alone grants no ability.
Ramp: one wooden part plus a metal tool. Pump: one wooden part plus a metal tool or working lever. Winch: a flexible harness can be fitted by hand using materials:[harness id]; metal salvage needs a separate metal tool or lever. Forge: cool it first, then use one metal patch and a separate metal tool or lever. Keep the existing safe/uncertain controlled repair rules for machines; bold does not replace missing parts or cooling. This does not add repair abilities to other objects. A fitted part can later be detached and reused; the machine may stop working when its part is removed. Do not claim a pump, winch or forge repair was a loading-ramp repair.
`;
