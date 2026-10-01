import {heartSave} from './heart-journey';
import {expandedStep} from './expanded-journey';
import {effect as e,proposal as p} from './journey';
import type {Save} from '../../app/living-dungeon/journey/engine';

let cached:Save|undefined;
export function readyForgeSave():Save {
 if(!cached){
  let save=heartSave();
  for(const action of [
   p([e({kind:'move',target:'foundry-tongs',place:'player'})]),
   p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]),
   p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]),
  ])save=expandedStep(save,action);
  cached=save;
 }
 return structuredClone(cached);
}
export const forgeGuard=()=>p([e({kind:'forge-guard',target:'foundry-forge',name:'Ember mitt',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','portable','tool'],text:'A curved iron hand guard lined with insulating cloth.',place:'player'})]);
export const forgePry=()=>p([e({kind:'forge-pry',target:'foundry-forge',name:'Crooked crow',materials:['foundry-metal'],traits:['metal','portable','tool'],text:'A heavy iron lever with a hooked end.',place:'player'})]);
