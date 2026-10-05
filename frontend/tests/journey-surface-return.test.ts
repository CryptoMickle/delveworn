import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,checkProposal,continueDeeperSave,continueHeartSave,canReturnFromSurface,returnFromSurfaceProposal,travelProposal,upgradeLivingSave,type Save} from '../app/living-dungeon/journey/engine';
import {commitSurfaceReturn,endingSaveKey} from '../app/living-dungeon/journey/return-journey';
import {readJourney,recall} from '../app/living-dungeon/journey/journal-memory';
import {compactSave,expandArchive} from '../app/living-dungeon/journey/save-archive';
import {DEEPER_SAVE_KEY,SAVE_KEY} from '../app/living-dungeon/journey/save-keys';
import {expandedSave,expandedStep} from './fixtures/expanded-journey';
import {deeperLiftSave} from './fixtures/heart-journey';
import {effect,proposal} from './fixtures/journey';
import {campaignSceneSave} from './fixtures/campaign';

const original=expandedSave('won',false);
const returnedCopy=continueDeeperSave(original);
const finished=expandedStep(returnedCopy,travelProposal(restoreSave(returnedCopy)!,4));
const raw=JSON.stringify(finished);
function storage(){const data=new Map([[DEEPER_SAVE_KEY,raw],[SAVE_KEY,'protected-original']]);return {data,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);}};}
test('a completed longer journey keeps its exact ending and every consequence when reopened',()=>{
  const store=storage(),before=restoreSave(finished)!;
  const next=commitSurfaceReturn(store,DEEPER_SAVE_KEY,raw),after=restoreSave(next.save)!;
  assert.equal(store.getItem(next.backupKey),raw);assert.equal(store.getItem(SAVE_KEY),'protected-original');
  assert.equal(JSON.stringify(finished),raw);assert.deepEqual(next.save.origin,finished.origin);
  assert.equal(before.repairSupportRules,undefined);assert.equal(after.repairSupportRules,1);
  assert.equal(next.save.repairSupportEntries,finished.entries.length+(finished.archive?.events.length??0)+1);
  const preserved={...after};delete preserved.repairSupportRules;
  assert.deepEqual({...preserved,won:before.won,memories:before.memories},before);
  assert.equal(after.won,false);assert.equal(after.turn,before.turn);
  assert.equal(restoreSave(JSON.parse(store.getItem(next.backupKey)!))?.won,true);
  assert.equal(checkProposal(after,travelProposal(after,6)).ok,true);
  assert.equal(checkProposal(after,travelProposal(after,7)).ok,true);
  assert.equal(restoreSave(expandedStep(next.save,travelProposal(after,6)))?.room,6);
  const memory=readJourney(next.save)!.memory;
  assert.ok(memory.events.some(e=>e.kind==='ending'));
  assert.match(memory.events.at(-1)!.text,/returned from the surface/);
  assert.ok(JSON.stringify(recall(memory,'Why are we back here?')).includes('returned from the surface'));
});
test('a return is unavailable during play, in earlier expeditions, after defeat or mixed with an invented effect',()=>{
  const action=returnFromSurfaceProposal();
  for(const w of [restoreSave(returnedCopy)!,restoreSave(original)!]){assert.equal(canReturnFromSurface(w),false);assert.equal(checkProposal(w,action).ok,false);}
  const w=restoreSave(finished)!;
  w.combat={health:{player:0},disarmed:[],engaged:[],surrendered:[],openingTurn:null};
  assert.equal(canReturnFromSurface(w),false);assert.equal(checkProposal(w,action).ok,false);
  const before=restoreSave(finished)!;
  for(const bad of [{...action,risk:'bold' as const},{...action,effects:[...action.effects,effect({kind:'tag',target:'echo',tag:'friendly',enabled:true})]},proposal([effect({kind:'travel',target:'6'})])])assert.equal(checkProposal(before,bad).ok,false);
  const after=resolve(before,action,99).world;
  assert.equal(checkProposal(after,action).ok,false);
});
test('returning never heals the wounded player or undoes Echo’s combat state',()=>{
  const before=restoreSave(finished)!;
  before.combat={health:{player:3,echo:4},disarmed:['echo'],engaged:[],surrendered:[],openingTurn:null};
  before.things.find(t=>t.id==='echo')!.tags.push('friendly');
  const after=resolve(before,returnFromSurfaceProposal(),0).world;
  assert.deepEqual({...after,won:before.won,memories:before.memories},before);
  assert.equal(after.combat?.health.player,3);assert.equal(after.combat?.health.echo,4);
});
test('the same saved return survives archive packing and can be followed by another ending and return',()=>{
  const next=commitSurfaceReturn(storage(),DEEPER_SAVE_KEY,raw).save;
  const advice=proposal([effect({kind:'reflect',text:'We returned to explore below Echo.'})]);
  const long:Save={...next,entries:[...next.entries,...Array.from({length:50},()=>({proposal:advice,roll:0}))]};
  const packed=compactSave(long);
  assert.ok(packed.archive);assert.ok(expandArchive(packed.archive!).some(e=>'proposal' in e&&e.proposal.effects[0]?.target==='return-from-surface'));
  assert.deepEqual(restoreSave(packed),restoreSave(long));
  const ended=expandedStep(packed,travelProposal(restoreSave(packed)!,4)),endRaw=JSON.stringify(ended);
  const store=storage();store.setItem(DEEPER_SAVE_KEY,endRaw);
  const twice=commitSurfaceReturn(store,DEEPER_SAVE_KEY,endRaw);
  assert.equal(restoreSave(twice.save)?.won,false);assert.equal(store.getItem(twice.backupKey),endRaw);
});
test('Old Lift endings and Heart origins retain their materials, machinery and settled obligations',()=>{
  const lift=deeperLiftSave(true),heart=continueHeartSave(lift);
  const heartEnding=expandedStep(heart,travelProposal(restoreSave(heart)!,4));
  for(const save of [lift,heartEnding]){
    const before=restoreSave(save)!,next=resolve(before,returnFromSurfaceProposal(),0).world;
    assert.equal(next.won,false);assert.equal(next.room,8);
    assert.deepEqual({...next,won:before.won,memories:before.memories},before);
    assert.equal(checkProposal(next,travelProposal(next,7)).ok,true);
  }
});
test('a failed backup or live write cannot replace the finished journey',()=>{
  for(const failsOnBackup of [true,false]){
    const store=storage(),set=store.setItem;
    store.setItem=(key,value)=>{if((key!==DEEPER_SAVE_KEY)===failsOnBackup)throw new Error('Storage full');set(key,value);};
    assert.throws(()=>commitSurfaceReturn(store,DEEPER_SAVE_KEY,raw),/Storage full/);
    assert.equal(store.getItem(DEEPER_SAVE_KEY),raw);
    if(!failsOnBackup)assert.equal(store.getItem(endingSaveKey(DEEPER_SAVE_KEY,finished)),raw);
  }
});
test('stale tabs, conflicting backups and a second return never overwrite another save',()=>{
  const stale=storage();stale.setItem(DEEPER_SAVE_KEY,'newer-save');
  assert.throws(()=>commitSurfaceReturn(stale,DEEPER_SAVE_KEY,raw),/another tab/);assert.equal(stale.data.size,2);
  const conflicting=storage();conflicting.setItem(endingSaveKey(DEEPER_SAVE_KEY,finished),'another-ending');
  assert.throws(()=>commitSurfaceReturn(conflicting,DEEPER_SAVE_KEY,raw),/different completed ending/);assert.equal(conflicting.getItem(DEEPER_SAVE_KEY),raw);
  const store=storage();commitSurfaceReturn(store,DEEPER_SAVE_KEY,raw);const reopened=store.getItem(DEEPER_SAVE_KEY)!;
  assert.throws(()=>commitSurfaceReturn(store,DEEPER_SAVE_KEY,raw),/another tab/);
  assert.throws(()=>commitSurfaceReturn(store,DEEPER_SAVE_KEY,reopened),/cannot return/);assert.equal(store.getItem(DEEPER_SAVE_KEY),reopened);
});

test('returning from a historical repaired lift ending activates future material loss without rewriting the completed or archived past',()=>{
  for(const archived of [false,true]){
    const active=campaignSceneSave('lift-ready');delete active.repairSupportEntries;
    const advice=proposal([effect({kind:'reflect',text:'The actual lift is repaired; we will keep its supports safe.'})]);
    const source=archived?compactSave({...active,entries:[...active.entries,...Array.from({length:50},()=>({proposal:advice,roll:0}))]}):active;
    if(archived)assert.ok(source.archive);
    const ended=expandedStep(source,travelProposal(restoreSave(source)!,4)),endRaw=JSON.stringify(ended),before=restoreSave(ended)!;
    assert.equal(before.won,true);assert.equal(before.repairSupportRules,undefined);
    assert.equal(upgradeLivingSave(ended),ended,'A completed historical ending is never upgraded in place.');
    const store=storage();store.setItem(DEEPER_SAVE_KEY,endRaw);
    const next=commitSurfaceReturn(store,DEEPER_SAVE_KEY,endRaw),resumed=restoreSave(next.save)!;
    assert.equal(next.save.repairSupportEntries,ended.entries.length+(ended.archive?.events.length??0)+1);
    assert.equal(resumed.repairSupportRules,1);assert.equal(resumed.won,false);assert.equal(resumed.room,8);
    assert.equal(store.getItem(next.backupKey),endRaw);assert.equal(store.getItem(SAVE_KEY),'protected-original');
    assert.equal(JSON.stringify(ended),endRaw);assert.deepEqual(next.save.origin,ended.origin);
    const preserved={...resumed};delete preserved.repairSupportRules;
    assert.deepEqual({...preserved,won:before.won,memories:before.memories},before);
    const broken=expandedStep(next.save,proposal([effect({kind:'tag',target:'pens-harness',tag:'broken',enabled:true})],{risk:'bold'}));
    const after=restoreSave(broken)!;
    assert.ok(after.things.find(t=>t.id==='lift-winch')!.tags.includes('broken'));
    assert.equal(after.attachments.some(a=>a.material==='pens-harness'),false);
    assert.equal(checkProposal(after,travelProposal(after,4)).ok,false,'The resumed run cannot escape on a nonexistent fitted part.');
    assert.equal(store.getItem(next.backupKey),endRaw);
    const kept=restoreSave(JSON.parse(endRaw))!;
    assert.equal(kept.won,true);assert.equal(kept.repairSupportRules,undefined);
    assert.ok(kept.attachments.some(a=>a.material==='pens-harness'));
  }
});
test('unverified backup storage and a live change during backup prevent the resumed-rule write',()=>{
  const unverified=storage();unverified.setItem=()=>{};
  assert.throws(()=>commitSurfaceReturn(unverified,DEEPER_SAVE_KEY,raw),/could not be kept safely/);
  assert.equal(unverified.getItem(DEEPER_SAVE_KEY),raw);assert.equal(unverified.data.size,2);
  const concurrent=storage(),set=concurrent.setItem;
  concurrent.setItem=(key,value)=>{set(key,value);if(key!==DEEPER_SAVE_KEY)set(DEEPER_SAVE_KEY,'newer-live-save');};
  assert.throws(()=>commitSurfaceReturn(concurrent,DEEPER_SAVE_KEY,raw),/another tab/);
  assert.equal(concurrent.getItem(DEEPER_SAVE_KEY),'newer-live-save');
  assert.equal(concurrent.getItem(endingSaveKey(DEEPER_SAVE_KEY,finished)),raw);
});
