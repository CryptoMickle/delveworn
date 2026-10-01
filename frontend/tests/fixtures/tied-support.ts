import {continueDeeperSave,restoreSave,travelProposal,newLivingSave,type Save} from '../../app/living-dungeon/journey/engine';
import {expandedSave,expandedStep} from './expanded-journey';
import {effect as e,proposal as p,open} from './journey';

export const tie=(target:string,line='rope')=>p([e({kind:'brace',target,materials:[line]})]);
export const untie=(line='rope')=>p([e({kind:'detach',target:line})]);
export function openGateSave():Save { return expandedStep(newLivingSave(),open('door')); }
let cachedWorks:Save|undefined;
export function worksLineSave():Save {
 if(cachedWorks)return structuredClone(cachedWorks);
 let save=continueDeeperSave(expandedSave('won',true));
 save=expandedStep(save,travelProposal(restoreSave(save)!,6));
 save=expandedStep(save,p([e({kind:'repair',target:'works-pump',materials:['works-timber']})]));
 cachedWorks=expandedStep(save,open('works-sluice'));return structuredClone(cachedWorks);
}
