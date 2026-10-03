import assert from 'node:assert/strict';
import {checkProposal,restoreSave,resolve,travelProposal,type Proposal,type Save} from '../../app/living-dungeon/journey/engine';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {combatProposal} from '../../app/living-dungeon/journey/combat';
import {placementStep} from './object-placement';
import {effect as e,proposal as p,loan} from './journey';
export const openingTake=(target:string)=>p([e({kind:'move',target,place:'player'})]);
export function openingApply(save:Save,proposal:Proposal,roll=0):Save {
 const before=restoreSave(save);assert.ok(before,'The saved opening must replay.');
 const check=checkProposal(before,proposal);assert.ok(check.ok,`${proposal.understanding}: ${check.reason}`);
 const resolved=resolve(before,proposal,roll);assert.equal(resolved.success,true,JSON.stringify(resolved.changes));
 const next=placementStep(save,proposal,roll);assert.ok(restoreSave(next));return next;
}
export type OpeningMethod='loan'|'improvised-tool'|'combat';
export function openingAtStores(method:OpeningMethod='loan'):Save {
 let save=newOpeningSave();save.runId=`opening-${method}`;
 const act=(proposal:Proposal)=>save=openingApply(save,proposal);
 // Carrying a real spare is a player choice, never a respawning replacement.
 act(openingTake('cloth'));
 if(method==='loan') {
  act(openingTake('planks'));act(loan);
  act(p([e({kind:'unshackle',target:'milo',materials:['key']})]));
  act(p([e({kind:'move',target:'key',place:'gary'}),e({kind:'tag',target:'door',tag:'open',enabled:true})]));
 } else if(method==='improvised-tool') {
  act(p([e({kind:'craft',materials:['planks','bell'],name:'Bell-backed pry handle',text:'A wooden handle reinforced with the brass bell.',traits:['wooden','metal','tool','portable'],place:'player'})]));
  act(p([e({kind:'tag',target:'gary',tag:'bound',enabled:true,materials:['rope']})],{risk:'bold'}));
  const lever=restoreSave(save)!.things.find(t=>t.name==='Bell-backed pry handle')!;
  act(p([e({kind:'unshackle',target:'milo',materials:[lever.id]})],{risk:'bold'}));
  act(p([e({kind:'tag',target:'door',tag:'open',enabled:true})]));
 } else {
  act(combatProposal('strike','gary'));act(combatProposal('strike','gary'));
  act(openingTake('key'));act(p([e({kind:'unshackle',target:'milo',materials:['key']})]));
  act(p([e({kind:'tag',target:'door',tag:'open',enabled:true})]));
 }
 act(travelProposal(restoreSave(save)!,1));return save;
}
