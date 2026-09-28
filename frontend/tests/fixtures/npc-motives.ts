import {newLivingSave,restoreSave,travelProposal,walkingSave} from '../../app/living-dungeon/journey/engine';
import {placementStep} from './object-placement';
import {effect as e,proposal as p,loan,rescue} from './journey';
export const borrowHammer=p([e({kind:'promise',target:'kevin',name:'return-item',materials:['hammer']}),e({kind:'move',target:'hammer',place:'player'})],{risk:'uncertain'});
export const repairRamp=p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})]);
export const returnHammer=p([e({kind:'move',target:'hammer',place:'kevin'})]);
export function kevinSave(stage:'arrive'|'borrow'|'repair'|'return'='return') {
  let save=newLivingSave();
  for(const action of [loan,rescue])save=placementStep(save,action);
  save=placementStep(save,travelProposal(restoreSave(save)!,1));
  if(stage!=='arrive')save=placementStep(save,borrowHammer);
  if(stage==='repair'||stage==='return')save=placementStep(save,repairRamp);
  if(stage==='return')save=placementStep(save,returnHammer);
  return walkingSave(save,{left:18,top:80});
}
