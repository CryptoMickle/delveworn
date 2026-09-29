import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newLivingSave,restoreSave,resolve} from '../app/living-dungeon/journey/engine';
import {visibleOutcome} from '../app/living-dungeon/journey/outcome-summary';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {interruptedGatePlan} from './fixtures/interrupted-plan';
import {effect,proposal} from './fixtures/journey';
import {craftSave,buildLure} from './fixtures/craft-sequence';
const initial=()=>restoreSave(newLivingSave())!;
test('the visible receipt leads with the actual closed gate, not its earlier opening',()=>{
 const out=resolve(initial(),interruptedGatePlan,0),lines=['The plan was interrupted.',...out.changes];
 assert.match(visibleOutcome(out.world,lines),/^Plan stopped\. Gary closed the gate again\./);
 assert.doesNotMatch(visibleOutcome(out.world,lines),/now open/);
});
test('opening again after the guard closes the gate shows the latest state',()=>{
 const plan=proposal([...interruptedGatePlan.effects.slice(0,2),effect({kind:'tag',target:'door',tag:'open',enabled:true})],{risk:'bold'});
 const out=resolve(initial(),plan,0);assert.equal(out.success,true);
 assert.ok(out.world.things.find(t=>t.id==='door')!.tags.includes('open'));
 assert.equal(visibleOutcome(out.world,['It worked.',...out.changes]),'Exit gate is now open.');
});
test('the quick receipt shows the answer while speech still preserves question then answer',()=>{
 const lines=['You talked.','You: “Gary, what do you want in exchange for freeing Milo?”','Gary: “Bring me cheese and return my key.”'];
 const before=JSON.stringify(lines);
 assert.equal(visibleOutcome(initial(),lines),lines[2]);
 assert.equal(spokenOutcome(lines),'Gary, what do you want in exchange for freeing Milo? Bring me cheese and return my key.');
 assert.equal(JSON.stringify(lines),before);
});
for(const roll of [50,20])test(`a stopped construction prioritises the real surviving object at roll ${roll}`,()=>{
 const out=resolve(restoreSave(craftSave())!,buildLure(),roll),summary=visibleOutcome(out.world,['The plan was interrupted.',...out.changes]);
 assert.match(summary,/^Plan stopped\. Bell lure remains/);assert.doesNotMatch(summary,/rings|sounds remotely/);
});
test('defeat overrides earlier successes and quoted claims do not change the gate summary',()=>{
 assert.equal(visibleOutcome(initial(),['It worked.','Exit gate: now open.','You fall. This journey is over.']),'You fall. This journey is over.');
 const lines=['You talked.','Gary: “The gate is open if you ask me.”'];
 assert.equal(visibleOutcome(initial(),lines),lines[1]);
 assert.equal(visibleOutcome(initial(),['Tilly replies.','Tilly: “Try asking Gary first.”']),'Try asking Gary first.');
});
