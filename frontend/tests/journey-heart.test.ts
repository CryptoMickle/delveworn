import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {continueDeeperSave,continueHeartSave,restoreSave,travelProposal,checkProposal,resolve,saveEventCount,binding,type Proposal} from '../app/living-dungeon/journey/engine';
import {newDeeperSave,newHeartSave,roomConnections} from '../app/living-dungeon/journey/side-trip';
import {forgeReady,sealAuthority,heatGuard,heavyPry,heartStopped,escapeRoutesOpen} from '../app/living-dungeon/journey/heart-rules';
import {prepareSave,MAX_JOURNAL_EVENTS} from '../app/living-dungeon/journey/save-commit';
import {expandedSave,expandedStep} from './fixtures/expanded-journey';
import {deeperLiftSave,heartSave} from './fixtures/heart-journey';
import {effect as e,proposal as p,open,wait} from './fixtures/journey';

test('v14 exact worlds stay unchanged while the v15 map has its own boundary',()=>{
 const cases=[newDeeperSave(),continueDeeperSave(expandedSave('echo',false)),continueDeeperSave(expandedSave('won',false))];
 const expected=['fed408a4d6d757bfae4f054f31d705e0ef351e9c8739e5094b96ac9f5829aa7c','63e7a8b140cf8e4d85fccfb6919e0a9d8d3a8ae680c108cd96937b1a720e44e6','21514f2c2a36fce03c7b1602b67b6ea5b1b98c83011b28aae34a1c14622afee5'];
 cases.forEach((save,i)=>{const w=restoreSave(save)!;w.runId='fixed-deeper-baseline';assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),expected[i]);assert.ok(!w.things.some(t=>t.id==='heart-manifold'));});
 const fresh=restoreSave(newHeartSave())!;assert.equal(fresh.living?.suspicion.length,12);assert.equal(fresh.room,0);
 for(const finished of [false,true]){
  const source=deeperLiftSave(finished),original=binding(source),old=restoreSave(source)!;
  const copy=continueHeartSave(source),next=restoreSave(copy)!;
  assert.equal(binding(source),original);assert.equal(restoreSave(source)!.won,finished);
  assert.equal(next.won,false);assert.equal(next.room,8);assert.deepEqual(next.living?.debts,old.living?.debts);
  assert.deepEqual(roomConnections(old).map(c=>c.destination),[4,6,7]);assert.deepEqual(roomConnections(next).map(c=>c.destination),[4,9,10,6,7]);
  assert.equal(saveEventCount(copy),saveEventCount(source));assert.ok(prepareSave(copy).ok);
  if(finished)assert.match(next.memories.at(-1)!,/returned to explore/);
 }
});

test('nested origins cannot hide journal capacity or fabricate an invalid continuation',()=>{
 const save=heartSave(8);
 assert.throws(()=>continueHeartSave(expandedSave('won')));
 const bad=structuredClone(save);bad.origin!.version=15;assert.equal(restoreSave(bad),null);
 const cycle=structuredClone(save);cycle.origin=cycle;assert.equal(saveEventCount(cycle),Infinity);assert.equal(restoreSave(cycle),null);assert.equal(prepareSave(cycle).ok,false);
 const full=structuredClone(save);full.entries=Array.from({length:MAX_JOURNAL_EVENTS},()=>({proposal:wait,roll:0}));assert.equal(prepareSave(full).ok,false);
});

test('the Foundry branch independently makes protection and changes the Heart through saved actions',()=>{
 let save=heartSave();const source=binding(save.origin!);
 const step=(action:Proposal)=>{save=expandedStep(save,action);return restoreSave(save)!;};
 const world=()=>restoreSave(save)!;
 assert.equal(checkProposal(world(),p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','tool','portable'],text:'A fitted insulated metal guard.'})])).ok,false);
 step(p([e({kind:'move',target:'foundry-tongs',place:'player'})]));
 step(p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));
 step(p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));assert.ok(forgeReady(world()));
 step(p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','tool','portable'],text:'A fitted insulated metal guard.',place:'player'})]));assert.ok(heatGuard(world()));
 assert.equal(world().things.find(t=>t.id==='foundry-water')!.water,0);assert.equal(world().things.find(t=>t.id==='foundry-tongs')!.place,'player');
 assert.ok(!world().things.some(t=>t.id==='foundry-metal'));assert.ok(!world().things.some(t=>t.id==='foundry-cloth'));
 step(open('foundry-exit'));step(travelProposal(world(),11));
 assert.equal(world().visited.includes(10),false);assert.equal(sealAuthority(world()),false);
 step(open('heart-manifold'));step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));
 assert.ok(escapeRoutesOpen(world()));assert.ok(heartStopped(world()));
 step(travelProposal(world(),4));assert.ok(world().won);assert.equal(binding(save.origin!),source);
 assert.equal(world().room,11);assert.ok(prepareSave(save).ok);
});

test('the Office branch uses an actual negotiated seal; registering and detaching changes authority',()=>{
 let save=heartSave(10);const world=()=>restoreSave(save)!;
 const step=(action:Proposal)=>{save=expandedStep(save,action);return world();};
 assert.equal(checkProposal(world(),p([e({kind:'tag',target:'office-register',tag:'open',enabled:true})])).ok,false);
 step(p([e({kind:'say',target:'overseer',text:'I might share my seal for a real agreement.'})]));assert.equal(sealAuthority(world()),false);
 step(p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}));assert.ok(sealAuthority(world()));
 step(p([e({kind:'brace',target:'office-register',materials:['control-seal']})]));assert.ok(sealAuthority(world()));assert.equal(world().things.find(t=>t.id==='control-seal')!.room,10);
 step(p([e({kind:'detach',target:'control-seal'})]));assert.ok(sealAuthority(world()),'detaching puts the actual seal into the satchel');
 step(p([e({kind:'move',target:'control-seal',place:'table'})]));assert.equal(sealAuthority(world()),false,'loose seal on the desk is not registered authority');
 step(p([e({kind:'move',target:'control-seal',place:'player'})]));
 step(p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'}));step(open('office-exit'));step(travelProposal(world(),11));
 assert.equal(world().visited.includes(9),false);step(open('heart-manifold'));step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));assert.ok(heartStopped(world()));
 step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:true})]));assert.equal(heartStopped(world()),false,'changing your mind actually restarts the intact machinery');
 step(travelProposal(world(),4));assert.ok(world().won);assert.ok(escapeRoutesOpen(world()));
});

test('a real forged pry bar can permanently shut down the Heart; ordinary hammer cannot',()=>{
 let save=heartSave();const world=()=>restoreSave(save)!;const step=(action:Proposal)=>{save=expandedStep(save,action);return world();};
 step(p([e({kind:'move',target:'foundry-tongs',place:'player'})]));step(p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));step(p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));
 step(p([e({kind:'craft',name:'Heavy pry bar',materials:['foundry-metal'],traits:['metal','tool','portable'],text:'A forged bar for heavy fittings.',place:'player'})]));assert.ok(heavyPry(world()));
 step(open('foundry-exit'));step(travelProposal(world(),11));
 assert.equal(checkProposal(world(),p([e({kind:'tag',target:'heart-governor',tag:'broken',enabled:true})])).ok,false);
 step(p([e({kind:'tag',target:'heart-governor',tag:'broken',enabled:true})],{risk:'bold'}));assert.ok(heartStopped(world()));
 assert.equal(checkProposal(world(),open('heart-governor')).ok,false);assert.equal(escapeRoutesOpen(world()),false);
 step(travelProposal(world(),4));assert.ok(world().won);
});

test('leaving Heart without altering the machinery is a real ending, not a soft lock',()=>{
 let save=heartSave();save=expandedStep(save,open('foundry-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 const w=restoreSave(save)!;assert.equal(heatGuard(w),false);assert.equal(sealAuthority(w),false);assert.equal(checkProposal(w,open('heart-manifold')).ok,false);
 save=expandedStep(save,travelProposal(w,4));assert.equal(restoreSave(save)!.won,true);assert.equal(heartStopped(restoreSave(save)!),false);
});

test('detaching the fitted forge patch breaks only that forge and returns one actual part',()=>{
 let save=heartSave();const world=()=>restoreSave(save)!;const step=(action:Proposal)=>{save=expandedStep(save,action);};
 step(p([e({kind:'move',target:'foundry-tongs',place:'player'})]));step(p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));step(p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));
 step(p([e({kind:'detach',target:'foundry-patch'})]));assert.equal(forgeReady(world()),false);assert.equal(world().things.find(t=>t.id==='foundry-patch')!.place,'player');
 step(p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));assert.ok(forgeReady(world()));
});

test('opening and closing escape routes changes actual travel, with no remote rescue or automatic shutdown',()=>{
 let w=restoreSave(newHeartSave())!;w.room=11;w.things.find(t=>t.id==='milo')!.tags=[];
 const seal=w.things.find(t=>t.id==='control-seal')!;seal.place='player';seal.room='party';
 w=resolve(w,open('heart-manifold'),0).world;
 assert.equal(heartStopped(w),false);assert.ok(w.things.find(t=>t.id==='thud')!.tags.includes('bound'));
 const branch=structuredClone(w);branch.room=9;
 assert.ok(roomConnections(branch).some(c=>c.destination===4&&c.door===null));assert.ok(checkProposal(branch,travelProposal(branch,4)).ok);
 w=resolve(w,p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:false})]),0).world;w.room=9;
 assert.ok(!roomConnections(w).some(c=>c.destination===4));
});

test('failed forging spends a turn without creating equipment; a failed seal theft creates resistance',()=>{
 let w=restoreSave(newHeartSave())!;w.room=9;w.things.find(t=>t.id==='milo')!.tags=[];
 const tongs=w.things.find(t=>t.id==='foundry-tongs')!;tongs.place='player';tongs.room='party';
 w=resolve(w,p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]),0).world;
 w=resolve(w,p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]),0).world;
 const craft=p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','tool','portable'],text:'A fitted insulated guard.',place:'player'})],{risk:'uncertain'});
 const failed=resolve(w,craft,99);assert.equal(failed.success,false);assert.equal(heatGuard(failed.world),false);assert.ok(failed.world.things.some(t=>t.id==='foundry-metal'));assert.ok(failed.world.things.some(t=>t.id==='foundry-cloth'));
 w=restoreSave(newHeartSave())!;w.room=10;w.things.find(t=>t.id==='milo')!.tags=[];
 const theft=resolve(w,p([e({kind:'move',target:'control-seal',place:'player'})],{risk:'bold'}),99);
 assert.equal(theft.success,false);assert.equal(theft.world.things.find(t=>t.id==='control-seal')!.place,'overseer');assert.ok(theft.world.combat?.engaged.includes('overseer'));
});
