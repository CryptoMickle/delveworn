import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/player-roles-live.json';
import {restoreSave,resolve,departureProposal,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {visibleOutcome} from '../app/living-dungeon/journey/outcome-summary';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {effect,proposal} from './fixtures/journey';
import {currentGoal} from '../app/living-dungeon/journey/presentation';
const rescues=captured.filter(r=>r.reply.proposal.effects.some(e=>e.kind==='unshackle'));
for(const record of rescues)test(`${record.role}: a borrowed key returned after rescue has one final location`,()=>{
 const before=restoreSave(record.request.save as unknown as Save)!;
 const result=resolve(before,record.reply.proposal as Proposal,0);
 assert.equal(result.success,true);
 assert.equal(result.world.things.find(t=>t.id==='key')!.place,'gary');
 const lines=['It worked.',...result.changes],unchanged=JSON.stringify({before,result,lines});
 for(const text of [visibleOutcome(result.world,lines),spokenOutcome(lines,result.world)]) {
  assert.match(text,/Milo is free/);assert.match(text,/Gary has the Iron key/);
  assert.match(text,/Promise kept/);assert.doesNotMatch(text,/keep the key|key is now in your satchel/);
 }
 assert.equal(JSON.stringify({before,result,lines}),unchanged);
 assert.match(currentGoal(result.world),/Gary will let you open the gate and leave together/);
 const travelled=resolve(result.world,departureProposal(result.world,1),0);
 assert.equal(travelled.world.room,1);assert.match(currentGoal(travelled.world),/collapsed ramp/);
});
test('spoken dialogue about a key is not rewritten as inventory evidence',()=>{
 const world=restoreSave(rescues[0].request.save as unknown as Save)!;
 const lines=['You: “Should I keep the key?”','Gary: “You can keep the key until Milo is free.”'];
 assert.equal(spokenOutcome(lines,world),'Should I keep the key? You can keep the key until Milo is free.');
});

test('a later restraint replaces earlier freedom and intermediate key possession',()=>{
 const record=rescues[0],before=restoreSave(record.request.save as unknown as Save)!;
 const result=resolve(before,proposal([...(record.reply.proposal as Proposal).effects,effect({kind:'tag',target:'milo',tag:'bound',enabled:true,materials:['rope']})],{risk:'uncertain'}),0);
 assert.equal(result.success,true);assert.ok(result.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));
 for(const text of [visibleOutcome(result.world,result.changes),spokenOutcome(result.changes,result.world)]) {
  assert.match(text,/Milo is restrained again/);assert.match(text,/Gary has the Iron key/);
  assert.doesNotMatch(text,/Milo is free|keep the key|key is now in your satchel/);
 }
});
