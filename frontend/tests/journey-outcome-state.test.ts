import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/creative-materials-live.json';
import {restoreSave,resolve,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {visibleOutcome} from '../app/living-dungeon/journey/outcome-summary';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
import {effect,proposal} from './fixtures/journey';

const replay=(index:number)=>{
 const record=captured.records[index],before=restoreSave(record.save as unknown as Save)!;
 const plan=record.reply.proposal as Proposal,result=resolve(before,plan,0);
 return {before,plan,result,lines:['It worked.',...result.changes]};
};

test('the six captured AB outcomes explain the final state and material cost without changing the saved journey',()=>{
 const expected=[
  [/The lift has water power\./,/Coil of spare cord holds the sluice open; it stays in the waterworks\./],
  [/The lift has water power\./,/Loose bracing spar holds the sluice open/,/Coil of spare cord is back in your satchel\./],
  [/Cinder paw is in your satchel\./,/protects your hands at the Heart’s hot controls\./,/Spare iron blank and Insulating cloth were used to make Cinder paw\./],
  [/The forge is cracked\./,/Forge patch plate is back in your satchel\./],
  [/The machinery is stopped and can be restarted\./,/Emergency escape routes are open\./],
  [/The machinery is running\./,/Emergency escape routes are open\./],
 ];
 for(const [index,patterns] of expected.entries()) {
  const {result,lines}=replay(index),unchanged=JSON.stringify({world:result.world,lines,save:captured.records[index].save});
  for(const summary of [visibleOutcome(result.world,lines),spokenOutcome(lines,result.world)]) {
   for(const pattern of patterns)assert.match(summary,pattern,`AB ${index}: ${summary}`);
   assert.doesNotMatch(summary,/Redirecting the sluice will send power|lift power stops|You collect|You: “/);
   if(index===5)assert.doesNotMatch(summary,/machinery is stopped/);
  }
  assert.equal(JSON.stringify({world:result.world,lines,save:captured.records[index].save}),unchanged);
 }
});

test('a later restart and route closure replace earlier successes in the same committed plan',()=>{
 const {before,plan}=replay(4);
 const reversed:Proposal={...plan,effects:[...plan.effects,effect({kind:'tag',target:'heart-governor',tag:'open',enabled:true}),effect({kind:'tag',target:'heart-manifold',tag:'open',enabled:false})]};
 const result=resolve(before,reversed,0),lines=['It worked.',...result.changes];
 assert.equal(result.success,true);
 for(const summary of [visibleOutcome(result.world,lines),spokenOutcome(lines,result.world)]) {
  assert.match(summary,/The machinery is running\./);
  assert.match(summary,/Emergency escape routes are closed\./);
  assert.doesNotMatch(summary,/machinery (?:is |was )?stop|routes are open|manifold turns/);
 }
});

test('a failed later pump step leads with interruption instead of promising power',()=>{
 const {before,plan}=replay(0),result=resolve(before,{...plan,risk:'uncertain'},50);
 assert.equal(result.success,false);
 const lines=['The plan was interrupted.',...result.changes];
 assert.match(visibleOutcome(result.world,lines),/^The plan was interrupted\./);
 assert.match(spokenOutcome(lines,result.world),/^The plan was interrupted\./);
 assert.doesNotMatch(visibleOutcome(result.world,lines),/The lift has water power/);
 assert.doesNotMatch(spokenOutcome(lines,result.world),/The lift has water power/);
});

test('loss and injury remain more important than a machine success',()=>{
 const {result,lines}=replay(0);
 const hurt=[...lines,'Gary hits back for 3 damage. Your health: 24 → 21/24.'];
 assert.match(visibleOutcome(result.world,hurt),/^Gary hits back for 3 damage\./);
 assert.match(spokenOutcome(hurt,result.world),/Your health is now 21 out of 24\./);
 for(const ended of ['You fall. This journey is over.','Milo has fallen. You can no longer bring him out; this journey is over.']) {
  assert.equal(visibleOutcome(result.world,[...hurt,ended]),ended);
  assert.equal(spokenOutcome([...hurt,ended],result.world),ended);
 }
});

test('later damage to a named invention does not leave its earlier protection claim in the short receipt',()=>{
 const {result:made,lines}=replay(2),item=made.world.things.find(thing=>thing.name==='Cinder paw')!;
 const broken=resolve(made.world,proposal([effect({kind:'tag',target:item.id,tag:'broken',enabled:true})]),0);
 const combined=[...lines,...broken.changes];
 assert.equal(broken.success,true);
 for(const summary of [visibleOutcome(broken.world,combined),spokenOutcome(combined,broken.world)]) {
  assert.match(summary,/Cinder paw is broken and cannot be used\./);
  assert.doesNotMatch(summary,/It protects your hands/);
 }
});

test('machine words inside dialogue remain speech, and real exchanges keep their chronological order',()=>{
 const {result}=replay(0),lines=['You talked.','You: “Is the pump working?”','Milo: “The pump works. I think we can keep going.”','You: “Then let us inspect it.”','Milo: “I will come with you.”'];
 const unchanged=JSON.stringify(lines);
 assert.equal(spokenOutcome(lines,result.world),'Is the pump working? The pump works. I think we can keep going. Then let us inspect it. I will come with you.');
 assert.equal(visibleOutcome(result.world,lines),'Milo: “The pump works. I think we can keep going.” Milo: “I will come with you.”');
 assert.equal(JSON.stringify(lines),unchanged);
});
