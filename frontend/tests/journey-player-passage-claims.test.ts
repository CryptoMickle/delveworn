import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/player-fixes-live.json';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {hasUnsupportedPassageClaim,repairDialogue} from '../app/living-dungeon/journey/dialogue';
import {restoreSave,resolve,type Proposal,type Save} from '../app/living-dungeon/journey/engine';

const record=captured.records.find(record=>record.id==='food-and-no-harm')!;
const save=record.request.save as Save;
const bad=record.reply.proposal as Proposal;
const changeReply=(text:string):Proposal=>({...bad,effects:bad.effects.map(effect=>effect.kind==='say'&&effect.target==='witness'?{...effect,text}:effect)});
const honest=changeReply('Milo has the food. I closed the unbraced door; I have not agreed to let you pass.');
const provider=(proposal:Proposal)=>Response.json({status:'completed',output_text:JSON.stringify(proposal)});
const options={env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const};
const request=()=>new Request('https://delveworn.app/api/living-dungeon/journey',{
 method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},
 body:JSON.stringify({...record.request,requestId:'post-action-gate-claim-regression'}),
});

test('the captured already-open claim is checked after the food transfer closes the gate',()=>{
 const before=restoreSave(save)!,unchanged=JSON.stringify(save),after=resolve(before,bad,record.roll);
 assert.ok(before.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
 assert.equal(after.success,true);
 assert.equal(after.world.things.find(thing=>thing.id==='cheese')!.place,'milo');
 assert.ok(!after.world.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
 assert.equal(hasUnsupportedPassageClaim(before,bad),true);
 const historical={...save,entries:[...save.entries,{proposal:bad,roll:record.roll}]};
 assert.equal(restoreSave(historical)!.turn,after.world.turn,'validation never rewrites historical saved dialogue');
 assert.equal(JSON.stringify(save),unchanged);
});

test('current-state adverbs do not bypass checked passage facts',()=>{
 const world=restoreSave(save)!;
 for(const adverb of ['now','already','still','currently']) {
  assert.equal(hasUnsupportedPassageClaim(world,changeReply(`The onward door is ${adverb} open.`)),true,adverb);
 }
 for(const text of [
  'The onward door is not open.',
  'The onward door is already closed.',
  'The onward door is currently not open.',
  'The onward door is already open?',
  'If the onward door is already open, we can discuss what happens next.',
  'Whether the onward door is still open matters to you.',
 ]) assert.equal(hasUnsupportedPassageClaim(world,changeReply(text)),false,text);
});

test('an honest replacement preserves the transfer and closure rather than silently opening the door',()=>{
 const world=restoreSave(save)!,original=resolve(world,bad,record.roll),repaired=resolve(world,honest,record.roll);
 assert.equal(hasUnsupportedPassageClaim(world,honest),false);
 assert.deepEqual(repairDialogue(bad,honest),honest);
 assert.deepEqual(repaired.world.things,original.world.things);
 assert.deepEqual(repaired.world.reports,original.world.reports);
 assert.deepEqual(repaired.world.agreements,original.world.agreements);
 assert.equal(repaired.world.turn,original.world.turn);
});

test('the actual bad reply cannot pass two bounded rewrite attempts',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(request(),{...options,fetchImpl:(async()=>{calls++;return provider(bad);}) as typeof fetch});
 const reply=await response.json();
 assert.equal(calls,2);assert.equal(reply.proposal,null);assert.equal(reply.source,'unavailable');
 assert.deepEqual(reply.validationIssues,['unsupported-passage']);
});

test('the bounded repair sees the closed post-action gate and can change only the NPC reply',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(request(),{...options,fetchImpl:(async(_url:unknown,init:RequestInit)=>{
  calls++;const body=JSON.parse(String(init.body));
  if(calls===2){const context=JSON.parse(providerInputText(body));assert.match(providerInstructionsText(body),/REWRITE ONLY/);assert.equal(context.passageOnSuccess.open,false);assert.deepEqual(context.draft,bad);}
  return provider(calls===1?bad:honest);
 }) as typeof fetch});
 const reply=await response.json();
 assert.equal(calls,2);assert.deepEqual(reply.proposal,honest);assert.equal(reply.source,'ai');
 assert.ok(!resolve(restoreSave(save)!,reply.proposal,record.roll).world.things.find(thing=>thing.id==='archive-door')!.tags.includes('open'));
});
