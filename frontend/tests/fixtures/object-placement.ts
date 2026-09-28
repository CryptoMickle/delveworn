import { newLivingSave, restoreSave, resolve, walkingSave, travelProposal, type Save, type Proposal } from '../../app/living-dungeon/journey/engine';
import { stageRoomTurn } from '../../app/living-dungeon/journey/interaction-staging';
import { effect as e, proposal as p, loan, rescue, pack } from './journey';
export function placementStep(save:Save,proposal:Proposal,roll=0) {
 const before=restoreSave(save)!;const result=resolve(before,proposal,roll);
 return {...save,entries:[...save.entries,{proposal,roll,scene:stageRoomTurn(before,proposal,result).positions}]};
}
export function placementSave(room=0) {
 let save=newLivingSave();for(const action of [loan,rescue,pack])save=placementStep(save,action);
 for(let n=1;n<=room;n++) {
  if(n===2) {save=placementStep(save,p([e({kind:'move',target:'hammer',place:'player'})]));save=placementStep(save,p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));}
  save=placementStep(save,travelProposal(restoreSave(save)!,n));
 }
 return walkingSave(save,{left:18,top:80});
}
export const placePlan=(target:string,anchors:string[],relation='near')=>p([e({kind:'place',target,materials:anchors,name:relation})],{understanding:`Place the object ${relation} ${anchors.join(' and ')}.`,assumption:'Use a reachable patch of clear floor.'});
