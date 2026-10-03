import assert from 'node:assert/strict';
import {checkProposal,resolve,restoreSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {newOpeningSave} from '../../app/living-dungeon/journey/side-trip';
import {waitHereProposal} from '../../app/living-dungeon/journey/milo-wait';
import {openingAtStores} from './opening-playthrough';
import {placementStep} from './object-placement';
import {effect as e,proposal as p} from './journey';

export type OpeningPerson='gary'|'kevin';
/** Two actual turns in one request: the collected bell survives the failed force. */
export const failedGaryOpening=p([e({kind:'move',target:'bell',place:'player'}),e({kind:'tag',target:'door',tag:'open',enabled:true})],{risk:'bold',understanding:'Collect the brass bell, then force the watched gate.'});
export const failedKevinOpening=p([e({kind:'move',target:'supply-key',place:'player'})],{risk:'bold',understanding:'Take Kevin’s supply key without permission.'});
export const distractGaryOpening=p([e({kind:'tag',target:'gary',tag:'distracted',enabled:true})],{risk:'uncertain',understanding:'Distract Gary before he inspects the workbench.'});
export const failedOpeningPlan=(person:OpeningPerson)=>person==='gary'?failedGaryOpening:failedKevinOpening;
/** Journal-backed synthetic saves; no origin snapshot or direct World mutation. */
export function openingAgendaSave(person:OpeningPerson='gary',warned=false):Save {
 const save=person==='gary'?newOpeningSave():openingAtStores();
 save.runId=`opening-agenda-${person}`;
 if(!warned)return save;
 const before=restoreSave(save)!,plan=failedOpeningPlan(person);
 assert.equal(checkProposal(before,plan).ok,true);
 const outcome=resolve(before,plan,99);
 assert.equal(outcome.success,false);assert.equal(outcome.world.opening?.[person].state,'warned');
 return placementStep(save,plan,99);
}

export function openingRevisitSave(withoutMilo=false):Save {
 let save=openingAtStores();
 if(withoutMilo)save=placementStep(save,waitHereProposal());
 return placementStep(save,travelProposal(restoreSave(save)!,0));
}
