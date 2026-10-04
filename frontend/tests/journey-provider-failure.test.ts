import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newExpandedSave} from '../app/living-dungeon/journey/side-trip';
const env={LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test-key-must-not-appear'};
const request=()=>new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save:newExpandedSave(),text:'What can I try?',requestId:'provider-diagnostic'})});
for(const [status,code] of [[429,'rate_limit_exceeded'],[429,'credit_balance_exhausted'],[429,'project_spend_limit_exceeded'],[503,'server_is_overloaded']] as const)test(`provider ${code} stays unavailable, uncached and does not trigger automatic retries`,async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const options={env,authorize:async()=> 'allowed' as const,fetchImpl:async()=>{calls++;return Response.json({error:{code,message:'private provider detail test-key-must-not-appear',type:'private-account-value'}},{status,headers:{'Retry-After':'12.5','x-private':'secret-header'}});}};
 for(let i=0;i<2;i++){
  const req=request(),original=await req.clone().text();const response=await handleJourney(req,options),body=await response.json();
  assert.equal(response.headers.get('X-Journey-Provider-Attempts'),'1');assert.match(response.headers.get('Server-Timing')!,/provider_1;dur=/);
  assert.equal(body.source,'unavailable');assert.equal(body.proposal,null);assert.equal(body.failureCode,'provider');
  assert.deepEqual(body.providerFailure,{status,code,retryAfterSeconds:13});assert.equal(calls,i+1);
  assert.doesNotMatch(JSON.stringify(body),/private|test-key|secret-header/);assert.equal(JSON.parse(original).save.entries.length,0);
 }
});
test('unknown provider text and invalid retry headers cannot escape in diagnostics',async()=>{
 journeyAiInternals.clearCache();
 const body=await(await handleJourney(request(),{env,authorize:async()=> 'allowed',fetchImpl:async()=>Response.json({error:{code:'private-player-words',message:'secret'}},{status:400,headers:{'Retry-After':'private-header'}})})).json();
 assert.deepEqual(body.providerFailure,{status:400,code:'other'});assert.equal(body.proposal,null);assert.doesNotMatch(JSON.stringify(body),/private|secret/);
});
test('an unreadable provider error still reports only its status',async()=>{
 journeyAiInternals.clearCache();
 const body=await(await handleJourney(request(),{env,authorize:async()=> 'allowed',fetchImpl:async()=>new Response('private malformed body',{status:502})})).json();
 assert.deepEqual(body.providerFailure,{status:502,code:'other'});assert.equal(body.proposal,null);assert.doesNotMatch(JSON.stringify(body),/private|malformed/);
});

test('a provider failure during structural repair is classified as provider, not the earlier schema failure',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const body=await(await handleJourney(request(),{env,authorize:async()=> 'allowed',fetchImpl:async()=>++calls===1
  ? Response.json({status:'completed',output_text:JSON.stringify({status:'ready',effects:[]})})
  : Response.json({error:{code:'server_is_overloaded'}},{status:503})})).json();
 assert.equal(calls,2);assert.equal(body.failureCode,'provider');assert.equal(body.proposal,null);
 assert.deepEqual(body.providerFailure,{status:503,code:'server_is_overloaded'});
});
