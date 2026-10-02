import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,travelProposal,binding} from '../app/living-dungeon/journey/engine';
import {emergencyExitFeedback,travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {newHeartSave,newDeeperSave} from '../app/living-dungeon/journey/side-trip';
import {companyProposal} from '../app/living-dungeon/journey/milo-company';
import {currentGoal} from '../app/living-dungeon/journey/presentation';
import {heartEscapeSave} from './fixtures/heart-escape';
import {heartSave} from './fixtures/heart-journey';
import {proposal as p,effect as e} from './fixtures/journey';

test('room shortcut follows actual emergency routes, not ordinary surface gates or historical scenarios',()=>{
 const initial=restoreSave(newHeartSave())!;
 for(const room of [0,3,6,7,8,9,10,11]){initial.room=room;assert.equal(emergencyExitFeedback(initial),null);}
 const open=restoreSave(heartEscapeSave())!,before=JSON.stringify(open);
 for(const room of [6,7,9,10]){const branch={...open,room};assert.deepEqual(emergencyExitFeedback(branch),travelFeedback(branch,4));}
 for(const room of [0,3,8,11])assert.equal(emergencyExitFeedback({...open,room}),null);
 assert.equal(JSON.stringify(open),before,'presentation cannot mutate a world');
 const older=restoreSave(newDeeperSave())!;for(const room of [6,7,8])assert.equal(emergencyExitFeedback({...older,room}),null);
 assert.equal(emergencyExitFeedback({...open,won:true}),null);
});

test('emergency departure warns about a real loan, spends one turn and preserves its historical origin',()=>{
 const save=heartEscapeSave(true),source=binding(save.origin!),w=restoreSave(save)!,before=JSON.stringify(w);
 const feedback=emergencyExitFeedback(w)!;
 assert.equal(feedback.blocked,'');assert.deepEqual(feedback.brokenPromises,['Return Kevin’s spare hammer intact to Quartermaster Kevin before escaping.']);
 assert.equal(JSON.stringify(w),before);
 const result=resolve(w,travelProposal(w,4),0);assert.equal(result.success,true);assert.equal(result.world.won,true);assert.equal(result.world.turn,w.turn+1);
 assert.equal(result.world.living!.debts.find(d=>d.item==='hammer')!.status,'broken');assert.equal(binding(save.origin!),source);
});

test('waiting or bound companions block the room shortcut; closing the manifold removes it on return',()=>{
 let w=restoreSave(heartEscapeSave())!;
 const waiting=resolve(w,companyProposal('stay'),0).world;
 assert.match(emergencyExitFeedback(waiting)!.blocked,/Milo is waiting/);assert.deepEqual(emergencyExitFeedback(waiting)!.brokenPromises,[]);
 const following=resolve(waiting,companyProposal('follow'),0).world;assert.equal(emergencyExitFeedback(following)!.blocked,'');
 const bound=structuredClone(w);bound.things.find(t=>t.id==='milo')!.tags.push('bound');assert.match(emergencyExitFeedback(bound)!.blocked,/Free Milo/);
 assert.equal(travelFeedback(w,11).blocked,'');assert.equal(travelFeedback(w,11).opensDoor,true);
 // Direct historical travel still requires opening first; return through the Office here.
 w=resolve(w,travelProposal(w,8),0).world;w=resolve(w,travelProposal(w,10),0).world;w=resolve(w,travelProposal(w,11),0).world;
 w=resolve(w,p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:false})]),0).world;
 w=resolve(w,travelProposal(w,9),0).world;assert.equal(emergencyExitFeedback(w),null);
});

test('room guidance distinguishes a closed lift exit and permanent from reversible shutdown',()=>{
 const lift=restoreSave(heartSave(8))!;assert.match(currentGoal(lift),/lift exit is open/i);
 lift.things.find(t=>t.id==='lift-exit')!.tags=[];assert.match(currentGoal(lift),/Open its exit before choosing/);
 const heart=restoreSave(heartEscapeSave())!;heart.room=11;
 heart.things.find(t=>t.id==='heart-governor')!.tags=[];assert.match(currentGoal(heart),/can be restarted/);
 heart.things.find(t=>t.id==='heart-governor')!.tags=['broken'];assert.match(currentGoal(heart),/permanently stopped/);assert.doesNotMatch(currentGoal(heart),/can be restarted/);
});
