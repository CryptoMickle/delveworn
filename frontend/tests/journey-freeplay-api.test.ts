import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newExpandedSave} from '../app/living-dungeon/journey/side-trip';
import {restoreSave,resolve,type Proposal} from '../app/living-dungeon/journey/engine';
import {effect as e,proposal as p} from './fixtures/journey';
const env={LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-only'};
const split=p([e({kind:'move',target:'cheese',place:'gary'}),e({kind:'move',target:'key',place:'player'})],{risk:'uncertain'});
const trade=p([e({kind:'agreement',target:'gary',name:'trade',materials:['cheese','key']})],{risk:'uncertain'});
const request=()=>new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save:newExpandedSave(),text:'My cheese for his key.',requestId:'freeplay-regression'})});
const reply=(p:Proposal)=>Response.json({status:'completed',output_text:JSON.stringify(p)});
test('a doomed split exchange is repaired before the player gives anything away',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(request(),{env,authorize:async()=> 'allowed',fetchImpl:async(_url,init)=>{
  const payload=JSON.parse(String(init!.body));calls++;
  if(calls===2){assert.match(providerInstructionsText(payload),/REPAIR the interpretation once/);assert.match(providerInstructionsText(payload),/Taking from an unwilling/);}
  assert.match(payload.text.format.schema.properties.status.description,/free advice/);
  return reply(calls===1?split:trade);
 }});
 const b=await response.json();assert.equal(calls,2);assert.deepEqual(b.proposal,trade);assert.equal(resolve(restoreSave(newExpandedSave())!,b.proposal,0).success,true);
 const timing=response.headers.get('Server-Timing')!;for(const metric of ['journey','replay','authorization','context','provider_1','provider_2'])assert.match(timing,new RegExp(`${metric};dur=\\d+`));
 assert.doesNotMatch(timing,/test-only|cheese|key|gpt|freeplay/);
});
test('a second doomed interpretation is not executed or cached',async()=>{
 journeyAiInternals.clearCache();let calls=0;const req=request(),text=await req.text();const make=()=>new Request(req.url,{method:'POST',headers:req.headers,body:text});
 const options={env,authorize:async()=> 'allowed' as const,fetchImpl:async()=>{calls++;return reply(split);}};
 for(let i=0;i<2;i++){const r=await(await handleJourney(make(),options)).json();assert.equal(r.proposal.status,"clarify");assert.deepEqual(r.proposal.effects,[]);assert.match(r.proposal.reason,/Taking from an unwilling/);}
 assert.equal(calls,4);
});
test('actual advice stays free, is saved as an answer, and a cache hit has no provider timing',async()=>{
 journeyAiInternals.clearCache();let calls=0;const s=newExpandedSave(),advice=p([e({kind:'reflect',target:'player',text:'Offer your cheese for Gary’s key; he may refuse, and the gate is a separate matter.'})]);
 const make=()=>new Request(request().url,{method:'POST',headers:request().headers,body:JSON.stringify({save:s,text:'Suggest one deal. Just explain.',requestId:'free-advice-test'})});
 const options={env,authorize:async()=> 'allowed' as const,fetchImpl:async()=>{calls++;return reply(advice);}};
 const first=await handleJourney(make(),options);assert.deepEqual((await first.json()).proposal,advice);
 assert.equal(resolve(restoreSave(s)!,advice,0).world.turn,0);const second=await handleJourney(make(),options);assert.equal(calls,1);assert.doesNotMatch(second.headers.get('Server-Timing')!,/provider_/);
});

const npcReply=p([e({target:'player',text:'Why are you guarding Milo?'}),e({target:'gary',text:'I told you: orders. I must keep watch here.'})]);
const recalled=p([e({kind:'reflect',target:'player',text:'Gary said he is following orders.'})]);
function followupRequest(text:string){
 const save=newExpandedSave();save.entries.push({proposal:npcReply,roll:0});
 return new Request(request().url,{method:'POST',headers:request().headers,body:JSON.stringify({save,text,requestId:'addressed-question'})});
}
for(const text of ['Ask Gary why he is guarding Milo.','Please ask Gary whether he is guarding Milo.'])test(`a repeated addressed question stays a fresh NPC conversation: ${text}`,async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const r=await handleJourney(followupRequest(text),{env,authorize:async()=> 'allowed',fetchImpl:async(_url,init)=>{
  const body=JSON.parse(String(init!.body)),context=JSON.parse(providerInputText(body));calls++;
  assert.equal(context.world.turn,1);
  assert.ok(!body.text.format.schema.properties.effects.items.properties.kind.enum.includes('reflect'));
  if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once: You asked to speak to Gary/);
  return reply(calls===1?recalled:npcReply);
 }});
 const b=await r.json();assert.equal(calls,2);assert.deepEqual(b.proposal,npcReply);
 const save=newExpandedSave();save.entries.push({proposal:npcReply,roll:0},{proposal:b.proposal,roll:0});assert.equal(restoreSave(save)!.turn,2);
});
test('a repeated wrong reply is rejected without caching or inventing NPC dialogue',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 for(let i=0;i<2;i++){
  const b=await(await handleJourney(followupRequest('Ask Gary why he is guarding Milo.'),{env,authorize:async()=> 'allowed',fetchImpl:async()=>{calls++;return reply(recalled);}})).json();
  assert.equal(b.proposal.status,"clarify");assert.deepEqual(b.proposal.effects,[]);assert.match(b.proposal.reason,/only recalled an earlier answer/);
 }
 assert.equal(calls,4);
});
for(const text of ['What did Gary say?','Why is Gary guarding Milo?','Should I ask Gary why he is guarding Milo?','Ask Gary why he is guarding Milo, but just explain to me first.','Ask Gary why he is guarding Milo. Actually just remind me.','Ask Kevin why he guards the stores.'])test(`advice, revisions and absent NPCs are not forced into conversation: ${text}`,async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const b=await(await handleJourney(followupRequest(text),{env,authorize:async()=> 'allowed',fetchImpl:async()=>{calls++;return reply(recalled);}})).json();
 assert.equal(calls,1);assert.deepEqual(b.proposal,recalled);
});
