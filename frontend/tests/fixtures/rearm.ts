import { newLivingSave, walkingSave } from "../../app/living-dungeon/journey/engine";
import { combatProposal } from "../../app/living-dungeon/journey/combat";
import { effect, proposal } from "./journey";
import { placementStep } from "./object-placement";

export const rearmConversation = {selected:"gary",turns:[{
  attempt:"rearm gary", selected:"gary",
  question:"Gary cannot be rearmed under the current rules; his disarmament lasts for this journey. You can ask him to open the exit gate instead.",
}]};
export const rearmGary = proposal([effect({kind:"rearm",target:"gary"})], {
  understanding:"Help Gary ready his weapon again.", assumption:"Gary is friendly and disarmed.",
  reason:"His normal fighting strength returns; his wounds and attitude stay the same.",
});
export function rearmSave() {
  let save = newLivingSave();
  save = placementStep(save, combatProposal("strike", "gary"));
  save = placementStep(save, combatProposal("disarm", "gary"));
  save = placementStep(save, proposal([effect({kind:"tag",target:"gary",tag:"friendly",enabled:true})], {risk:"uncertain"}));
  return walkingSave(save, {left:18,top:80});
}
