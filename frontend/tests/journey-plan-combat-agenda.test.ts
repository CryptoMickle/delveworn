import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal, resolve, restoreSave, type Proposal, type Save} from '../app/living-dungeon/journey/engine';
import {newOpeningSave} from '../app/living-dungeon/journey/side-trip';
import {combatProposal, vitality, opponents} from '../app/living-dungeon/journey/combat';
import {openingWarning} from '../app/living-dungeon/journey/opening-rules';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {effect, proposal, wait} from './fixtures/journey';

// Cross-system guard: the existing visible inspection agenda must not become
// a second attack on top of the current combat reaction.
function warnedSave():Save {
  const save=newOpeningSave();
  const attack=combatProposal('strike','gary');
  const before=restoreSave(save)!;
  assert.equal(checkProposal(before,attack).ok,true);
  const missed=resolve(before,attack,99);
  assert.equal(missed.success,false);assert.match(openingWarning(missed)!,/^Gary warns:/);
  assert.equal(vitality(missed.world,'player').health,21);
  assert.equal(missed.changes.filter(line=>line.includes('hits back for')).length,1);
  save.entries.push({proposal:attack,roll:99});
  assert.deepEqual(restoreSave(save),missed.world);
  return save;
}
function respond(save:Save,action:Proposal){
  const before=restoreSave(save)!,checked=checkProposal(before,action);
  assert.equal(checked.ok,true,checked.reason);
  const result=resolve(before,action,0);
  assert.equal(result.success,true);
  const saved={...save,entries:[...save.entries,{proposal:action,roll:0}]};
  assert.deepEqual(restoreSave(saved),result.world);
  return {before,result};
}

test('Gary warns after a failed attack, then inspects without adding a second strike',()=>{
  const {before,result}=respond(warnedSave(),wait);
  assert.equal(result.world.turn,before.turn+1);
  assert.equal(result.world.opening!.gary.resolution,'acted');
  assert.equal(vitality(result.world,'player').health,18);
  assert.equal(result.changes.filter(line=>line.includes('hits back for')).length,1);
  assert.match(result.changes.join(' '),/Gary inspects the workbench/);
  const frames=stageRoomTurn(before,wait,result);
  assert.ok(frames.beats.some(beat=>beat.kind==='approach'&&beat.target==='gary'));
  const finalFrame=frames.beats.at(-1)!.frame!;
  assert.equal(vitality(finalFrame,'player').health,18);
  assert.deepEqual(finalFrame.actors?.gary,result.world.actors?.gary);
  assert.equal(finalFrame.opening!.gary.resolution,'acted');
});

test('defending during Gary’s warning blocks his blow and does not cancel the separate inspection',()=>{
  const {before,result}=respond(warnedSave(),combatProposal('defend'));
  assert.equal(vitality(result.world,'player').health,vitality(before,'player').health);
  assert.equal(result.changes.filter(line=>line.includes('hits back for')).length,0);
  assert.equal(result.world.opening!.gary.resolution,'acted');
  assert.match(result.changes.join(' '),/block Gary/);
});

test('disarming Gary during the response window reduces his only blow while leaving his physical inspection possible',()=>{
  const {before,result}=respond(warnedSave(),combatProposal('disarm','gary'));
  assert.equal(vitality(result.world,'player').health,vitality(before,'player').health-1);
  assert.equal(result.changes.filter(line=>line.includes('hits back for')).length,1);
  assert.equal(result.world.opening!.gary.resolution,'acted');
  assert.ok(result.world.combat!.disarmed.includes('gary'));
});

test('a successful retreat stops retaliation without erasing the announced inspection or earlier injury',()=>{
  const {before,result}=respond(warnedSave(),combatProposal('retreat'));
  assert.equal(opponents(result.world).length,0);
  assert.equal(vitality(result.world,'player').health,vitality(before,'player').health);
  assert.equal(result.world.opening!.gary.resolution,'acted');
  assert.equal(result.changes.filter(line=>line.includes('hits back for')).length,0);
});

test('a real bell diversion in the response window prevents both inspection and retaliation',()=>{
  const diversion=proposal([effect({kind:'sound',target:'bell'})],{risk:'uncertain'});
  const {before,result}=respond(warnedSave(),diversion);
  assert.equal(result.world.opening!.gary.resolution,'prevented');
  assert.equal(vitality(result.world,'player').health,vitality(before,'player').health);
  assert.equal(opponents(result.world).length,0);
  assert.equal(result.changes.filter(line=>line.includes('hits back for')).length,0);
  assert.ok(!result.agendaBeats?.some(beat=>beat.kind==='approach'));
});
