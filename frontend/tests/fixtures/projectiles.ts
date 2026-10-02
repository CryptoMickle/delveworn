import {newExpandedSave} from '../../app/living-dungeon/journey/side-trip';
import {restoreSave,travelProposal} from '../../app/living-dungeon/journey/engine';
import {expandedStep,take} from './expanded-journey';
import {effect as e,proposal as p,loan,rescue,open} from './journey';
export const torchThrow=p([e({kind:'throw',target:'echo',materials:['echo-torch']})],{risk:'uncertain',understanding:'Grab the wall torch and throw it at Echo to set him ablaze.',reason:'The torch can miss. Echo can fight back.'});
export const quenchEcho=p([e({kind:'pour',target:'echo',materials:['water-jug']})],{risk:'uncertain',understanding:'Pour water on Echo to put out the flames.'});
export function projectileSave(){
 let save=newExpandedSave();const apply=(a:Parameters<typeof expandedStep>[1])=>save=expandedStep(save,a);const go=(n:number)=>apply(travelProposal(restoreSave(save)!,n));
 apply(take('water-jug'));apply(loan);apply(rescue);go(1);apply(take('hammer'));apply(p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));go(2);apply(p([e({kind:'tag',target:'witness',tag:'friendly',enabled:true})],{risk:'uncertain'}));apply(open('archive-door'));go(3);return save;
}
