import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,resolve,restoreSave,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {travelSelection} from '../app/living-dungeon/journey/travel-selection';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {discoveryJourney,discoverySceneSave} from './fixtures/discovery';
import {bankGroundCraftSave,strandedRiverSave} from './fixtures/room-escape';
import {effect as e,proposal as p} from './fixtures/journey';

function record(save:Save,proposal:Proposal,roll:number){
 const before=restoreSave(save)!;assert.ok(before);
 const checked=checkProposal(before,proposal);assert.ok(checked.ok,checked.reason);
 const result=resolve(before,proposal,roll),scene=stageRoomTurn(before,proposal,result).positions;
 const next={...save,entries:[...save.entries,{proposal,roll,scene}]};
 const replay=restoreSave(JSON.parse(JSON.stringify(next)));assert.ok(replay);
 assert.deepEqual(replay,{...result.world,actors:structuredClone(scene)});
 return {save:next,result,world:replay};
}
const returnPlan=(save:Save)=>{
 const world=restoreSave(save)!,before=JSON.stringify(world),feedback=travelFeedback(world,0);
 assert.ok(feedback.recovery,'The actual bank/stranded ledge must offer a checked explicit return.');
 assert.equal(JSON.stringify(world),before,'Showing a return must not execute it or change the world.');
 assert.equal(travelSelection(world,0).ok,false,'Ordinary blocked travel must not silently select a risky return.');
 return feedback.recovery;
};
function bankWithLostWallLine(){
 const run=discoveryJourney(strandedRiverSave());
 run.take('safari-boards');run.act('safari-river','cross','',['safari-boards']);
 return run;
}

test('Journey safely reuses an actual intact secured crossing before distinct upstairs travel',()=>{
 const save=discoverySceneSave('safari-bank'),before=restoreSave(save)!,returning=returnPlan(save);
 assert.equal(returning.label,'Cross back and return upstairs');assert.equal(returning.proposal.risk,'safe');assert.equal(returning.chance,100);
 assert.match(returning.detail,/River crossing: safe.*2 turns/i);
 const {result,world}=record(save,returning.proposal,99);
 assert.equal(result.success,true);assert.equal(world.room,0);assert.equal(world.turn,before.turn+2);
 assert.equal(result.segments?.[0].before.discovery?.riverSide,'bank');
 assert.equal(result.segments?.[0].result.world.discovery?.riverSide,'ledge');
 assert.equal(result.segments?.[0].result.check?.risk,'safe');
 assert.equal(result.segments?.[1].proposal.effects[0].kind,'travel');
 assert.ok(world.attachments.some(a=>a.material==='safari-rope'&&a.target==='safari-river'));
 assert.deepEqual(world.miloWaiting,before.miloWaiting);
});

test('a carried raft is not invented secured support; failed crossing stops before travel and actual retry replays',()=>{
 const run=discoveryJourney(bankGroundCraftSave()),made=run.world().things.find(t=>t.name==='Bank raft')!;
 run.take(made.id);const save=run.save(),before=run.world(),returning=returnPlan(save);
 assert.equal(returning.label,'Risk the crossing and return upstairs');assert.equal(returning.proposal.risk,'uncertain');assert.equal(returning.chance,80);
 const failed=record(save,returning.proposal,99);
 assert.equal(failed.result.success,false);assert.equal(failed.world.room,13);assert.equal(failed.world.discovery?.riverSide,'bank');
 assert.equal(failed.world.turn,before.turn+1);assert.equal(failed.result.segments?.length,1);
 assert.equal(failed.world.things.find(t=>t.id===made.id)?.place,'player');assert.deepEqual(failed.world.miloWaiting,before.miloWaiting);
 const retried=record(failed.save,returnPlan(failed.save).proposal,0);
 assert.equal(retried.result.success,true);assert.equal(retried.world.room,0);assert.equal(retried.world.turn,failed.world.turn+2);
 assert.equal(retried.world.things.find(t=>t.id===made.id)?.place,'player');
});

test('an actual crafted raft secured through a real crossing remains safely reusable for the Journey return',()=>{
 const run=discoveryJourney(bankGroundCraftSave()),made=run.world().things.find(t=>t.name==='Bank raft')!;
 run.take(made.id);run.act('safari-river','return');run.act('safari-river','cross','',[made.id]);
 const before=run.world(),returning=returnPlan(run.save());
 assert.equal(returning.chance,100);assert.equal(returning.proposal.risk,'safe');
 const {world,result}=record(run.save(),returning.proposal,99);
 assert.equal(result.success,true);assert.equal(world.room,0);
 assert.ok(world.attachments.some(a=>a.material===made.id&&a.target==='safari-river'));
 assert.deepEqual(world.miloWaiting,before.miloWaiting);
});

test('a safe supported crossing completes before a failed bold wall climb, without moving waiting Milo or travelling',()=>{
 const run=bankWithLostWallLine(),before=run.world(),returning=returnPlan(run.save());
 assert.equal(returning.label,'Cross back, risk the climb and return upstairs');assert.equal(returning.proposal.risk,'bold');
 assert.match(returning.detail,/River crossing: safe.*Climb upstairs: 55% chance.*3 turns/i);
 const failed=record(run.save(),returning.proposal,30);
 assert.equal(failed.result.success,false);assert.equal(failed.world.room,13);assert.equal(failed.world.discovery?.riverSide,'ledge');
 assert.equal(failed.world.discovery?.wallNeedsLine,true);assert.equal(failed.world.turn,before.turn+2);
 assert.deepEqual(failed.result.segments?.map(s=>[s.result.success,s.result.check?.risk,s.result.check?.draw]),[[true,'safe',30],[false,'bold',67]]);
 assert.deepEqual(failed.world.miloWaiting,before.miloWaiting);
 const retry=record(failed.save,returnPlan(failed.save).proposal,0);
 assert.equal(retry.result.success,true);assert.equal(retry.world.room,0);assert.equal(retry.world.turn,failed.world.turn+2);
 const success=record(run.save(),returning.proposal,70);
 assert.equal(success.result.success,true);assert.equal(success.world.room,0);assert.equal(success.world.turn,before.turn+3);
 assert.equal(success.world.discovery?.wallNeedsLine,false);assert.deepEqual(success.world.miloWaiting,before.miloWaiting);
 const successCount=Array.from({length:100},(_,roll)=>resolve(before,returning.proposal,roll).success).filter(Boolean).length;
 assert.equal(returning.chance,successCount,'The displayed whole-plan chance uses the same recorded draw as the engine.');
});

test('when both supports are gone, an unsupported crossing can fail first or a later climb can fail after reaching the ledge',()=>{
 const run=bankWithLostWallLine();run.step(p([e({kind:'detach',target:'safari-boards'})]));run.step(p([e({kind:'consume',target:'safari-boards'})]));
 const before=run.world(),returning=returnPlan(run.save());
 assert.equal(returning.label,'Risk the crossing and climb upstairs');assert.equal(returning.chance,35);
 assert.match(returning.detail,/River crossing: 80% chance.*Climb upstairs: 55% chance/i);
 const crossFails=record(run.save(),returning.proposal,99);
 assert.equal(crossFails.world.room,13);assert.equal(crossFails.world.discovery?.riverSide,'bank');assert.equal(crossFails.world.turn,before.turn+1);
 assert.equal(crossFails.result.segments?.length,1);assert.equal(crossFails.result.segments?.[0].result.check?.risk,'uncertain');
 const climbFails=record(run.save(),returning.proposal,30);
 assert.equal(climbFails.world.discovery?.riverSide,'ledge');assert.equal(climbFails.world.turn,before.turn+2);assert.equal(climbFails.world.discovery?.wallNeedsLine,true);
 const success=record(run.save(),returning.proposal,70);
 assert.equal(success.world.room,0);assert.equal(success.world.turn,before.turn+3);assert.deepEqual(success.world.miloWaiting,before.miloWaiting);
 const successCount=Array.from({length:100},(_,roll)=>resolve(before,returning.proposal,roll).success).filter(Boolean).length;
 assert.equal(returning.chance,successCount);
});

test('existing marked and unmarked journals retain their original compound-return risk without the new exact discriminator',()=>{
 const run=bankWithLostWallLine(),save=run.save(),marked=returnPlan(save).proposal;
 const legacy=structuredClone(marked);legacy.effects[0].text='';
 const historical=record(save,legacy,70);
 assert.equal(historical.result.success,false);assert.equal(historical.world.discovery?.riverSide,'bank');
 assert.equal(historical.world.turn,run.world().turn+1);assert.equal(historical.result.segments?.[0].result.check?.threshold,55);
 const old=structuredClone(save);delete old.repairSupportEntries;
 const oldResult=record(old,marked,70);
 assert.equal(oldResult.result.success,false);assert.equal(oldResult.world.discovery?.riverSide,'bank');
 assert.equal(oldResult.result.segments?.[0].result.check?.threshold,55);
 const current=record(save,marked,70);assert.equal(current.result.success,true);assert.equal(current.world.room,0);
});
