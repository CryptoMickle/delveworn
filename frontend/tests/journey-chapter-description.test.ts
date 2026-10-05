import test from 'node:test';
import assert from 'node:assert/strict';
import {aiContext, itemCondition, restoreSave, travelProposal, type World} from '../app/living-dungeon/journey/engine';
import {chapterDescription, chapterItemLocation, chapterRoomStory} from '../app/living-dungeon/journey/chapter-description';
import {currentGoal} from '../app/living-dungeon/journey/presentation';
import {npcMotive} from '../app/living-dungeon/journey/npc-motives';
import {restraintDescription} from '../app/living-dungeon/journey/restraint-description';
import {heartSave} from './fixtures/heart-journey';
import {expandedSave, expandedStep} from './fixtures/expanded-journey';
import {effect as e, proposal as p, open} from './fixtures/journey';

const description=(w:World,id:string)=>chapterDescription(w,w.things.find(t=>t.id===id)!)!;
function unchangedProjection(w:World) {
 const before=JSON.stringify(w), context=aiContext(w);
 for(const t of context.things)assert.equal(t.description,chapterDescription(w,t)??w.things.find(original=>original.id===t.id)!.description);
 assert.equal(context.currentRoom.story,chapterRoomStory(w));
 assert.equal(context.currentRoom.goal,currentGoal(w));
 assert.equal(JSON.stringify(w),before,'presentation must not mutate replayed data');
}

test('returning to the Pens remembers freed Thud and the harness actually fitted at the Lift',()=>{
 let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,7));
 const w=restoreSave(save)!;
 assert.equal(restraintDescription(w,w.things.find(t=>t.id==='thud')!),description(w,'thud'),'inspection and spoken description preserve current harness and departure facts');
 for(const text of [description(w,'thud'),currentGoal(w),chapterRoomStory(w)!]){
  assert.match(text,/Thud is free|He is free/);
  assert.match(text,/fitted to Working lift winch in The Old Lift/);
  assert.doesNotMatch(text,/Free him|still bound|guards the hauling harness/);
 }
 assert.match(npcMotive(w,'thud')!.evidence.join(' '),/belongs to Thud/,'physical transfer alone was not a gift');
 assert.doesNotMatch(npcMotive(w,'thud')!.evidence.join(' '),/with table/);
 assert.doesNotMatch(npcMotive(w,'thud')!.evidence.join(' '),/Working lift winch/,'Thud did not witness the remote repair');
 assert.match(npcMotive(w,'thud')!.evidence.join(' '),/has not witnessed its use elsewhere/);
 unchangedProjection(w);
 assert.match(w.things.find(t=>t.id==='thud')!.description,/imprisoned/,'historical seed stays untouched');
});

test('reused or destroyed harness does not crash Thud’s inspection or the AI projection',()=>{
 const w=restoreSave(heartSave(8))!;w.room=7;
 w.things=w.things.filter(t=>t.id!=='pens-harness');
 w.attachments=w.attachments.filter(a=>a.material!=='pens-harness');
 assert.match(description(w,'thud'),/no longer available as a separate item/);
 assert.equal(restraintDescription(w,w.things.find(t=>t.id==='thud')!),description(w,'thud'));
 assert.doesNotThrow(()=>npcMotive(w,'thud'));unchangedProjection(w);
});

test('repaired machines say fitted, while removing the harness makes the winch broken again',()=>{
 let save=heartSave(8),w=restoreSave(save)!;
 assert.match(itemCondition(w,w.things.find(t=>t.id==='lift-winch')!),/Fitted with Thud’s hauling harness/);
 assert.doesNotMatch(itemCondition(w,w.things.find(t=>t.id==='lift-winch')!),/Held open/);
 assert.match(description(w,'lift-winch'),/repaired manual winch/);
 save=expandedStep(save,p([e({kind:'detach',target:'pens-harness'})]));w=restoreSave(save)!;
 assert.match(description(w,'lift-winch'),/winch is broken/);assert.match(currentGoal(w),/repair the manual winch/);
 assert.match(chapterItemLocation(w,'pens-harness','The hauling harness'),/^You carry/);unchangedProjection(w);
});

test('actual seal gift, registration, detachment and drop keep location separate from ownership',()=>{
 let save=heartSave(10);
 save=expandedStep(save,p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}));
 let w=restoreSave(save)!;
 assert.match(description(w,'overseer'),/belongs to you/);assert.match(description(w,'overseer'),/You carry/);
 assert.doesNotMatch(npcMotive(w,'overseer')!.evidence.join(' '),/proves no gift|His seal/);
 save=expandedStep(save,p([e({kind:'brace',target:'office-register',materials:['control-seal']})]));w=restoreSave(save)!;
 assert.match(description(w,'office-register'),/seal is fitted/);assert.match(itemCondition(w,w.things.find(t=>t.id==='office-register')!),/Fitted with Control seal/);
 assert.match(description(w,'overseer'),/fitted to Emergency register/);unchangedProjection(w);
 save=expandedStep(save,p([e({kind:'detach',target:'control-seal'})]));
 save=expandedStep(save,p([e({kind:'move',target:'control-seal',place:'table'})]));w=restoreSave(save)!;
 assert.match(description(w,'overseer'),/belongs to you/);assert.match(currentGoal(w),/lying in The Overseer’s Office/);
 assert.doesNotMatch(currentGoal(w),/Overseer owns/);assert.match(description(w,'office-register'),/no seal fitted/);unchangedProjection(w);
});

test('Foundry descriptions follow actual cooling, repair, empty flask and removal of its patch',()=>{
 let save=heartSave(9);
 assert.match(description(restoreSave(save)!,'foundry-forge'),/cracked.*hot/);
 save=expandedStep(save,p([e({kind:'move',target:'foundry-tongs',place:'player'})]));
 save=expandedStep(save,p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));
 assert.match(description(restoreSave(save)!,'foundry-forge'),/cracked.*cool/);
 save=expandedStep(save,p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));
 let w=restoreSave(save)!;
 assert.match(description(w,'foundry-forge'),/repaired and cool enough/);assert.match(description(w,'foundry-water'),/^0 water/);
 assert.match(description(w,'foundry-basin'),/holds cooling water/);unchangedProjection(w);
 save=expandedStep(save,p([e({kind:'detach',target:'foundry-patch'})]));w=restoreSave(save)!;
 assert.match(description(w,'foundry-forge'),/cracked.*cool/);assert.match(currentGoal(w),/Patch the forge/);unchangedProjection(w);
});

test('Works guidance distinguishes an open exit, held water and a permanently damaged sluice',()=>{
 let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,6));
 save=expandedStep(save,p([e({kind:'repair',target:'works-pump',materials:['works-timber']})]));
 assert.match(description(restoreSave(save)!,'works-pump'),/repaired, but no water power/);
 save=expandedStep(save,p([e({kind:'tag',target:'works-sluice',tag:'open',enabled:true}),e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
 save=expandedStep(save,open('works-exit'));const w=restoreSave(save)!;
 assert.match(description(w,'works-pump'),/sending water power/);assert.match(currentGoal(w),/exit to the Old Lift is open/);
 assert.doesNotMatch(currentGoal(w),/Open the exit/);unchangedProjection(w);
 // A damaged sluice drains permanently even without a wedge; it cannot power the lift.
 w.things.find(t=>t.id==='works-sluice')!.tags=['metal','broken'];w.attachments=w.attachments.filter(a=>a.target!=='works-sluice');
 assert.match(currentGoal(w),/damaged sluice drains/);assert.doesNotMatch(currentGoal(w),/springs back/);
 assert.match(description(w,'works-sluice'),/can no longer be turned/);
});

test('Heart machinery text follows reversible and permanent state without claiming an automatic rescue',()=>{
 let save=heartSave(10);
 save=expandedStep(save,p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}));
 save=expandedStep(save,p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'}));
 save=expandedStep(save,open('office-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 save=expandedStep(save,p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));
 const w=restoreSave(save)!;assert.match(description(w,'heart-governor'),/stopped and can be restarted/);
 assert.match(description(w,'heart-manifold'),/routes are closed/);unchangedProjection(w);
 w.things.find(t=>t.id==='heart-governor')!.tags.push('broken');
 assert.match(description(w,'heart-governor'),/permanently stopped and cannot be restarted/);
});

test('older worlds keep their descriptions and bound Milo is not sent back to Gary from another room',()=>{
 const old=restoreSave(expandedSave('echo',false))!;
 assert.equal(chapterRoomStory(old),null);assert.equal(chapterDescription(old,old.things[0]),null);
 const w=restoreSave(heartSave(9))!;w.things.find(t=>t.id==='milo')!.tags.push('bound');
 assert.equal(currentGoal(w),'Free Milo before travelling together.');
});
