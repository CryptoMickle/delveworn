import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import captured from './fixtures/plan-closeout-live.json';
import {checkProposal,resolve,restoreSave,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance,type Point} from '../app/living-dungeon/journey/navigation';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {personalEnding} from '../app/living-dungeon/journey/heart-personal';

type Record = {id:string;save:Save;text:string;proposal:Proposal;roll:number;scene:{[id:string]:Point};verified:{[key:string]:string|number|boolean};execution:{success:boolean;changes:string[];turnBefore:number;turnAfter:number};afterWorldHash:string;afterMemoryHash:string};
const rows=captured.records as unknown as Record[];
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Exact candidate responses and real random rolls. These tests never call AI,
// reroll a failed attempt or replace a captured proposal with a hand-written one.
for(const [index,row] of rows.entries())test(`captured c65c93a ${row.id} executes its real physical contribution and reloads exactly`,()=>{
 assert.equal(captured.complete,true);assert.equal(captured.startedRequests,3);assert.equal(captured.providers,3);assert.equal(captured.tts,0);
 assert.equal(row.roll,[1,9,54][index]);assert.equal(row.execution.success,true);
 const before=restoreSave(row.save)!;assert.ok(before);assert.equal(checkProposal(before,row.proposal).ok,true);
 const result=resolve(before,row.proposal,row.roll),stage=stageRoomTurn(before,row.proposal,result);
 assert.equal(result.success,row.execution.success);assert.deepEqual(result.changes,row.execution.changes);
 assert.equal(before.turn,row.execution.turnBefore);assert.equal(result.world.turn,row.execution.turnAfter);
 assert.deepEqual(stage.positions,row.scene,'the actual captured physical positions must replay, not only the proposal text');
 const next:Save={...row.save,entries:[...row.save.entries,{proposal:row.proposal,roll:row.roll,scene:stage.positions}]};
 const after=restoreSave(next)!;assert.equal(hash(after),row.afterWorldHash);assert.equal(hash(readJourney(next)!.memory),row.afterMemoryHash);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);
 assert.equal(hash(readJourney(JSON.parse(JSON.stringify(next)))!.memory),row.afterMemoryHash);
 if(row.id==='milo-repair'){
  const support=stage.beats.findIndex(beat=>beat.target==='milo'&&beat.text.startsWith('Milo steadies'));
  const repaired=stage.beats.findIndex(beat=>beat.target==='stores-door'&&beat.condition?.tag==='broken'&&beat.condition.enabled===false);
  const opened=stage.beats.findIndex(beat=>beat.kind==='open'&&beat.target==='stores-door');
  assert.equal(support,row.verified.miloSupportBeat);
  // Keep the captured response and save immutable. The historical completion
  // index preceded the fix that stages the fitted part before an opening;
  // verify that physical sequence rather than restoring its obsolete index.
  assert.ok(support>=0&&repaired>support&&opened>repaired,'Milo supports the repair before the finished ramp opens');
  for(const actor of ['player','milo'])assert.ok(stage.beats.slice(0,support).some(beat=>beat.kind==='approach'&&beat.target===actor));
  assert.ok(stage.beats[support].frame!.things.find(t=>t.id==='stores-door')!.tags.includes('broken'));
  const repairTags=stage.beats[repaired].frame!.things.find(t=>t.id==='stores-door')!.tags;
  assert.equal(repairTags.includes('broken'),false);assert.equal(repairTags.includes('open'),false);
  const openedTags=stage.beats[opened].frame!.things.find(t=>t.id==='stores-door')!.tags;
  assert.equal(openedTags.includes('broken'),false);assert.equal(openedTags.includes('open'),true);
  assert.equal(after.things.find(t=>t.id==='stores-door')!.tags.includes('broken'),false);
  assert.equal(after.attachments.filter(link=>link.material==='stores-boards').length,1);
  assert.equal(after.things.filter(t=>t.id==='stores-boards').length,1);
  assert.equal(after.things.find(t=>t.id==='hammer')!.place,'player');assert.equal(itemOwner(after,'hammer'),itemOwner(before,'hammer'));
  assert.equal(after.turn-before.turn,1);
 } else if(row.id==='sword-company'){
  const speech=stage.beats.findIndex(beat=>beat.kind==='speech'&&beat.target==='witness'),frame=stage.beats[speech].frame!;
  assert.equal(speech,row.verified.witnessSpeechBeat);assert.equal(frame.swordSheathed,true);assert.equal(frame.company?.beforeInteraction,true);
  assert.ok(stage.beats.slice(0,speech).some(beat=>beat.kind==='approach'&&beat.target==='milo'));
  const distance=floorDistance(roomLayout(frame).pointFor('milo'),roomLayout(frame).pointFor('player'));
  assert.ok(distance<=12.1);assert.equal(distance,row.verified.miloDistanceAtSpeech);
  assert.equal(after.swordSheathed,true);assert.equal(after.company?.beforeInteraction,true);assert.equal(after.turn-before.turn,3);
  assert.deepEqual(after.things.find(t=>t.id==='archive-door')!.tags,before.things.find(t=>t.id==='archive-door')!.tags,'asking for peaceful passage must not invent an opened gate');
 } else {
  assert.equal(row.id,'thud-home');assert.equal(before.thudHome,undefined);assert.equal(before.things.find(t=>t.id==='thud')!.room,7);
  const walk=stage.beats.findIndex(beat=>beat.kind==='approach'&&beat.target==='thud'),home=stage.beats.findIndex(beat=>beat.name==='Thud is safe');
  assert.equal(walk,row.verified.departureBeat);assert.equal(home,row.verified.safeAtSurfaceBeat);assert.ok(home>walk);
  assert.ok(stage.beats.slice(0,walk).some(beat=>beat.kind==='speech'&&beat.target==='thud'));
  assert.ok(!stage.beats.slice(walk).some(beat=>beat.kind==='speech'&&beat.target==='thud'));
  assert.equal(stage.beats[home].frame!.things.find(t=>t.id==='thud')!.room,4);
  assert.equal(after.thudHome?.route,'emergency');assert.equal(after.room,before.room);assert.equal(after.won,false);assert.equal(after.turn-before.turn,2);
  assert.deepEqual(after.attachments,before.attachments,'his departure does not reclaim the installed harness');
  assert.match(personalEnding(after).thud!,/safe at the surface/);
 }
});
