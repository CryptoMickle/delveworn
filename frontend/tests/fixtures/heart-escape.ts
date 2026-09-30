import {continueDeeperSave,continueHeartSave,restoreSave,travelProposal,type Save} from '../../app/living-dungeon/journey/engine';
import {expandedStep} from './expanded-journey';
import {heartSave} from './heart-journey';
import {escapeDebtSave} from './journey-departure';
import {effect as e,proposal as p,open} from './journey';

const cached=new Map<boolean,Save>();
/** Actual checked travel and controls, including an optional outstanding loan.
 * The Foundry's ordinary onward gate stays shut; this is a distinct way home. */
export function heartEscapeSave(withLoan=false):Save {
 if(cached.has(withLoan))return structuredClone(cached.get(withLoan)!);
 let save:Save;
 if(withLoan){
  save=continueDeeperSave(escapeDebtSave());
  const step=(action:Parameters<typeof expandedStep>[1])=>{save=expandedStep(save,action);};
  const travel=(room:number)=>step(travelProposal(restoreSave(save)!,room));
  travel(7);step(p([e({kind:'move',target:'pens-bar',place:'player'})]));
  step(p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]));
  step(p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}));
  step(p([e({kind:'move',target:'pens-harness',place:'player'})]));step(open('pens-exit'));travel(8);
  step(p([e({kind:'repair',target:'lift-winch',materials:['pens-harness']})]));step(open('lift-exit'));
  save=continueHeartSave(save);travel(10);
 }else save=heartSave(10);
 for(const action of [
  p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}),
  p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'}),
  open('office-exit'),
 ])save=expandedStep(save,action);
 save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 save=expandedStep(save,open('heart-manifold'));
 save=expandedStep(save,travelProposal(restoreSave(save)!,9));
 cached.set(withLoan,structuredClone(save));return save;
}
