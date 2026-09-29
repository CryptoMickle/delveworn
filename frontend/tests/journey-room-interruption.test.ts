import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newLivingSave,restoreSave,resolve,checkProposal} from '../app/living-dungeon/journey/engine';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {interruptedGatePlan,correctedGatePlan,blockedGateReason} from './fixtures/interrupted-plan';
import {craftSave,buildLure} from './fixtures/craft-sequence';
import {open} from './fixtures/journey';

test('a guard closing the gate explains the skipped brace in the room without inventing an action or turn',()=>{
 const save=newLivingSave(),before=restoreSave(save)!;
 assert.equal(checkProposal(before,interruptedGatePlan).ok,true);
 const out=resolve(before,interruptedGatePlan,0),unchanged=JSON.stringify({before,out});
 assert.equal(out.success,false);assert.equal(out.world.turn,before.turn+2);
 assert.deepEqual(out.segments!.map(s=>s.proposal.effects[0].kind),['tag','wait']);
 const staged=stageRoomTurn(before,interruptedGatePlan,out),stop=staged.beats.at(-1)!;
 assert.equal(staged.interruption,blockedGateReason);
 assert.equal(stop.kind,'interrupted');assert.equal(stop.text,blockedGateReason);
 assert.equal(staged.beats.filter(b=>b.kind==='interrupted').length,1);
 assert.ok(staged.beats.some(b=>b.kind==='closed'));
 assert.ok(!staged.beats.some(b=>b.kind==='miss'||b.text.includes('supports')));
 assert.equal(stop.frame!.turn,out.world.turn);
 assert.deepEqual(stop.frame!.things,out.world.things);
 assert.deepEqual(stop.frame!.actors,staged.positions);
 assert.deepEqual(stop.point,roomLayout(stop.frame!).pointFor('player'));
 assert.deepEqual(staged.positions,stageRoomTurn(out.segments!.at(-1)!.before,out.segments!.at(-1)!.proposal,out.segments!.at(-1)!.result).positions);
 assert.equal(JSON.stringify({before,out}),unchanged);
 const stored={...save,entries:[...save.entries,{proposal:interruptedGatePlan,roll:0,scene:staged.positions}]};
 const restored=restoreSave(JSON.parse(JSON.stringify(stored)))!;
 assert.deepEqual(restored.things,out.world.things);assert.equal(restored.turn,out.world.turn);
 assert.equal(restored.attachments.length,0);
 const retry=resolve(restored,correctedGatePlan,0);
 assert.equal(retry.success,true);assert.ok(retry.world.things.find(t=>t.id==='door')!.tags.includes('open'));
 assert.ok(retry.world.attachments.some(a=>a.material==='planks'));
 const corrected=stageRoomTurn(restored,correctedGatePlan,retry);
 assert.equal(corrected.interruption,undefined);assert.ok(!corrected.beats.some(b=>b.kind==='interrupted'));
});

for(const [roll,where] of [[50,'in your satchel'],[20,'where you placed it']] as const)test(`a failed lure sequence ends with its actual remaining location: ${where}`,()=>{
 const before=restoreSave(craftSave())!,plan=buildLure(),out=resolve(before,plan,roll),unchanged=JSON.stringify(out);
 const staged=stageRoomTurn(before,plan,out),actual=out.changes.find(line=>line.includes('later steps did not run'))!;
 assert.equal(staged.interruption,actual);assert.ok(actual.includes(where));
 assert.equal(staged.beats.at(-1)!.kind,'interrupted');assert.equal(staged.beats.at(-1)!.text,actual);
 assert.equal(staged.beats.filter(b=>b.kind==='interrupted').length,1);
 assert.ok(!staged.beats.some(b=>b.kind==='sound'));assert.equal(out.world.lastSound,null);
 assert.equal(JSON.stringify(out),unchanged);
});

test('a single failed attempt has no invented cause or claim that later steps were skipped',()=>{
 const before=restoreSave(newLivingSave())!,plan=open('door'),out=resolve(before,plan,99),staged=stageRoomTurn(before,plan,out);
 assert.equal(out.success,false);assert.equal(staged.interruption,'This attempt did not succeed. Time still passed.');
 assert.equal(staged.beats.filter(b=>b.kind==='miss').length,1);
 assert.ok(!staged.beats.some(b=>b.kind==='interrupted'));
});
