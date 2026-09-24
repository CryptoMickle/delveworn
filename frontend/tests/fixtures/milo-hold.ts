import { newLivingSave, restoreSave, resolve, travelProposal, type Proposal, type Save } from "../../app/living-dungeon/journey/engine";
import { stageRoomTurn } from "../../app/living-dungeon/journey/interaction-staging";
import { effect as e, proposal as p, rescue } from "./journey";
export function addHoldStep(save: Save, proposal: Proposal, roll=0) {
 const before=restoreSave(save)!, result=resolve(before,proposal,roll);
 save.entries.push({proposal,roll,scene:stageRoomTurn(before,proposal,result).positions});return restoreSave(save)!;
}
/** Valid history, without Gary's permission or fabricated holding state. */
export function holdSave(archive=false) {
 const save=newLivingSave();
 addHoldStep(save,p([e({kind:"move",target:"key",place:"player"})],{risk:"bold"}));addHoldStep(save,{...rescue,risk:"bold"});
 if(archive){addHoldStep(save,travelProposal(restoreSave(save)!,1));addHoldStep(save,p([e({kind:"move",target:"hammer",place:"player"})]));addHoldStep(save,p([e({kind:"repair",target:"stores-door",materials:["stores-boards"]})]));addHoldStep(save,travelProposal(restoreSave(save)!,2));}
 return save;
}
