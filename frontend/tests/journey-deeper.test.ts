import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {restoreSave,travelProposal,checkProposal,echoKnowledge,continueDeeperSave,type Save} from '../app/living-dungeon/journey/engine';
import {newDeeperSave,DEEPER_SCENARIO,roomConnections} from '../app/living-dungeon/journey/side-trip';
import {expandedSave,expandedStep} from './fixtures/expanded-journey';
import {open} from './fixtures/journey';

const hashes={alcove:'660740bc88058994ada0b451b0e5cd888054e8d7d589ea3c3dfe1a88cff06bb3',echo:'89578f7c8ee7ef72ca9e954d4a6a8632c2d876104f17ada8314ee85da94173f9',won:'f772a217fdbf7526569166b3d3e40d8e4b289267eb4e7cae8073f4ed20c52f4e'};
test('historical v13 detour, Echo, and ending preserve exact world hashes',()=>{
 for(const [where,expected] of Object.entries(hashes)){
  const world=restoreSave(expandedSave(where as 'alcove'|'echo'|'won'));
  assert.ok(world);
  world.runId='fixed-campaign-baseline';
  assert.equal(createHash('sha256').update(JSON.stringify(world)).digest('hex'),expected,where);
 }
});
test('new scenario has independent map and old surface destination stays terminal',()=>{
 const fresh=newDeeperSave(),initial=restoreSave(fresh)!;
 assert.equal(fresh.version,14);assert.equal(fresh.scenario,DEEPER_SCENARIO);assert.equal(initial.room,0);
 assert.equal(initial.living?.suspicion.length,9);
 assert.ok(initial.things.some(t=>t.id==='works-pump'&&t.room===6));
 assert.deepEqual(roomConnections(initial).map(r=>r.destination),[1]);
 const source=expandedSave('echo',false);
 let save:Save={...source,version:14,scenario:DEEPER_SCENARIO};
 let atEcho=restoreSave(save)!;
 assert.equal(atEcho.room,3);assert.deepEqual(echoKnowledge(atEcho),[]);
 assert.deepEqual(roomConnections(atEcho).map(r=>r.destination),[4,6,7,2]);
 assert.equal(checkProposal(atEcho,travelProposal(atEcho,6)).ok,false);
 save=expandedStep(save,open('echo-door'));
 atEcho=restoreSave(save)!;
 for(const destination of [4,6,7])assert.equal(checkProposal(atEcho,travelProposal(atEcho,destination)).ok,true);
 const works=restoreSave(expandedStep(save,travelProposal(atEcho,6)))!;
 assert.equal(works.won,false);assert.equal(works.room,6);
 assert.deepEqual(roomConnections(works).map(r=>r.destination),[8,3]);
 assert.equal(checkProposal(works,travelProposal(works,7)).ok,false);
 const pens=restoreSave(expandedStep(save,travelProposal(atEcho,7)))!;
 assert.equal(pens.won,false);assert.equal(pens.room,7);assert.deepEqual(roomConnections(pens).map(r=>r.destination),[8,3]);
 const short=restoreSave(expandedStep(save,travelProposal(atEcho,4)))!;
 assert.equal(short.won,true);assert.equal(short.room,3);
 assert.equal(restoreSave(source)!.won,false);
});
test('finished and unfinished Echo journals continue as copies without reopening settled promises',()=>{
 for(const where of ['echo','won'] as const){
  const source=expandedSave(where),raw=JSON.stringify(source),original=restoreSave(source)!;
  const copy=continueDeeperSave(source),continued=restoreSave(copy)!;
  assert.equal(JSON.stringify(source),raw);
  assert.equal(restoreSave(source)!.won,original.won);
  assert.equal(continued.won,false);
  assert.equal(continued.room,3);
  assert.equal(continued.runId,copy.runId);
  assert.notEqual(copy.runId,source.runId);
  assert.deepEqual(continued.agreements,original.agreements);
  assert.deepEqual(continued.living?.debts,original.living?.debts);
  assert.equal(continued.things.find(t=>t.id==='hammer')?.place,original.things.find(t=>t.id==='hammer')?.place);
  assert.deepEqual(roomConnections(continued).map(r=>r.destination),[4,6,7,2]);
  if(where==='won'){
   assert.ok(continued.memories.at(-1)?.includes('returned to look below'));
   assert.equal(checkProposal(continued,travelProposal(continued,6)).ok,true);
   const advanced=expandedStep(copy,travelProposal(continued,6));
   assert.equal(restoreSave(advanced)?.room,6);
   assert.equal(restoreSave(source)?.won,true);
  }
 }
});
