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
  if(calls===2){assert.match(payload.instructions,/REPAIR the interpretation once/);assert.match(payload.instructions,/Taking from an unwilling/);}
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
 for(let i=0;i<2;i++){const r=await(await handleJourney(make(),options)).json();assert.equal(r.proposal,null);assert.match(r.message,/Taking from an unwilling/);}
 assert.equal(calls,4);
});
test('actual advice stays free, is saved as an answer, and a cache hit has no provider timing',async()=>{
 journeyAiInternals.clearCache();let calls=0;const s=newExpandedSave(),advice=p([e({kind:'reflect',target:'player',text:'Offer your cheese for Gary’s key; he may refuse, and the gate is a separate matter.'})]);
 const make=()=>new Request(request().url,{method:'POST',headers:request().headers,body:JSON.stringify({save:s,text:'Suggest one deal. Just explain.',requestId:'free-advice-test'})});
 const options={env,authorize:async()=> 'allowed' as const,fetchImpl:async()=>{calls++;return reply(advice);}};
 const first=await handleJourney(make(),options);assert.deepEqual((await first.json()).proposal,advice);
 assert.equal(resolve(restoreSave(s)!,advice,0).world.turn,0);const second=await handleJourney(make(),options);assert.equal(calls,1);assert.doesNotMatch(second.headers.get('Server-Timing')!,/provider_/);
});
