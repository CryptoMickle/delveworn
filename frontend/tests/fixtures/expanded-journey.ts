import assert from 'node:assert/strict';
import {restoreSave,checkProposal,resolve,travelProposal,type Save,type Proposal} from '../../app/living-dungeon/journey/engine';
import {newExpandedSave} from '../../app/living-dungeon/journey/side-trip';
import {placementStep} from './object-placement';
import {effect as e,proposal as p,loan,rescue,open,wait} from './journey';
export function expandedStep(save:Save,action:Proposal){
 const w=restoreSave(save)!;const checked=checkProposal(w,action);assert.equal(checked.ok,true,JSON.stringify(checked));assert.equal(resolve(w,action,0).success,true,JSON.stringify(action));return placementStep(save,action);
}
export const take=(target:string)=>p([e({kind:'move',target,place:'player'})]);
export const unlock=p([e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})]);
export const borrow=p([e({kind:'promise',target:'kevin',name:'return-item',materials:['supply-key'],text:'I will return your supply key.'}),e({kind:'move',target:'supply-key',place:'player'})],{risk:'uncertain'});
export const screen=p([e({kind:'craft',materials:['spare-slats','spare-fabric'],name:'Alcove screen',text:'A portable cloth-covered wooden screen made from the alcove spares.',traits:['wooden','cloth','portable','barrier'],place:'player'})]);
export function expandedSave(destination:'stores'|'alcove'|'archive'|'echo'|'won'='archive',detour=true){
 let save=newExpandedSave();const apply=(a:Proposal)=>save=expandedStep(save,a);const go=(n:number)=>apply(travelProposal(restoreSave(save)!,n));
 apply(loan);apply(rescue);go(1);if(destination==='stores')return save;
 apply(take('hammer'));
 if(detour){apply(borrow);apply(unlock);go(5);if(destination==='alcove')return save;for(const id of ['spare-cord','spare-slats','spare-fabric'])apply(take(id));go(1);apply(p([e({kind:'move',target:'supply-key',place:'kevin'})]));}
 apply(p([e({kind:'repair',target:'stores-door',materials:['stores-boards']})]));go(2);if(destination==='archive')return save;
 if(detour){apply(screen);for(let i=0;i<15&&!restoreSave(save)!.reports.some(r=>r.status==='sent');i++)apply(wait);}
 apply(open('archive-door'));go(3);if(destination==='echo')return save;
 apply(open('echo-door'));go(4);return save;
}
