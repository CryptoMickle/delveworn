import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/opening-live.json';
import {checkProposal,restoreSave,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {placementStep} from './fixtures/object-placement';

// Fixed synthetic responses captured from the candidate; this never calls a provider.
test('captured AI follows a changed mind through rescue, returned property and a scoped handover',()=>{
 assert.equal(captured.complete,true);assert.equal(captured.providers,3);assert.equal(captured.tts,0);
 let previous:Save|undefined;
 for(const [index,record] of captured.records.entries()){
  const save=record.save as unknown as Save,proposal=record.reply.proposal as unknown as Proposal;
  if(previous)assert.deepEqual(save,previous,'the next room must receive the actual earlier journal');
  const before=restoreSave(save)!;assert.equal(save.version,16);assert.equal(record.status,200);
  assert.equal(checkProposal(before,proposal).ok,true);
  const next=placementStep(save,proposal),after=restoreSave(next)!;
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
  if(index===0){assert.ok(proposal.effects.every(e=>e.kind==='say'));assert.equal(after.garyPermission,false);assert.equal(after.opening!.gary.state,'idle');}
  if(index===1){assert.equal(after.room,1);assert.equal(after.things.find(t=>t.id==='milo')!.tags.includes('bound'),false);assert.equal(after.things.find(t=>t.id==='key')!.place,'gary');assert.ok(after.agreements.some(a=>a.condition==='return-key'&&a.status==='kept'));assert.equal(after.opening!.gary.state,'idle');}
  if(index===2){assert.equal(after.things.find(t=>t.id==='supply-key')!.place,'player');assert.equal(itemOwner(after,'supply-key'),'kevin');assert.equal(after.living!.debts.length,0);assert.equal(after.opening!.kevin.state,'idle');}
  previous=next;
 }
 assert.deepEqual(previous,captured.final);
});
