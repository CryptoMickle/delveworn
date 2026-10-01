import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,travelProposal,checkProposal,aiContext,type World} from '../app/living-dungeon/journey/engine';
import {chapterStartingIdeas} from '../app/living-dungeon/journey/chapter-ideas';
import {currentGoal} from '../app/living-dungeon/journey/presentation';
import {heartSave} from './fixtures/heart-journey';
import {expandedSave,expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p,open} from './fixtures/journey';

const ideas=(w:World)=>{const before=JSON.stringify(w),result=chapterStartingIdeas(w);assert.equal(aiContext(w).currentRoom.example,result![0]);assert.equal(JSON.stringify(w),before);return result!.join('\n');};
const takeTongs=p([e({kind:'move',target:'foundry-tongs',place:'player'})]);
const cool=p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]);
const repair=p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]);
const craft=p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','tool','portable'],text:'A fitted insulated metal guard.',place:'player'})]);
function forge(){let save=heartSave(9);for(const action of [takeTongs,cool,repair])save=expandedStep(save,action);return save;}

test('Foundry ideas follow cooling, repair, actual consumption and detachment across replay',()=>{
 let save=heartSave(9);
 assert.match(ideas(restoreSave(save)!),/Pour one measure/);assert.doesNotMatch(ideas(restoreSave(save)!),/Make a heat guard|Repair the forge/);
 for(const action of [takeTongs,cool])save=expandedStep(save,action);
 assert.match(ideas(restoreSave(save)!),/Repair the forge/);assert.doesNotMatch(ideas(restoreSave(save)!),/Pour one measure/);
 save=expandedStep(save,repair);let w=restoreSave(save)!;
 assert.match(ideas(w),/Make a heat guard/);assert.match(ideas(w),/Make a heavy pry bar/);assert.doesNotMatch(ideas(w),/Repair the forge/);
 assert.equal(checkProposal(w,craft).ok,true);
 save=expandedStep(save,craft);w=restoreSave(save)!;
 assert.match(ideas(w),/What could we do with Heat guard/);assert.doesNotMatch(ideas(w),/spare iron blank|insulating cloth|Repair the forge/);
 save=expandedStep(save,p([e({kind:'detach',target:'foundry-patch'})]));
 assert.match(ideas(restoreSave(save)!),/Repair the forge/);assert.doesNotMatch(ideas(restoreSave(save)!),/Make a heat guard/);
});

test('moved, burnt, connected and occupied materials are not offered as a fresh recipe',()=>{
 const w=restoreSave(forge())!;
 for(const mutate of [
  (w:World)=>{w.things.find(t=>t.id==='foundry-metal')!.room=8;},
  (w:World)=>{w.things.find(t=>t.id==='foundry-metal')!.tags.push('burning');},
  (w:World)=>{w.living!.links.push({material:'foundry-metal',target:'foundry-basin',kind:'tether'});},
  (w:World)=>{w.attachments.push({material:'foundry-metal',target:'foundry-basin',mode:'brace'});},
 ]){const changed=structuredClone(w);mutate(changed);assert.doesNotMatch(ideas(changed),/Make a heat guard|Make a heavy pry bar/);}
 w.things.find(t=>t.id==='foundry-cloth')!.tags.push('broken');assert.doesNotMatch(ideas(w),/Make a heat guard/);assert.match(ideas(w),/Make a heavy pry bar/);
});

test('returning after water power stops asks for cooling, not repairing an intact forge again',()=>{
 let save=heartSave(8);
 for(const room of [6])save=expandedStep(save,travelProposal(restoreSave(save)!,room));
 save=expandedStep(save,p([e({kind:'repair',target:'works-pump',materials:['works-timber']})]));
 save=expandedStep(save,p([e({kind:'tag',target:'works-sluice',tag:'open',enabled:true}),e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
 save=expandedStep(save,open('works-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,8));save=expandedStep(save,travelProposal(restoreSave(save)!,9));
 save=expandedStep(save,repair);
 save=expandedStep(save,travelProposal(restoreSave(save)!,8));save=expandedStep(save,travelProposal(restoreSave(save)!,6));
 save=expandedStep(save,p([e({kind:'detach',target:'works-timber'})]));
 save=expandedStep(save,travelProposal(restoreSave(save)!,8));save=expandedStep(save,travelProposal(restoreSave(save)!,9));
 const w=restoreSave(save)!;assert.ok(!w.things.find(t=>t.id==='foundry-forge')!.tags.includes('broken'));
 assert.match(currentGoal(w),/forge is repaired, but it needs cooling/);assert.match(ideas(w),/Pour one measure/);
 assert.doesNotMatch(ideas(w),/Repair the forge|Make a heat guard/);
});

test('given, registered and dropped seal replaces the old barter suggestion with its actual next use',()=>{
 let save=heartSave(10);assert.match(ideas(restoreSave(save)!),/exchange for the control seal/);
 save=expandedStep(save,p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}));
 assert.doesNotMatch(ideas(restoreSave(save)!),/exchange for/);assert.match(ideas(restoreSave(save)!),/Fit the control seal/);
 save=expandedStep(save,p([e({kind:'brace',target:'office-register',materials:['control-seal']})]));
 assert.match(ideas(restoreSave(save)!),/Take the control seal out/);assert.doesNotMatch(ideas(restoreSave(save)!),/Fit the control seal|exchange for/);
 save=expandedStep(save,p([e({kind:'detach',target:'control-seal'})]));save=expandedStep(save,p([e({kind:'move',target:'control-seal',place:'table'})]));
 assert.match(ideas(restoreSave(save)!),/Pick up the control seal/);assert.doesNotMatch(ideas(restoreSave(save)!),/Fit the control seal|exchange for/);
});

test('Heart choices distinguish stopped, running, permanently broken and unavailable controls',()=>{
 let save=heartSave(10);
 save=expandedStep(save,p([e({kind:'agreement',target:'overseer',name:'gift',materials:['control-seal']})],{risk:'uncertain'}));
 save=expandedStep(save,p([e({kind:'tag',target:'overseer',tag:'friendly',enabled:true})],{risk:'uncertain'}));
 save=expandedStep(save,open('office-exit'));save=expandedStep(save,travelProposal(restoreSave(save)!,11));
 assert.match(ideas(restoreSave(save)!),/Open the emergency escape routes/);assert.match(ideas(restoreSave(save)!),/Stop the machinery/);
 save=expandedStep(save,open('heart-manifold'));save=expandedStep(save,p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));
 const w=restoreSave(save)!;assert.match(ideas(w),/Close the emergency escape routes/);assert.match(ideas(w),/Restart the machinery/);
 w.things.find(t=>t.id==='heart-governor')!.tags.push('broken');assert.doesNotMatch(ideas(w),/Restart the machinery|Stop the machinery/);
 w.things.find(t=>t.id==='control-seal')!.room=10;w.things.find(t=>t.id==='control-seal')!.place='table';
 assert.doesNotMatch(ideas(w),/Open the emergency|Close the emergency/);
});

test('chapter two does not repeat a completed rescue or repair, and older examples keep their own path',()=>{
 let save=heartSave(8);assert.match(ideas(restoreSave(save)!),/Explain the open routes/);assert.doesNotMatch(ideas(restoreSave(save)!),/get it moving/);
 save=expandedStep(save,travelProposal(restoreSave(save)!,7));assert.match(ideas(restoreSave(save)!),/now that he is free/);assert.doesNotMatch(ideas(restoreSave(save)!),/Free Thud/);
 const w=restoreSave(save)!;w.things.find(t=>t.id==='milo')!.tags.push('bound');assert.match(ideas(w),/free Milo/);
 assert.equal(chapterStartingIdeas(restoreSave(expandedSave('echo',false))!),null);
});
