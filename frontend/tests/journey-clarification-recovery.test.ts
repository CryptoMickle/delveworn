import test from 'node:test';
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
