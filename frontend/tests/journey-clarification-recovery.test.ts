import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import {hasReversedKeyPromise} from '../app/living-dungeon/journey/dialogue';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newExpandedSave} from '../app/living-dungeon/journey/side-trip';
import {validProposal,restoreSave,resolve,checkProposal} from '../app/living-dungeon/journey/engine';
import {effect as e,proposal as p} from './fixtures/journey';
const env={LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'};
const counteroffer=p([e({target:'player',text:'What would you want in exchange for freeing Milo? I am asking about your terms, not accepting a deal yet.'}),e({target:'gary',text:'Borrow my key, free the gnome, and return the key before you leave this room. Give me your word not to bind me, and I’ll let you use the gate.'})],{garyDecision:'counteroffer',risk:'uncertain',understanding:'You ask Gary’s terms without accepting any deal.'});
const impossible=p([e({kind:'tag',target:'milo',tag:'bound',enabled:false})],{understanding:'Open Milo’s chain without a key or a tool.',assumption:'The chain opens by hand.'});
const request=(save=newExpandedSave(),text='Free Milo by opening his chain with my bare hands.')=>new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text,requestId:'clarification-recovery-test'})});

test('a blocked interpretation returns a usable clarification with no effects, consent or cost',async()=>{
 journeyAiInternals.clearCache();let calls=0;const save=newExpandedSave(),before=JSON.stringify(save);
 const options={env,authorize:async()=> 'allowed' as const,fetchImpl:async()=>{calls++;return Response.json({status:'completed',output_text:JSON.stringify(impossible)});}};
 for(let i=0;i<2;i++){
  const b=await(await handleJourney(request(save),options)).json();
  assert.equal(b.source,'ai');assert.equal(b.proposal?.status,'clarify');assert.equal(validProposal(b.proposal),true);
  assert.match(b.proposal.reason,/chain.*key/);assert.equal(b.proposal.assumption,'');assert.deepEqual(b.proposal.effects,[]);assert.deepEqual(b.proposal.agreements,[]);assert.equal(b.proposal.garyDecision,'none');
  assert.equal(checkProposal(restoreSave(save)!,b.proposal).ok,false);assert.equal(b.failureCode,undefined);
 }
 assert.equal(calls,4,'blocked drafts are not cached');assert.equal(JSON.stringify(save),before);
});

test('asking Gary for his terms always delivers his answer without silently accepting them',async()=>{
 journeyAiInternals.clearCache();const save=newExpandedSave(),old=JSON.stringify(counteroffer);
 const b=await(await handleJourney(request(save,"Ask Gary about his terms without accepting a deal."),{env,authorize:async()=> 'allowed',fetchImpl:async()=>Response.json({status:'completed',output_text:JSON.stringify(counteroffer)})})).json();
 assert.equal(b.proposal.risk,'safe');assert.equal(b.proposal.garyDecision,'counteroffer');assert.deepEqual(b.proposal.effects,counteroffer.effects);
 const result=resolve(restoreSave(save)!,b.proposal,99);assert.equal(result.success,true);assert.equal(result.world.turn,1);assert.equal(result.world.garyPermission,false);assert.deepEqual(result.world.agreements,[]);assert.equal(result.world.alert,0);
 assert.equal(result.world.things.find(t=>t.id==='key')!.place,'gary');assert.ok(result.world.things.find(t=>t.id==='milo')!.tags.includes('bound'));assert.ok(!result.world.things.find(t=>t.id==='door')!.tags.includes('open'));
 assert.ok(result.changes.some(t=>t.includes('Borrow my key')));assert.equal(JSON.stringify(counteroffer),old);
 // Historical counteroffers retain their original chance; only new AI replies change.
 assert.equal(resolve(restoreSave(save)!,counteroffer,99).success,false);
});

test('actual accepted deals keep their uncertain risk and can still be refused',async()=>{
 journeyAiInternals.clearCache();const save=newExpandedSave(),deal=p([e({target:'gary',text:'Return my key before you leave.'})],{risk:'uncertain',garyDecision:'accepts-deal',agreements:['return-key']});
 const b=await(await handleJourney(request(save,"I promise to return Gary’s key before leaving."),{env,authorize:async()=> 'allowed',fetchImpl:async()=>Response.json({status:'completed',output_text:JSON.stringify(deal)})})).json();
 assert.deepEqual(b.proposal,deal);assert.equal(resolve(restoreSave(save)!,b.proposal,99).success,false);
});

const reversed=p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'move',target:'key',place:'player'}),e({target:'gary',text:'Take the cheese. I promise to return your key before I leave this room.'})],{risk:'uncertain',garyDecision:'accepts-deal',agreements:['return-key']});
const corrected={...reversed,effects:[...reversed.effects.slice(0,2),e({target:'gary',text:'Take my key. Remember your promise to return it before you leave.'})]};
test('Gary cannot speak the player’s key promise; one rewrite changes only his words',async()=>{
 journeyAiInternals.clearCache();let calls=0;const save=newExpandedSave(),before=JSON.stringify(save);
 const b=await(await handleJourney(request(save,'I accept those terms. Lend me the key so I can free Milo.'),{env,authorize:async()=> 'allowed',fetchImpl:async(_url,init)=>{
  calls++;if(calls===2)assert.match(providerInstructionsText(JSON.parse(String(init!.body))),/promise spoken by the wrong person/);
  return Response.json({status:'completed',output_text:JSON.stringify(calls===1?reversed:corrected)});
 }})).json();
 assert.equal(calls,2);assert.deepEqual(b.proposal,corrected);assert.equal(JSON.stringify(save),before);
 const old=resolve(restoreSave(save)!,reversed,0).world,next=resolve(restoreSave(save)!,b.proposal,0).world;
 assert.deepEqual(next.things,old.things);assert.deepEqual(next.agreements,old.agreements);assert.equal(next.turn,old.turn);assert.equal(next.garyPermission,old.garyPermission);
});
test('an unrepaired or mechanically changed speaker rewrite cannot create an agreement',async()=>{
 for(const second of [reversed,{...corrected,risk:'safe' as const}]){
  journeyAiInternals.clearCache();let calls=0;
  for(let i=0;i<2;i++){
   const b=await(await handleJourney(request(),{env,authorize:async()=> 'allowed',fetchImpl:async()=>Response.json({status:'completed',output_text:JSON.stringify(++calls%2?reversed:second)})})).json();
   assert.equal(b.proposal,null);assert.deepEqual(b.validationIssues,['speaker-role']);
  }
  assert.equal(calls,4);
 }
});
test('speaker guard keeps player promises and genuine quoted instructions',()=>{
 assert.equal(hasReversedKeyPromise(reversed),true);assert.equal(hasReversedKeyPromise(corrected),false);
 assert.equal(hasReversedKeyPromise({...reversed,effects:[e({target:'player',text:'I promise to return your key.'})]}),false);
 assert.equal(hasReversedKeyPromise({...reversed,effects:[e({target:'gary',text:'You can say: I promise to return your key.'})]}),false);
 assert.equal(hasReversedKeyPromise({...reversed,effects:[e({target:'gary',text:'I’ll bring your key back before I leave.'})]}),true);
 assert.equal(hasReversedKeyPromise({...reversed,agreements:['no-fire']}),false);
});

const overextended={...corrected,effects:[...corrected.effects,e({kind:'tag',target:'milo',tag:'bound',enabled:false}),e({kind:'tag',target:'door',tag:'open',enabled:true})]};
test('borrowing a key for a later rescue repairs the loan without performing that rescue',async()=>{
 for(const text of ['I accept those terms. Lend me the key so I can free Milo.','Gary, could you lend me your key?','Borrow the key so we can rescue Milo.']){
  journeyAiInternals.clearCache();let calls=0;const save=newExpandedSave(),before=JSON.stringify(save);
  const b=await(await handleJourney(request(save,text),{env,authorize:async()=> 'allowed',fetchImpl:async(_url,init)=>{
   calls++;assert.match(providerInstructionsText(JSON.parse(String(init!.body))),/This request asks only to borrow the key/);
   return Response.json({status:'completed',output_text:JSON.stringify(calls===1?overextended:corrected)});
  }})).json();
  assert.equal(calls,2);assert.deepEqual(b.proposal,corrected);assert.equal(JSON.stringify(save),before);
  const world=resolve(restoreSave(save)!,b.proposal,0).world;
  assert.equal(world.things.find(t=>t.id==='key')!.place,'player');assert.ok(world.things.find(t=>t.id==='milo')!.tags.includes('bound'));assert.ok(!world.things.find(t=>t.id==='door')!.tags.includes('open'));
 }
});
test('a repeated loan overreach becomes an empty clarification, not a silently shortened action',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const b=await(await handleJourney(request(newExpandedSave(),'Lend me the key so I can free Milo.'),{env,authorize:async()=> 'allowed',fetchImpl:async()=>{calls++;return Response.json({status:'completed',output_text:JSON.stringify(overextended)});}})).json();
 assert.equal(calls,2);assert.equal(b.proposal.status,'clarify');assert.match(b.proposal.reason,/separate request/);assert.deepEqual(b.proposal.effects,[]);assert.deepEqual(b.proposal.agreements,[]);
});
test('an explicit compound rescue still executes, and historical loan proposals retain their outcome',async()=>{
 journeyAiInternals.clearCache();let calls=0;const save=newExpandedSave();
 const explicit={...overextended,effects:overextended.effects.map(effect=>effect.kind==='tag'&&effect.target==='milo'?e({kind:'unshackle',target:'milo',materials:['key']}):effect)};
 const b=await(await handleJourney(request(save,'Borrow the key, then free Milo and open the gate.'),{env,authorize:async()=> 'allowed',fetchImpl:async()=>{calls++;return Response.json({status:'completed',output_text:JSON.stringify(explicit)});}})).json();
 assert.equal(calls,1);assert.deepEqual(b.proposal,explicit);
 const world=resolve(restoreSave(save)!,b.proposal,0).world, historical=resolve(restoreSave(save)!,overextended,0).world;
 assert.deepEqual(world.things,historical.things);assert.deepEqual(world.agreements,historical.agreements);assert.equal(world.turn,historical.turn);
 assert.ok(!world.things.find(t=>t.id==='milo')!.tags.includes('bound'));assert.ok(world.things.find(t=>t.id==='door')!.tags.includes('open'));
});
