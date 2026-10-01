import { isConstruction } from "./construction";
/** Request-local bindings only. Saved proposals replay these references against
 * actual successful crafts; they never confer ownership or bypass physics. */
import type { Effect, Proposal, World } from "./engine";
export const craftResultRules = (w: World) => (w.living?.rules ?? 0) >= 9;
const reference = (id: string) => id.startsWith("$");
export const hasCraftReferences = (p: Proposal) => p.effects.some(e => [e.target, ...e.materials].some(reference));

export function validateCraftReferences(w: World, p: Proposal) {
  if (!craftResultRules(w)) throw new Error("Build the item first, then ask to use it.");
  if (p.effects.some(e => ["travel", "remember", "forget", "reflect"].includes(e.kind)))
    throw new Error("Keep travel or a memory update separate from building and using things.");
  let completed = 0;
  for (const effect of p.effects) {
    for (const id of [effect.target, ...effect.materials].filter(reference)) {
      const match = /^\$craft:([1-6])$/.exec(id);
      if (!match || Number(match[1]) > completed || isConstruction(effect) && id === effect.target)
        throw new Error("A later step can use only a construction built earlier in this same attempt.");
    }
    if (isConstruction(effect)) completed++;
  }
}

export function bindCraftEffect(w: World, effect: Effect, results: string[]): Effect {
  const bind = (id: string) => {
    if (!reference(id)) return id;
    const actual = results[Number(id.slice(7)) - 1];
    if (!actual || !w.things.some(t => t.id === actual && (t.room === w.room || t.room === "party")))
      throw new Error("The construction needed for this step is no longer available.");
    return actual;
  };
  return { ...effect, target: bind(effect.target), materials: effect.materials.map(bind) };
}

export const CRAFT_RESULT_INSTRUCTIONS = `
Build and use in one attempt: $craft:1 is the actual result of the FIRST craft effect in this request, $craft:2 the second, etc. This counts craft effects, not all steps. In later effect.target or effect.materials ONLY, use these exact references to use a newly built item. They override the earlier restriction on future creations for these explicitly ordered crafts. Never guess made-* ids, refer forward, use a consumed construction again, or carry a $craft reference into the next request. Use names, never reference tokens, in dialogue or explanations. Existing things still use their actual ids. Craft target is empty. Materials, shape, function and ownership must satisfy the normal rules. A construction does not perform its purpose just by being named or described. Each real step costs time; failure stops the remaining sequence and preserves completed work. Never promise guaranteed success or undo earlier steps in dialogue. Maximum six effects per request.
Example: build a screen from planks and cloth, then put it between me and Gary: craft(materials:[planks,cloth],name:Cloth screen,traits:[wooden,cloth,portable,barrier],place:player,text:A wooden screen covered with cloth.), then place(target:$craft:1,name:between,materials:[player,gary]). No redundant pickup: the engine gathers and carries materials. The reference changes no recipe, risk or placement rule. For "me/here", placement retains the player position when asked so gathering/building does not move the intended spot. An explicit move(player) establishes a new anchor. Other anchors use actual positions at placement time.
Example: make a noise lure from an available metal bell and flexible rope, put it beside the door and trigger it: craft(materials:[bell,rope],name:Bell lure,traits:[metal,flexible,portable],place:player,text:A bell with a pull cord.), place(target:$craft:1,name:near,materials:[actual current door id]), trigger(target:$craft:1). The uncertain/bold risk required for a sound near a watcher still applies. Only real material-derived lure/tether functions allow remote triggering; names alone do not.
`;
