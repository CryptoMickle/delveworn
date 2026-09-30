import {continueDeeperSave,continueHeartSave,restoreSave,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {expandedSave,expandedStep} from './expanded-journey';
import {effect as e,proposal as p,open} from './journey';

const cached=new Map<boolean,Save>();
export function deeperLiftSave(finished=false):Save {
 if(cached.has(finished))return structuredClone(cached.get(finished)!);
 let save=continueDeeperSave(expandedSave('won',false));
 const step=(action:Proposal)=>{save=expandedStep(save,action);};
 const travel=(room:number)=>step(travelProposal(restoreSave(save)!,room));
 travel(7);step(p([e({kind:'move',target:'pens-bar',place:'player'})]));
 step(p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]));
 step(p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}));
 step(p([e({kind:'move',target:'pens-harness',place:'player'})]));step(open('pens-exit'));travel(8);
 step(p([e({kind:'repair',target:'lift-winch',materials:['pens-harness']})]));step(open('lift-exit'));
 if(finished)travel(4);
 cached.set(finished,structuredClone(save));return save;
}
export function heartSave(room=9):Save {
 let save=continueHeartSave(deeperLiftSave());
 if(room!==8)save=expandedStep(save,travelProposal(restoreSave(save)!,room));
 return save;
}
