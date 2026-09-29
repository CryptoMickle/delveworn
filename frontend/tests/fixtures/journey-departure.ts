import {restoreSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {newExpandedSave} from '../../app/living-dungeon/journey/side-trip';
import {placementStep} from './object-placement';
import {effect as e,proposal as p,loan,rescue,open} from './journey';
import {kevinSave} from './npc-motives';
export const returnGaryKey=p([e({kind:'move',target:'key',place:'gary'})]);
export function keyDepartureSave(returned=false):Save {
 let save=placementStep(newExpandedSave(),loan);
 save=placementStep(save,{...rescue,effects:rescue.effects.filter(e=>e.target!=='key')});
 return returned?placementStep(save,returnGaryKey):save;
}
export function escapeDebtSave():Save {
 let save=kevinSave('repair');
 for(const destination of [2,3]){
  if(destination===3)save=placementStep(save,open('archive-door'));
  save=placementStep(save,travelProposal(restoreSave(save)!,destination));
 }
 return placementStep(save,open('echo-door'));
}
