import { providerInputText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney, journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newHeartSave} from '../app/living-dungeon/journey/side-trip';
import {restoreSave, type Save} from '../app/living-dungeon/journey/engine';
import {createLivingDungeonAiDecisionAuthorizer, LIVING_DUNGEON_CHANNEL_LIMITS} from '../app/living-dungeon/ai-rate-limit.server';
import {MemoryLeaderboardStore} from '../app/leaderboard/store';
import {proposal, effect, wait} from './fixtures/journey';

// Finite, local load probes. All providers and rate stores are synthetic; these
// establish isolation/admission behavior, not production throughput or latency.
const env = {LIVING_DUNGEON_AI_ENABLED:'true', OPENAI_API_KEY:'test-only'};
const endpoint = 'https://delveworn.app/api/living-dungeon/journey';
const makeSave = (id:string) => ({...newHeartSave(),runId:`plan-reliability-${id}`});
function request(save:Save, id:string, signal?:AbortSignal) {
  return new Request(endpoint,{method:'POST',signal,headers:{origin:'https://delveworn.app','content-type':'application/json','x-vercel-forwarded-for':'203.0.113.81'},body:JSON.stringify({save,text:'Wait one turn.',requestId:`plan-request-${id}`})});
}
const providerReply = (understanding='Wait one turn.') => Response.json({status:'completed',output_text:JSON.stringify({...wait,understanding})});
function deferred<T>() {
  let resolve!:(value:T)=>void;
  const promise = new Promise<T>(done => {resolve=done;});
  return {promise,resolve};
}

test('a concurrent twelve-request burst admits exactly the existing six idea requests and keeps all worlds unchanged',async()=>{
  journeyAiInternals.clearCache();
  const store = new MemoryLeaderboardStore();
  const authorize = createLivingDungeonAiDecisionAuthorizer({NODE_ENV:'production'},{store,secret:'local-plan-probe-'.repeat(3),globalScope:'ideas',...LIVING_DUNGEON_CHANNEL_LIMITS.ideas});
  const release = deferred<void>(), sixStarted = deferred<void>();
  let providers=0,active=0,peak=0;
  const saves=Array.from({length:12},(_,i)=>makeSave(`burst-${i}`));
  const before=saves.map(save=>JSON.stringify(save));
  const options={env,authorize,timeoutMs:5000,fetchImpl:async()=>{
    providers++; active++; peak=Math.max(peak,active);
    if(providers===LIVING_DUNGEON_CHANNEL_LIMITS.ideas.addressLimit)sixStarted.resolve();
    await release.promise; active--; return providerReply();
  }};
  const pending=saves.map((save,i)=>handleJourney(request(save,`burst-${i}`),options));
  await sixStarted.promise;
  assert.equal(providers,6); assert.equal(peak,6);
  release.resolve();
  const replies=await Promise.all((await Promise.all(pending)).map(response=>response.json()));
  assert.equal(replies.filter(reply=>reply.source==='ai').length,6);
  assert.equal(replies.filter(reply=>reply.source==='unavailable').length,6);
  assert.equal(providers,6); assert.equal(active,0);
  for(let i=0;i<replies.length;i++){
    const reply=replies[i];
    assert.equal(reply.requestId,`plan-request-burst-${i}`);
    assert.equal(reply.runId,saves[i].runId); assert.equal(reply.revision,0);
    if(reply.source==='unavailable'){
      assert.equal(reply.proposal,null); assert.match(reply.message,/minute; nothing has changed/);
    }
    assert.equal(JSON.stringify(saves[i]),before[i]); assert.equal(restoreSave(saves[i])!.turn,0);
  }
});

test('simultaneous sessions cannot consume beyond the configured shared idea cap, and media remains separately available',async()=>{
  const store=new MemoryLeaderboardStore({now:()=>0});
  const base={store,secret:'local-plan-capacity-'.repeat(3)};
  const ideas=createLivingDungeonAiDecisionAuthorizer({NODE_ENV:'production'},{...base,globalScope:'ideas',...LIVING_DUNGEON_CHANNEL_LIMITS.ideas});
  const asks=Array.from({length:312},(_,i)=>new Request(endpoint,{headers:{'x-vercel-forwarded-for':`198.51.${Math.floor(i/250)}.${i%250+1}`}}));
  const outcomes=await Promise.all(asks.map(req=>ideas(req)));
  assert.equal(outcomes.filter(outcome=>outcome.status==='allowed').length,300);
  assert.equal(outcomes.filter(outcome=>outcome.status==='limited'&&outcome.limit==='capacity').length,12);
  assert.equal(outcomes.filter(outcome=>outcome.limit==='address').length,0);
  for(const scope of ['speech','transcription'] as const){
    const authorize=createLivingDungeonAiDecisionAuthorizer({NODE_ENV:'production'},{...base,addressScope:scope,globalScope:scope,...LIVING_DUNGEON_CHANNEL_LIMITS[scope]});
    assert.deepEqual(await authorize(asks[0]),{status:'allowed'});
  }
});

test('cancelling one of two simultaneous interpretations closes its late body without corrupting the other reply or cache',async()=>{
  journeyAiInternals.clearCache();
  const first=makeSave('cancelled'),second=makeSave('survives');
  const controller=new AbortController(),bothStarted=deferred<void>();
  const held=new Map<string,ReturnType<typeof deferred<Response>>>();
  let providers=0,lateClosed=false;
  const options={env,authorize:async()=> 'allowed' as const,timeoutMs:5000,fetchImpl:async(_url:Parameters<typeof fetch>[0],init?:RequestInit)=>{
    providers++;
    if(providers>2)return providerReply('This is the explicit new attempt.');
    const payload=JSON.parse(String(init?.body)),context=JSON.parse(providerInputText(payload));
    const pending=deferred<Response>(); held.set(context.world.runId,pending);
    if(held.size===2)bothStarted.resolve();
    return pending.promise;
  }};
  const cancelled=handleJourney(request(first,'cancelled',controller.signal),options);
  const surviving=handleJourney(request(second,'survives'),options);
  await bothStarted.promise; controller.abort();
  const aborted=await (await cancelled).json();
  assert.equal(aborted.source,'unavailable'); assert.equal(aborted.proposal,null);
  held.get(second.runId)!.resolve(providerReply('The second session is intact.'));
  const completed=await(await surviving).json();
  assert.equal(completed.runId,second.runId); assert.equal(completed.proposal.understanding,'The second session is intact.');
  held.get(first.runId)!.resolve(new Response(new ReadableStream<Uint8Array>({cancel(){lateClosed=true;}})));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(lateClosed,true);
  const retry=await(await handleJourney(request(first,'cancelled-again'),options)).json();
  assert.equal(providers,3); assert.equal(retry.proposal.understanding,'This is the explicit new attempt.');
  const cached=await(await handleJourney(request(second,'survives-again'),options)).json();
  assert.equal(providers,3); assert.equal(cached.requestId,'plan-request-survives-again');
  assert.equal(cached.proposal.understanding,'The second session is intact.');
  assert.equal(restoreSave(first)!.turn,0); assert.equal(restoreSave(second)!.turn,0);
});

test('one malformed interpretation gets its single repair while a concurrent valid session completes independently',async()=>{
  journeyAiInternals.clearCache();
  const saves=[makeSave('repair'),makeSave('valid')],counts=[0,0],bothStarted=deferred<void>();
  const releases=[deferred<Response>(),deferred<Response>()];
  const options={env,authorize:async()=> 'allowed' as const,timeoutMs:5000,fetchImpl:async(_url:Parameters<typeof fetch>[0],init?:RequestInit)=>{
    const body=JSON.parse(String(init?.body));
    const context=JSON.parse(providerInputText(body));
    const index=context.world.runId===saves[0].runId?0:1;
    counts[index]++;
    if(counts[index]===1){if(counts[0]&&counts[1])bothStarted.resolve();return releases[index].promise;}
    return providerReply('The repaired attempt.');
  }};
  const pending=saves.map((save,i)=>handleJourney(request(save,`parallel-repair-${i}`),options));
  await bothStarted.promise;
  releases[1].resolve(providerReply('The independent valid attempt.'));
  const valid=await(await pending[1]).json();
  assert.equal(valid.proposal.understanding,'The independent valid attempt.');assert.deepEqual(counts,[1,1]);
  releases[0].resolve(Response.json({status:'completed',output_text:JSON.stringify(proposal([effect({kind:'wait'})],{effects:[]}))}));
  const repaired=await(await pending[0]).json();
  assert.equal(repaired.source,'ai');assert.equal(repaired.proposal.understanding,'The repaired attempt.');assert.deepEqual(counts,[2,1]);
  assert.equal(restoreSave(saves[0])!.turn,0);assert.equal(restoreSave(saves[1])!.turn,0);
});
