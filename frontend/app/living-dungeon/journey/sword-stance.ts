import { isSwordCustodyEffect } from "./sword-custody";
/** Voluntary stance is a new action. Absent state retains the original drawn sword. */
import type { Effect, Proposal, World } from "./engine";
import { EQUIPPED_SWORD, equippedSwordAvailable } from "./unshackle";
export const swordUse = (e: Effect) => ["strike","disarm","defend"].includes(e.kind) && !e.materials.length || e.kind === "unshackle" && e.materials.includes(EQUIPPED_SWORD);
export function prepareSwordUse(w: World, p: Proposal, changes: string[]) {
  if (!w.swordSheathed || !p.effects.some(swordUse)) return;
  if (!equippedSwordAvailable(w)) throw new Error("Your sword cannot be drawn while your hands are bound or your equipment is unavailable.");
  delete w.swordSheathed;changes.push("You draw your sword before using it.");
}
export function applySwordStance(w: World, e: Effect, p: Proposal, changes: string[]) {
  if (e.kind !== "sword" || isSwordCustodyEffect(e)) return false;
  if ((!w.opening && !w.swordCustody) || e.target !== "player" || !["sheathe","draw"].includes(e.name) || e.materials.length || e.traits.length || p.risk !== "safe" || p.agreements.length || !equippedSwordAvailable(w)) throw new Error("Sheathe or draw your own equipped sword with free hands as a safe action. It does not create or transfer an item.");
  if (e.name === "sheathe" ? w.swordSheathed : !w.swordSheathed) throw new Error(e.name === "sheathe" ? "Your sword is already sheathed." : "Your sword is already drawn.");
  if(e.name === "sheathe")w.swordSheathed=true;else delete w.swordSheathed;
  changes.push(e.name === "sheathe" ? "You sheathe your sword. No one has promised peace; an ongoing fight can still hurt you." : "You draw your sword. It is ready in your hand.");
  return true;
}
export function requestedSwordStance(text: string): "sheathe" | "draw" | undefined {
  text=text.replace(/[“"][^”"]*[”"]/g, "");
  if(/\?|\b(?:if|would|could|can I|did|said|told|earlier|yesterday|previously|don't|do not|not to|never|instead of|think about|thinking about|consider)\b/i.test(text))return;
  if(/\b(?:sheathe|put away) (?:my|the) sword\b/i.test(text))return "sheathe";
  if(/\b(?:draw|unsheathe) (?:my|the) sword\b/i.test(text))return "draw";
}
export function swordStanceIssue(w: World, p: Proposal, text: string): string {
  if((!w.opening && !w.swordCustody)||p.status!=="ready")return "";
  const wanted=requestedSwordStance(text);
  if(!wanted || wanted==="sheathe"&&w.swordSheathed || wanted==="draw"&&!w.swordSheathed)return "";
  if(wanted === "draw" && p.effects.some(swordUse))return "";
  if(!p.effects.some(e=>e.kind==="sword"&&e.target==="player"&&e.name===wanted))return `You explicitly asked to ${wanted} your sword. Include sword(target:player,name:${wanted}) before the other requested actions; dialogue alone cannot change your equipment stance.`;
  return "";
}
export const SWORD_STANCE_INSTRUCTIONS = `
In this opening the player may sheathe or draw their own sword with sword(target:player,name:sheathe|draw,materials:[]), safe risk. It takes one turn and requires available equipment and free hands. Preserve an explicit stance change before the later requested dialogue or physical action. The current world.swordSheathed:true means it is in its scabbard; absent means drawn. Do not repeat an already satisfied stance. Sheathing is a visible social gesture but grants no friendship, trust, surrender, permission or automatic end to a fight. A living enemy can still retaliate. An explicit "draw my sword and strike" request uses the attack alone, with its automatic draw; do not add a redundant sword effect to a combat move. A later equipped-sword strike, disarm or guard automatically draws it as part of that same combat turn; an improvised weapon or thrown object need not draw it. Using the equipped sword to force a chain also draws it. The sword never becomes a loose crafting material or a second inventory copy. Explicit sword custody actions can hand it over; consult world.swordRules before promising it is equipped. A question, negation or historical reference does not order a new stance.
`;
