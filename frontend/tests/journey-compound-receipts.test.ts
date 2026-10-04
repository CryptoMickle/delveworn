import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,newLivingSave,type Resolution} from '../app/living-dungeon/journey/engine';
import {committedOutcomeLines} from '../app/living-dungeon/journey/outcome-lines';
import {visibleOutcome} from '../app/living-dungeon/journey/outcome-summary';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {effect,proposal,fixture} from './fixtures/journey';

const refusal = 'I note the food and the vow, but neither changes my duty. The onward door remains closed.';

test('a real transfer followed by refused passage reports each part without calling the idea a success',()=>{
 const before=restoreSave(fixture(2))!,action=proposal([
  effect({kind:'move',target:'cheese',place:'milo'}),
  effect({target:'witness',text:refusal}),
 ],{understanding:'Give Milo my food and ask the Witness for passage.'});
 const result=resolve(before,action,0),snapshot=JSON.stringify({before,action,result});
 assert.equal(result.success,true,'the effects ran, not proof that the passage request succeeded');
 assert.equal(result.world.things.find(t=>t.id==='cheese')!.place,'milo');
 assert.ok(!result.world.things.find(t=>t.id==='archive-door')!.tags.includes('open'));
 const lines=committedOutcomeLines(before,action,result);
 assert.doesNotMatch(lines.join(' '),/It worked|goal achieved|refused/i);
 for(const text of [visibleOutcome(result.world,lines),spokenOutcome(lines,result.world)]) {
  assert.match(text,/Wrapped cheese is now with Milo/);
  assert.ok(text.includes(refusal),text);
  assert.doesNotMatch(text,/It worked|goal achieved/);
 }
 assert.equal(JSON.stringify({before,action,result}),snapshot);
});

test('a later reaction cannot crowd the actual NPC answer out of a mixed compact reply',()=>{
 const world=restoreSave(fixture(2))!;
 const lines=['It worked.','Wrapped cheese → milo.',`The Witness: “${refusal}”`,'Milo watches the table. '.repeat(12)];
 for(const text of [visibleOutcome(world,lines),spokenOutcome(lines,world)]) {
  assert.match(text,/Wrapped cheese is now with Milo/);
  assert.ok(text.includes(refusal),text);
  assert.doesNotMatch(text,/It worked/);
 }
 assert.ok(spokenOutcome(lines,world).length<300);
});

test('successful physical actions state the committed result without inferring an unrecorded goal',()=>{
 const before=restoreSave(newLivingSave())!,action=proposal([effect({kind:'move',target:'bell',place:'player'})]);
 const result=resolve(before,action,0),lines=committedOutcomeLines(before,action,result);
 assert.equal(result.success,true);
 assert.deepEqual(lines,result.changes);
 assert.notEqual(lines,result.changes,'presentation cannot mutate the engine receipt');
 assert.match(spokenOutcome(lines,result.world),/Brass bell is now in your satchel/);
});

test('a conversation can succeed as an exchange without granting what was asked for',()=>{
 const before=restoreSave(fixture(2))!,action=proposal([effect({target:'witness',text:refusal})]);
 const result=resolve(before,action,0),lines=committedOutcomeLines(before,action,result);
 assert.equal(lines[0],'You talked.');
 assert.equal(spokenOutcome(lines,result.world),refusal);
 assert.match(visibleOutcome(result.world,lines),/Witness: “I note the food/);
});

test('partial execution and defeat remain explicit and outrank an NPC reply',()=>{
 const before=restoreSave(newLivingSave())!,action=proposal([effect({kind:'move',target:'bell',place:'player'})]);
 const result:Resolution={world:before,success:false,changes:['Brass bell → your satchel.','The remaining plan stops: The gate is closed.','Gary: “Try again.”']};
 const lines=committedOutcomeLines(before,action,result);
 assert.equal(lines[0],'The plan was interrupted.');
 assert.match(visibleOutcome(before,lines),/^Plan stopped\. The gate is closed\./);
 assert.match(spokenOutcome(lines,before),/remaining plan stops/);
 const fallen=[...lines,'You fall. This journey is over.'];
 assert.equal(visibleOutcome(before,fallen),'You fall. This journey is over.');
 assert.equal(spokenOutcome(fallen,before),'You fall. This journey is over.');
});

test('speech removes legacy success labels too and preserves actual dialogue order',()=>{
 const lines=['It worked.','You: “Milo, take the cheese.”','Wrapped cheese → milo.','Milo: “Thank you.”','You: “Will you let us pass?”','The Witness: “No. I have not granted passage.”'];
 const text=spokenOutcome(lines);
 assert.doesNotMatch(text,/It worked|You:|The Witness:/);
 assert.ok(text.indexOf('cheese is now with Milo')<text.indexOf('Thank you.'));
 assert.ok(text.indexOf('Thank you.')<text.indexOf('No. I have not granted passage.'));
});


test('projected final ownership never replaces the NPC answer with only an inventory fact',()=>{
 const before=restoreSave(fixture())!,action=proposal([
  effect({kind:'move',target:'key',place:'player'}),
  effect({kind:'move',target:'key',place:'gary'}),
  effect({target:'gary',text:'I have my key back. I still will not do that for you.'}),
 ]);
 const result=resolve(before,action,0),lines=committedOutcomeLines(before,action,result);
 assert.equal(result.success,true);
 for(const text of [visibleOutcome(result.world,lines),spokenOutcome(lines,result.world)]) {
  assert.match(text,/Gary has the Iron key/);
  assert.match(text,/I still will not do that for you/);
  assert.doesNotMatch(text,/key is now in your satchel|It worked/);
 }
});


const longRefusal='Your kindness to Milo is something I can put in my record. You gave him food where I could see it, and you have explained why you want to reach the pens. I still have to decide whether I can stand behind letting you past. You may not pass.';

test('a later NPC thank-you cannot displace a preceding refusal when both fit',()=>{
 const lines=['Wrapped cheese → milo.','The Witness: “I saw the gift. I still will not open the door.”','Milo: “Thank you. I was starving.”'];
 const speech=spokenOutcome(lines);
 assert.match(speech,/Wrapped cheese is now with Milo/);
 assert.match(speech,/I still will not open the door/);
 assert.match(speech,/Thank you. I was starving/);
 assert.ok(speech.indexOf('will not open')<speech.indexOf('Thank you'));
});

test('a bounded summary defers all NPC replies rather than speaking only the later gratitude',()=>{
 const lines=['Wrapped cheese → milo.','The Witness: “I can record your claim, but I did not see the repairs, and giving him food does not tell me what you intend to do beyond my post. I will not open the door.”','Milo: “I was starving. '+ 'Thank you for thinking of me. '.repeat(5)+'”'];
 const speech=spokenOutcome(lines);
 assert.match(speech,/Wrapped cheese is now with Milo/);
 assert.match(speech,/Read the full exchange for the replies/);
 assert.doesNotMatch(speech,/I was starving|Thank you|I can record/);
 assert.ok(speech.length<=260);
});

test('a valid long reply ending in refusal is never clipped into apparent permission',()=>{
 assert.ok(longRefusal.length<=240);
 const speech=spokenOutcome(['Wrapped cheese → milo.',`The Witness: “${longRefusal}”`]);
 assert.match(speech,/Wrapped cheese is now with Milo/);
 assert.match(speech,/Read the full reply for the answer/);
 assert.doesNotMatch(speech,/Your kindness|letting you past|It worked/);
 assert.ok(speech.length<=260);
 // Without the transfer, the complete reply fits and must remain intact.
 assert.equal(spokenOutcome([`The Witness: “${longRefusal}”`]),longRefusal);
});

test('dialogue-only overflow and an urgent outcome also keep the NPC exchange indivisible',()=>{
 const lines=[`The Witness: “${longRefusal}”`,'Milo: “Thank you for thinking of me. I was starving.”'];
 const talk=spokenOutcome(['You talked.',...lines]);
 assert.equal(talk,'Read the full exchange for the replies.');
 const injury=spokenOutcome(['Gary hits back for 3 damage. Your health: 24 → 21/24.',...lines]);
 assert.match(injury,/Your health is now 21 out of 24/);
 assert.match(injury,/Read the full exchange for the replies/);
 assert.doesNotMatch(injury,/Thank you|Your kindness/);
 assert.ok(injury.length<=260);
});


test('a dialogue-only receipt keeps a refusal before another person replies',()=>{
 const world=restoreSave(newLivingSave())!;
 const lines=['You talked.','You: “Gary, will you open the door?”','Gary: “I will not open the door.”','Milo: “Thank you for asking.”'];
 const before=JSON.stringify({world,lines}),receipt=visibleOutcome(world,lines);
 assert.equal(receipt,'Gary: “I will not open the door.” Milo: “Thank you for asking.”');
 assert.doesNotMatch(receipt,/You:/);
 assert.equal(visibleOutcome(world,['Tilly replies.','Tilly: “Gary has not agreed yet.”']),'Gary has not agreed yet.');
 assert.equal(JSON.stringify({world,lines}),before);
});
