import test from 'node:test';
import assert from 'node:assert/strict';
import {continueDeeperSave,restoreSave,checkProposal,resolve,travelProposal,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {endingSave} from './fixtures/ending';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';
import {combatProposal,opponents,vitality} from '../app/living-dungeon/journey/combat';
import {liftReady,worksPowered} from '../app/living-dungeon/journey/deep-rules';

function act(save:Save,proposal:Proposal,roll=0){
 const world=restoreSave(save)!;
 const checked=checkProposal(world,proposal);
 assert.equal(checked.ok,true,checked.reason);
 return placementStep(save,proposal,roll);
}
const tag=(target:string,name:'open'|'bound',enabled:boolean)=>p([e({kind:'tag',target,tag:name,enabled})]);
const repair=(target:string,material:string)=>p([e({kind:'repair',target,materials:[material]})]);
const travel=(save:Save,destination:number)=>act(save,travelProposal(restoreSave(save)!,destination));

test('a wounded player can fail at Thud, retreat, change routes and finish without new healing',()=>{
 const original=endingSave('combat'),raw=JSON.stringify(original);
 let save=continueDeeperSave(original);
 assert.equal(vitality(restoreSave(save)!,'player').health,17);
 save=travel(save,7);
 const thief=p([e({kind:'move',target:'pens-harness',place:'player'})],{risk:'bold'});
 const failed=resolve(restoreSave(save)!,thief,99);
 assert.equal(failed.success,false);
 assert.match(failed.changes.join(' '),/Thud catches you reaching for his harness/);
 save=act(save,thief,99);
 let world=restoreSave(save)!;
 assert.equal(world.things.find(t=>t.id==='pens-harness')?.place,'thud');
 assert.ok(world.combat?.engaged.includes('thud'));
 assert.equal(opponents(world).length,0,'the clasp still holds Thud');
 save=act(save,p([e({kind:'move',target:'pens-bar',place:'player'})]));
 save=act(save,tag('thud','bound',false));
 world=restoreSave(save)!;
 assert.ok(opponents(world).some(t=>t.id==='thud'));
 assert.equal(vitality(world,'player').health,12,'his response costs real health');
 save=act(save,combatProposal('retreat'));
 world=restoreSave(save)!;
 assert.equal(opponents(world).length,0);
 assert.equal(vitality(world,'player').health,12,'retreat gives no healing');
 save=travel(save,3);
 save=travel(save,6);
 save=act(save,repair('works-pump','works-timber'));
 save=act(save,tag('works-sluice','open',true));
 save=act(save,p([e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
 save=act(save,tag('works-exit','open',true));
 save=travel(save,8);
 assert.equal(worksPowered(restoreSave(save)!),true);
 assert.equal(liftReady(restoreSave(save)!),true);
 save=act(save,tag('lift-exit','open',true));
 save=travel(save,4);
 world=restoreSave(save)!;
 assert.equal(world.won,true);
 assert.equal(vitality(world,'player').health,12);
 assert.equal(JSON.stringify(original),raw,'the completed source remains byte-for-byte unchanged');
});
