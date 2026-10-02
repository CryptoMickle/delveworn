import test from 'node:test';
import assert from 'node:assert/strict';
import {travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {restoreSave,resolve,travelProposal,initialWorld,type World} from '../app/living-dungeon/journey/engine';
import {keyDepartureSave,escapeDebtSave,returnGaryKey} from './fixtures/journey-departure';
import {effect as e,proposal as p,loan,rescue} from './fixtures/journey';
import {newSideSave} from '../app/living-dungeon/journey/side-trip';
const loaded=()=>restoreSave(keyDepartureSave())!;
const preview=(w:World,d=1)=>{const before=JSON.stringify(w),feedback=travelFeedback(w,d);assert.equal(JSON.stringify(w),before,'preview cannot change game state');return feedback;};
test('departure announces the actual key breach without spending a turn or changing permission',()=>{
 const w=loaded(),shown=preview(w);assert.equal(shown.blocked,'');assert.deepEqual(shown.brokenPromises,['Return Gary’s key intact before leaving the Watch Room.']);
 const result=resolve(w,travelProposal(w,1),0);assert.equal(result.world.agreements.find(a=>a.condition==='return-key')!.status,'broken');assert.ok(result.changes.includes(`Promise broken: ${shown.brokenPromises[0]}`));assert.equal(result.world.turn,w.turn+1);
});
test('returning the key clears the consequence; borrowing it again brings the obligation back',()=>{
 const kept=resolve(loaded(),returnGaryKey,0).world;assert.deepEqual(preview(kept).brokenPromises,[]);
 const borrowed=resolve(kept,p([e({kind:'move',target:'key',place:'player'})]),0).world;assert.equal(preview(borrowed).brokenPromises.length,1);
});
test('released and gifted loans do not create a false breach; putting the key down or giving it to Milo does not settle it',()=>{
 const w=loaded();
 for(const action of [p([e({kind:'agreement',target:'gary',name:'release',text:w.agreements.find(a=>a.condition==='return-key')!.id})],{risk:'uncertain'}),p([e({kind:'agreement',target:'gary',name:'gift',materials:['key']})],{risk:'uncertain'})])assert.deepEqual(preview(resolve(w,action,0).world).brokenPromises,[]);
 for(const place of ['table','milo'] as const)assert.equal(preview(resolve(w,p([e({kind:'move',target:'key',place})]),0).world).brokenPromises.length,1);
});
test('a safely openable door includes opening and still announces the real obligation',()=>{
 const w=loaded();w.things.find(t=>t.id==='door')!.tags=w.things.find(t=>t.id==='door')!.tags.filter(t=>t!=='open');
 assert.equal(preview(w).blocked,'');assert.equal(preview(w).opensDoor,true);assert.equal(preview(w).brokenPromises.length,1);assert.match(preview(w,3).blocked,/connected/);
});
test('Kevin’s return obligation becomes due at escape, not on backtracking from Echo',()=>{
 const w=restoreSave(escapeDebtSave())!;assert.deepEqual(preview(w,2).brokenPromises,[]);assert.deepEqual(preview(w,4).brokenPromises,['Return Kevin’s spare hammer intact to Quartermaster Kevin before escaping.']);
 assert.equal(resolve(w,travelProposal(w,4),0).world.living!.debts.find(d=>d.item==='hammer')!.status,'broken');
});
test('optional hatch and onward ramp each retain their own reason',()=>{
 const w=restoreSave(newSideSave())!;assert.match(preview(w,2).blocked,/collapsed|ramp/i);assert.match(preview(w,5).blocked,/supply hatch/);
});
test('the read-only consequence also follows the unchanged original journey rules',()=>{
 let w=resolve(initialWorld('legacy-departure'),loan,0).world;w=resolve(w,{...rescue,effects:rescue.effects.filter(e=>e.target!=='key')},0).world;
 assert.equal(preview(w).brokenPromises.length,1);assert.equal(resolve(w,travelProposal(w,1),0).world.agreements.find(a=>a.condition==='return-key')!.status,'broken');
});
