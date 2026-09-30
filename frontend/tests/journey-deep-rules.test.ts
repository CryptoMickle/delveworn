import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,resolve,restoreSave,travelProposal,type Proposal,type World} from '../app/living-dungeon/journey/engine';
import {newDeeperSave} from '../app/living-dungeon/journey/side-trip';
import {worksPassable,worksPowered,liftReady} from '../app/living-dungeon/journey/deep-rules';
import {effect as e,proposal as p,wait} from './fixtures/journey';

function atWorks(){
 const w=restoreSave(newDeeperSave())!;
 w.room=6;w.visited=[0,1,2,3,6];w.things.find(t=>t.id==='milo')!.tags=[];
 const hammer=w.things.find(t=>t.id==='hammer')!;hammer.place='player';hammer.room='party';
 return w;
}
function atPens(){
 const w=restoreSave(newDeeperSave())!;w.room=7;w.visited=[0,1,2,3,7];w.things.find(t=>t.id==='milo')!.tags=[];
 return w;
}
function doStep(w:World,action:Proposal,roll=0){
 const checked=checkProposal(w,action);assert.equal(checked.ok,true,checked.reason);
 return resolve(w,action,roll).world;
}
const operate=(id:string)=>p([e({kind:'tag',target:id,tag:'open',enabled:true})]);
const repair=(target:string,material:string)=>p([e({kind:'repair',target,materials:[material]})]);

test('flood cannot be wished away; a finite pump repair and fixed sluice power the lift',()=>{
 let w=atWorks();
 assert.equal(checkProposal(w,operate('works-exit')).ok,false);
 assert.equal(checkProposal(w,repair('works-pump','works-spar')).ok,true);
 w=doStep(w,repair('works-pump','works-timber'));
 assert.equal(w.attachments.find(a=>a.target==='works-pump')?.material,'works-timber');
 assert.equal(checkProposal(w,repair('works-pump','works-spar')).ok,false);
 w=doStep(w,operate('works-sluice'));
 assert.equal(worksPassable(w),true,'the sluice can be wedged on the following turn');
 w=doStep(w,p([e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
 assert.equal(worksPassable(w),true);assert.equal(worksPowered(w),true);
 assert.equal(w.attachments.find(a=>a.target==='works-sluice')?.material,'works-spar');
 assert.equal(checkProposal(w,repair('works-pump','works-spar')).ok,false,'the same support cannot repair twice');
 w=doStep(w,operate('works-exit'));
 w=doStep(w,travelProposal(w,8));
 assert.equal(w.room,8);assert.equal(liftReady(w),true);
 w=doStep(w,operate('lift-exit'));
 w=doStep(w,travelProposal(w,4));
 assert.equal(w.won,true);
});

test('an unwedged sluice springs back after the next action',()=>{
 let w=atWorks();w=doStep(w,operate('works-sluice'));assert.equal(worksPassable(w),true);
 w=doStep(w,wait);assert.equal(worksPassable(w),false);
});

test('removing a fitted part stops its machine and permits deliberate reuse',()=>{
 let w=atWorks();w=doStep(w,repair('works-pump','works-timber'));w=doStep(w,operate('works-sluice'));
 assert.equal(w.things.find(t=>t.id==='works-pump')?.name,'Working water pump');
 w=doStep(w,p([e({kind:'detach',target:'works-timber'})]));
 assert.equal(w.things.find(t=>t.id==='works-pump')?.name,'Broken water pump');
 assert.equal(w.things.find(t=>t.id==='works-pump')?.tags.includes('broken'),true);
 assert.equal(worksPowered(w),false);
 assert.equal(w.things.find(t=>t.id==='works-timber')?.place,'player');
 assert.ok(!w.attachments.some(a=>a.material==='works-timber'));
 w=doStep(w,repair('works-pump','works-timber'));
 assert.equal(w.things.find(t=>t.id==='works-pump')?.tags.includes('broken'),false);
});

test('a safety line crosses flooded works but leaves the lift unpowered; local salvage repairs it',()=>{
 let w=atWorks();const rope=w.things.find(t=>t.id==='spare-cord')!;rope.place='player';rope.room='party';
 assert.equal(checkProposal(w,operate('works-exit')).ok,false);
 w=doStep(w,p([e({kind:'climb',target:'works-exit',materials:['spare-cord']})],{risk:'bold'}));
 assert.equal(worksPassable(w),false);
 assert.equal(w.attachments.find(a=>a.target==='works-exit')?.material,'spare-cord');
 w=doStep(w,travelProposal(w,8));
 assert.equal(liftReady(w),false);
 assert.equal(checkProposal(w,operate('lift-exit')).ok,false);
 w=doStep(w,repair('lift-winch','lift-salvage'));
 assert.equal(liftReady(w),true);
 assert.equal(w.attachments.find(a=>a.target==='lift-winch')?.material,'lift-salvage');
 w=doStep(w,operate('lift-exit'));
 assert.equal(doStep(w,travelProposal(w,4)).won,true);
});

test('Milo can hold the sluice temporarily and releases it on departure',()=>{
 let w=atWorks();const rope=w.things.find(t=>t.id==='spare-cord')!;rope.place='player';rope.room='party';
 const hold=p([e({kind:'help',target:'milo',name:'hold',materials:['spare-cord','works-sluice'],place:'gate'})]);
 w=doStep(w,hold);
 for(let i=0;i<12&&w.helper?.phase!=='holding';i++)w=doStep(w,wait);
 assert.equal(w.helper?.phase,'holding',w.helper?.message);
 w=doStep(w,operate('works-sluice'));
 assert.equal(worksPassable(w),true);
 w=doStep(w,operate('works-exit'));
 w=doStep(w,travelProposal(w,8));
 assert.equal(w.helper?.status,'cancelled');
 assert.equal(worksPassable(w),false);
 assert.equal(liftReady(w),false);
});

test('Thud can be freed, trusted and asked for his real harness; it works the winch',()=>{
 let w=atPens();
 assert.equal(checkProposal(w,p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'})).ok,false);
 assert.equal(checkProposal(w,p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})])).ok,false);
 w=doStep(w,p([e({kind:'move',target:'pens-bar',place:'player'})]));
 w=doStep(w,p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]));
 w=doStep(w,p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}));
 w=doStep(w,p([e({kind:'move',target:'pens-harness',place:'player'})]));
 assert.equal(w.things.find(t=>t.id==='pens-harness')?.place,'player');
 assert.ok(!w.combat?.engaged.includes('thud'));
 w=doStep(w,operate('pens-exit'));
 w=doStep(w,travelProposal(w,8));
 w=doStep(w,repair('lift-winch','pens-harness'));
 assert.equal(liftReady(w),true);
 assert.equal(w.attachments.find(a=>a.target==='lift-winch')?.material,'pens-harness');
});

test('food is physical evidence of goodwill; taking the harness without consent has consequences',()=>{
 let w=atPens();
 assert.equal(checkProposal(w,p([e({kind:'move',target:'pens-harness',place:'player'})])).ok,false);
 w=doStep(w,p([e({kind:'move',target:'cheese',place:'thud'})]));
 assert.equal(w.things.find(t=>t.id==='cheese')?.place,'thud');
 w=doStep(w,p([e({kind:'tag',target:'thud',tag:'friendly',enabled:true})],{risk:'uncertain'}));
 assert.equal(w.things.find(t=>t.id==='thud')?.tags.includes('friendly'),true);
 let forced=atPens();
 forced=doStep(forced,p([e({kind:'move',target:'pens-harness',place:'player'})],{risk:'bold'}));
 assert.equal(forced.things.find(t=>t.id==='pens-harness')?.place,'player');
 assert.equal(forced.combat?.engaged.includes('thud'),true);
});
