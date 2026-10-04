import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import captured from './fixtures/player-fixes-live.json';
import {checkProposal,resolve,restoreSave,validProposal,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import type {Point} from '../app/living-dungeon/journey/navigation';

type Record = {id:string;request:{save:Save;text:string};reply:{proposal:Proposal};roll:number;providers:number;replayVerified:boolean;execution:{success:boolean;changes:string[];turnBefore:number;turnAfter:number;resolutionWorldHash:string};scene:{[id:string]:Point};afterWorldHash:string;afterMemoryHash:string;afterSaveHash:string};
const records=captured.records as unknown as Record[];
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const nextSave=(record:Record):Save=>({...record.request.save,entries:[...record.request.save.entries,{proposal:record.reply.proposal,roll:record.roll,scene:record.scene}]});

// Historical truth, including the mistakes: these are exact paid replies and
// actual rolls. Passing replay does not turn their contradictory dialogue into
// correct narration and must never patch an old save with a newly edited reply.
for(const [index,record] of records.entries())test(`original player-fixes live reply replays its actual outcome without rewriting dialogue: ${record.id}`,()=>{
 assert.deepEqual(captured.usage,{startedRequests:4,providers:5,tts:0,complete:true});
 assert.equal(record.roll,[88,82,68,67][index]);
 assert.equal(record.providers,[1,1,2,1][index]);
 assert.equal(record.replayVerified,true);
 const save=record.request.save,action=record.reply.proposal,before=restoreSave(save)!;
 assert.ok(before);assert.ok(validProposal(action));
 const check=checkProposal(before,action);assert.equal(check.ok,true,check.reason);
 const result=resolve(before,action,record.roll),stage=stageRoomTurn(before,action,result);
 assert.equal(result.success,record.execution.success);
 assert.deepEqual(result.changes,record.execution.changes);
 assert.equal(before.turn,record.execution.turnBefore);
 assert.equal(result.world.turn,record.execution.turnAfter);
 assert.equal(hash(result.world),record.execution.resolutionWorldHash);
 assert.deepEqual(stage.positions,record.scene);
 const next:Save={...save,entries:[...save.entries,{proposal:action,roll:record.roll,scene:stage.positions}]};
 assert.equal(hash(next),record.afterSaveHash);
 const after=restoreSave(next)!;
 assert.equal(hash(after),record.afterWorldHash);
 assert.equal(hash(readJourney(next)!.memory),record.afterMemoryHash);
 const reloaded=JSON.parse(JSON.stringify(next)) as Save;
 assert.deepEqual(restoreSave(reloaded),after);
 assert.equal(hash(readJourney(reloaded)!.memory),record.afterMemoryHash);
 if(index===0){
  assert.deepEqual(save,captured.branches.gary.initialSave);
  assert.match(action.effects.find(effect=>effect.target==='gary')!.text,/No badge, no papers/);
 }else if(index===1){
  assert.deepEqual(save,nextSave(records[0]),'the clarification continues the actual preceding branch');
  assert.match(record.request.text,/keep.*key|key.*keep/i);
  assert.match(action.effects.find(effect=>effect.target==='gary')!.text,/Promise the key comes back/,'retain the observed reply mismatch, not an invented improvement');
 }else if(index===2){
  assert.deepEqual(save,captured.branches.witness.initialSave);
  assert.ok(after.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
  assert.ok(!after.things.find(thing=>thing.id==='witness')!.tags.includes('friendly'));
  assert.deepEqual(after.reports,before.reports,'the spoken promise of an account is not proof of a sent report');
  assert.equal(after.reports.length,0);
  assert.match(action.effects.find(effect=>effect.target==='witness')!.text,/Chairman Below will receive an accurate account/);
 }else{
  assert.deepEqual(save,nextSave(records[2]),'the food request continues the actual opened gate');
  assert.ok(before.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
  assert.equal(after.things.find(thing=>thing.id==='cheese')!.place,'milo');
  assert.ok(!after.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
  assert.ok(result.changes.some(line=>line.includes('shuts the unbraced gate')));
  assert.match(action.effects.find(effect=>effect.target==='witness')!.text,/The onward door is already open\./,'preserve the observed contradiction after the intervening closure');
  assert.ok(after.memories.some(line=>line.includes('shuts the unbraced gate')&&line.includes('The onward door is already open')));
  assert.deepEqual(after.reports,before.reports);
 }
 if(index<2){
  assert.equal(before.things.find(thing=>thing.id==='key')!.place,'gary');
  assert.equal(after.things.find(thing=>thing.id==='key')!.place,'gary');
  assert.ok(after.things.find(thing=>thing.id==='milo')!.tags.includes('bound'));
  assert.equal(after.garyPermission,false);
  assert.deepEqual(after.agreements,before.agreements);
 }
});
