import test from 'node:test';
import live from './fixtures/milo-wait-live.json';
import type {Save,Proposal} from '../app/living-dungeon/journey/engine';
import assert from 'node:assert/strict';
import {aiContext,checkProposal,resolve,restoreSave,departureProposal,returnFromSurfaceProposal,canReturnFromSurface,here,type World} from '../app/living-dungeon/journey/engine';
import {waitHereProposal} from '../app/living-dungeon/journey/milo-wait';
import {canFollow,companyProposal} from '../app/living-dungeon/journey/milo-company';
import {helperProposal,canMiloFetch} from '../app/living-dungeon/journey/milo-help';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {currentGoal,epilogue} from '../app/living-dungeon/journey/presentation';
import {journeyEnding} from '../app/living-dungeon/journey/ending';
import {miloWaitSave,waitThenArchive} from './fixtures/milo-wait';
import {miloHomeSave,sendMiloHome} from './fixtures/milo-home';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;

test('waiting lets the player leave alone; Milo and his carried things remain at their actual spot',()=>{
 const w=restoreSave(miloWaitSave())!;item(w,'hammer').place='milo';item(w,'hammer').room='party';const before=JSON.stringify(w),spot=roomLayout(w).pointFor('milo');
 const r=resolve(w,waitThenArchive,0);assert.equal(JSON.stringify(w),before);assert.equal(r.world.room,2);assert.equal(r.world.turn,w.turn+2);assert.equal(item(r.world,'milo').room,1);assert.equal(item(r.world,'hammer').room,1);assert.equal(item(r.world,'hammer').place,'milo');assert.deepEqual(r.world.miloWaiting?.point,spot);assert.equal(r.world.company?.status,'waiting');assert.deepEqual(r.world.living?.debts,w.living?.debts);
 assert.ok(!here(r.world).some(t=>['milo','hammer'].includes(t.id)));assert.match(currentGoal(r.world),/waiting in Kevin/);assert.ok(!stageRoomTurn(w,waitThenArchive,r).beats.some(b=>b.kind==='approach'&&b.target==='milo'));
 assert.match(aiContext(r.world).currentRoom.goal,/waiting in Kevin/);
});
test('return, reload and archived history keep Milo waiting exactly where he was; follow reunites the party',()=>{
 let save=miloWaitSave();const spot=roomLayout(restoreSave(save)!).pointFor('milo');save=placementStep(save,waitThenArchive);let w=restoreSave(save)!;assert.equal(w.room,2);assert.ok(!here(w).some(t=>t.id==='milo'));assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 assert.match(readJourney(save)!.memory.events.filter(x=>x.kind==='travel').at(-1)!.text,/You entered alone/);
 save=placementStep(save,departureProposal(w,1));w=restoreSave(save)!;assert.ok(here(w).some(t=>t.id==='milo'));assert.deepEqual(roomLayout(w).pointFor('milo'),spot);assert.ok(w.miloWaiting);assert.equal(canFollow(w),true);
 for(let i=0;i<50;i++)save.entries.push({proposal:p([e({kind:'reflect',target:'player',text:'Milo is waiting in the stores.'})]),roll:0});const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));save=placementStep(packed,companyProposal('follow'));w=restoreSave(save)!;assert.ok(!w.miloWaiting);assert.equal(item(w,'milo').room,'party');save=placementStep(save,departureProposal(w,2));assert.ok(here(restoreSave(save)!).some(t=>t.id==='milo'));
});
test('absent Milo cannot be summoned, given items, fetched from or used as a remote material holder',()=>{
 let w=resolve(restoreSave(miloWaitSave())!,waitThenArchive,0).world;assert.equal(canFollow(w),false);assert.equal(canMiloFetch(w,item(w,'bell')),false);
 for(const plan of [waitHereProposal(),companyProposal('follow'),companyProposal('cancel'),helperProposal('bring','bell'),p([e({kind:'say',target:'milo',text:'Come here.'})]),p([e({kind:'move',target:'milo',place:'entry'})]),p([e({kind:'move',target:'hammer',place:'milo'})])])assert.equal(checkProposal(w,plan).ok,false,JSON.stringify(plan.effects));
 w=resolve(w,departureProposal(w,1),0).world;const r=resolve(w,companyProposal('follow'),0);assert.ok(r.success);assert.ok(!r.world.miloWaiting);
});
test('new local orders replace waiting, while historical stay still retains its saved meaning',()=>{
 const w=restoreSave(miloWaitSave())!,legacy=resolve(w,companyProposal('stay'),0).world;assert.equal(checkProposal(legacy,departureProposal(legacy,2)).ok,false);assert.equal(legacy.miloWaiting,undefined);
 const waiting=resolve(w,waitHereProposal(),0).world;assert.equal(checkProposal(waiting,departureProposal(waiting,2)).ok,true);const r=resolve(waiting,p([e({kind:'move',target:'milo',place:'entry'})]),0);assert.ok(r.success);assert.ok(!r.world.miloWaiting);assert.equal(item(r.world,'milo').room,'party');
});
test('escaping alone says Milo is still waiting and allows returning to collect him',()=>{
 let save=placementStep(miloHomeSave(),waitHereProposal());save=placementStep(save,departureProposal(restoreSave(save)!,4));let w=restoreSave(save)!;assert.equal(w.won,true);assert.ok(w.miloWaiting);assert.equal(canReturnFromSurface(w),true);assert.match(currentGoal(w),/waiting in/);assert.doesNotMatch(epilogue(w).join(' '),/Milo adds|Bringing Milo home tells|You and Milo step/);assert.match(journeyEnding(w,readJourney(save)!.memory)!.chapters[0].title,/still in the dungeon/);
 save=placementStep(save,returnFromSurfaceProposal());w=restoreSave(save)!;assert.equal(w.won,false);assert.ok(w.miloWaiting);assert.ok(here(w).some(t=>t.id==='milo'));save=placementStep(save,companyProposal('follow'));save=placementStep(save,departureProposal(restoreSave(save)!,4));assert.ok(!restoreSave(save)!.miloWaiting);
});
test('a present waiting Milo can go home through the actual open surface exit',()=>{
 const w=resolve(restoreSave(miloHomeSave())!,waitHereProposal(),0).world,r=resolve(w,sendMiloHome,0);assert.ok(r.success);assert.ok(r.world.miloHome);assert.ok(!r.world.miloWaiting);
});
test('carried equipment stays with Milo, cannot be retrieved remotely, then travels with him after reunion',()=>{
 let w=restoreSave(miloWaitSave())!;item(w,'hammer').place='milo';item(w,'hammer').room='party';w=resolve(w,waitThenArchive,0).world;assert.equal(checkProposal(w,p([e({kind:'move',target:'hammer',place:'player'})])).ok,false);
 w=resolve(w,departureProposal(w,1),0).world;assert.equal(item(w,'hammer').place,'milo');assert.equal(item(w,'hammer').room,1);w=resolve(w,companyProposal('follow'),0).world;assert.equal(item(w,'hammer').room,'party');w=resolve(w,departureProposal(w,2),0).world;assert.ok(here(w).some(t=>t.id==='hammer'));assert.equal(item(w,'hammer').place,'milo');
});
test('captured real AI waiting and reunion replay after reload with the actual room membership',()=>{
 for(const [i,c] of live.cases.entries()){
  const save=c.save as unknown as Save,plan=c.proposal as Proposal,w=restoreSave(save)!;assert.ok(checkProposal(w,plan).ok);const next=placementStep(save,plan),after=restoreSave(next)!;assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
  if(i===0){assert.equal(after.room,2);assert.equal(after.miloWaiting?.room,1);assert.ok(!here(after).some(t=>t.id==='milo'));}else{assert.equal(after.room,1);assert.ok(!after.miloWaiting);assert.equal(after.company?.status,'following');assert.equal(item(after,'milo').room,'party');}
 }
});
