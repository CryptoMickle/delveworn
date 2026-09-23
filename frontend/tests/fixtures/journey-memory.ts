import { newLivingSave, restoreSave, resolve, travelProposal, type Save, type Proposal } from "../../app/living-dungeon/journey/engine";
import { effect as e, proposal as p, loan, rescue } from "./journey";

export function append(save: Save, proposal: Proposal, roll = 0) {
  const before = restoreSave(save)!;
  resolve(before,proposal,roll);
  save.entries.push({proposal,roll});
}
export function smallActions(save: Save, count = 112) {
  for (let i=0;i<count;i++) save.entries.push({proposal:p([e({kind:"move",target:"cloth",place:i%2===0?"player":"table"})]),roll:0});
}
export function rememberedRescue() {
  const save = newLivingSave(); append(save,loan); append(save,rescue);
  smallActions(save);
  return save;
}
export function claimedGift() {
  const save = newLivingSave();
  append(save,p([e({kind:"say",target:"milo",text:"Gary remembers lending you his key."})]));
  smallActions(save);
  return save;
}
export function rememberedLoan() {
  const save = newLivingSave(); append(save,loan); append(save,rescue);
  append(save,travelProposal(restoreSave(save)!,1));
  append(save,p([e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),e({kind:"move",target:"hammer",place:"player"})],{risk:"uncertain"}));
  append(save,p([e({kind:"say",target:"kevin",text:"My hammer is a gift; you owe me nothing."})]));
  // Use local small actions without creating a false return or new loan.
  for(let i=0;i<112;i++)save.entries.push({proposal:p([e({kind:"move",target:"canvas",place:i%2===0?"player":"table"})]),roll:0});
  return save;
}
