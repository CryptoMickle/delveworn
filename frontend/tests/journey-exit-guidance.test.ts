import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,type Save} from '../app/living-dungeon/journey/engine';
import {newCampaignSave} from '../app/living-dungeon/journey/side-trip';
import {travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {travelSelection} from '../app/living-dungeon/journey/travel-selection';
import {interruptedAttemptLines} from '../app/living-dungeon/journey/attempt-memory';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {strandedRiverSave} from './fixtures/room-escape';
import {effect as e,proposal as p} from './fixtures/journey';
import {discoverySceneSave} from './fixtures/discovery';

for(const destination of [13,14])test(`closed discovery route ${destination} explains its real obstacle without opening or spending time`,()=>{
 const w=restoreSave(newCampaignSave())!,before=JSON.stringify(w),feedback=travelFeedback(w,destination);
 assert.match(feedback.blocked,destination===13?/weak wall.*tool.*safety line/i:/carved mouth.*read.*tool/i);
 assert.doesNotMatch(feedback.blocked,/supply hatch|actual checked operation/i);
 const chosen=travelSelection(w,destination);assert.equal(chosen.ok,false);if(!chosen.ok)assert.equal(chosen.reason,feedback.blocked);
 assert.equal(feedback.recovery,null);assert.equal(JSON.stringify(w),before);
});

test('a stranded river return exposes an explicit checked risk; failure cannot teleport and success actually leaves',()=>{
 const save=strandedRiverSave(),w=restoreSave(save)!,before=JSON.stringify(w),feedback=travelFeedback(w,0);
 assert.match(feedback.blocked,/lost.*safety line.*risk.*ledge/i);assert.ok(feedback.recovery);assert.equal(feedback.recovery.proposal.risk,'bold');
 assert.ok(feedback.recovery.chance>0&&feedback.recovery.chance<100);assert.equal(JSON.stringify(w),before);
 const failed=resolve(w,feedback.recovery.proposal,99);assert.equal(failed.success,false);assert.equal(failed.world.room,13);assert.equal(failed.world.discovery?.wallNeedsLine,true);
 assert.match(interruptedAttemptLines(w,feedback.recovery.proposal,failed).join(' '),/climb back upstairs did not succeed.*Later steps were not attempted/);
 assert.doesNotMatch(interruptedAttemptLines(w,feedback.recovery.proposal,failed).join(' '),/operate involving/);
 const success=resolve(w,feedback.recovery.proposal,0);assert.equal(success.success,true);assert.equal(success.world.room,0);assert.equal(success.world.discovery?.wallNeedsLine,false);
 assert.equal(success.world.miloWaiting?.room,0);assert.ok(success.world.things.find(t=>t.id==='milo')?.tags.includes('bound'));
 assert.equal(success.world.turn,w.turn+2);
});

test('a normal ledge return stays direct and a secured far-bank return offers checked safe crossing without an extra climb',()=>{
 const ledge=restoreSave(discoverySceneSave('safari-ledge'))!;assert.equal(travelFeedback(ledge,0).recovery,null);
 const bank=restoreSave(discoverySceneSave('safari-bank'))!,before=JSON.stringify(bank),feedback=travelFeedback(bank,0);
 assert.ok(feedback.recovery);assert.equal(feedback.recovery.label,'Cross back and return upstairs');
 assert.equal(feedback.recovery.proposal.risk,'safe');assert.equal(feedback.recovery.chance,100);
 assert.match(feedback.recovery.detail,/River crossing: safe.*2 turns/i);
 assert.ok(!feedback.recovery.proposal.effects.some(e=>e.kind==='operate'&&e.name==='climb'));
 const returned=resolve(bank,feedback.recovery.proposal,99);assert.equal(returned.success,true);assert.equal(returned.world.room,0);
 assert.equal(returned.world.turn,bank.turn+2);assert.equal(JSON.stringify(bank),before);
});

test('rule adoption changes a pending action snapshot without making floor walks into actions',()=>{
 const s:Save={...newCampaignSave(),entries:[]};const old={...s};delete old.repairSupportEntries;
 assert.notEqual(actionBinding(old),actionBinding(s));
 const beforePaths={...s};delete beforePaths.discoveryVersion;delete beforePaths.discoveryEntries;
 assert.notEqual(actionBinding(beforePaths),actionBinding(s));
 assert.notEqual(actionBinding({...s,discoveryEntries:1}),actionBinding(s));
});


test('a real fight takes priority over a lost safety line in the blocked return explanation',()=>{
 const w=restoreSave(strandedRiverSave())!;
 const attack=p([e({kind:'throw',target:'safari-crocodile',materials:['undercroft-hammer']})],{risk:'bold'});
 const result=resolve(w,attack,99),feedback=travelFeedback(result.world,0);
 assert.match(feedback.blocked,/enemy.*fighting.*retreat/i);assert.equal(feedback.recovery,null);
 assert.doesNotMatch(feedback.blocked,/secure a new flexible line/i);
});
