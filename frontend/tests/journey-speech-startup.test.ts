import test from 'node:test';
import assert from 'node:assert/strict';
import {speak} from '../app/living-dungeon/journey/speech.server';
const env={LIVING_DUNGEON_AI_ENABLED:'true',LIVING_DUNGEON_VOICE_ENABLED:'true',OPENAI_API_KEY:'private-test-key'};
const allowed=async()=>'allowed' as const;
const request=(signal?:AbortSignal)=>new Request('https://delveworn.app/api/living-dungeon/speak',{method:'POST',signal,headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:'Private test reply.',format:'pcm'})});
const pcm=(body:ReadableStream<Uint8Array>|Uint8Array<ArrayBuffer>=new Uint8Array([7,0,8,0]))=>new Response(body,{headers:{'content-type':'audio/pcm'}});
const pending=<T,>()=>new Promise<T>(()=>{});
for(const phase of ['headers','first_audio'] as const)test(`one stalled ${phase} attempt is cancelled and reauthorized before fresh PCM`,async()=>{
 let calls=0,authorizations=0,cancelled=false;const signals:AbortSignal[]=[];
 const response=await speak(request(),{env,timeoutMs:500,startupTimeoutMs:20,authorize:async()=>{authorizations++;return 'allowed';},fetchImpl:async(_,options)=>{
  signals.push(options!.signal as AbortSignal);calls++;
  if(calls===2){assert.equal(signals[0].aborted,true);if(phase==='first_audio')assert.equal(cancelled,true);return pcm();}
  return phase==='headers'?pending<Response>():pcm(new ReadableStream({cancel(){cancelled=true;}}));
 }});
 assert.equal(response.status,200);assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[7,0,8,0]);assert.equal(calls,2);assert.equal(authorizations,2);
 assert.equal(response.headers.get('x-voice-attempts'),'2');assert.equal(response.headers.get('x-voice-phase'),'audio');assert.match(response.headers.get('server-timing')!,new RegExp(`voice_${phase};dur=`));
 assert.doesNotMatch(JSON.stringify([...response.headers]),/Private test|private-test-key/);
});
test('a provider returning late after cancellation cannot leak old audio',async()=>{
 let late!:(r:Response)=>void,cancelled=false,calls=0;
 const response=await speak(request(),{env,authorize:allowed,startupTimeoutMs:20,timeoutMs:500,fetchImpl:async()=>++calls===1?new Promise<Response>(r=>{late=r;}):pcm()});
 late(pcm(new ReadableStream({start(c){c.enqueue(new Uint8Array([99,0]));},cancel(){cancelled=true;}})));
 assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[7,0,8,0]);await new Promise(r=>setTimeout(r,0));assert.equal(cancelled,true);assert.equal(calls,2);
});
test('a retry consumes capacity; denial stops before a second provider request',async()=>{
 let checks=0,calls=0;
 const response=await speak(request(),{env,startupTimeoutMs:20,timeoutMs:500,authorize:async()=>++checks===1?'allowed':'limited',fetchImpl:async()=>{calls++;return pending<Response>();}});
 assert.equal(response.status,429);assert.equal((await response.json()).code,'rate_limited');assert.equal(calls,1);assert.equal(checks,2);assert.equal(response.headers.get('x-voice-phase'),'authorization');
});
for(const stalled of ['second_provider','retry_authorization'] as const)test(`${stalled} shares the original overall deadline`,async()=>{
 let checks=0,calls=0;const started=performance.now();
 const response=await speak(request(),{env,startupTimeoutMs:30,timeoutMs:100,authorize:async()=>{checks++;return checks===2&&stalled==='retry_authorization'?pending<'allowed'>():'allowed';},fetchImpl:async()=>{calls++;return pending<Response>();}});
 assert.equal(response.status,503);assert.equal((await response.json()).code,'voice_timeout');assert.equal(calls,stalled==='second_provider'?2:1);assert.equal(checks,2);assert.ok(performance.now()-started<300);assert.equal(response.headers.get('x-voice-phase'),stalled==='second_provider'?'headers':'authorization');
});
test('user cancellation before first audio never starts a retry',async()=>{
 const controller=new AbortController();let calls=0,signal:AbortSignal|undefined;
 const response=await speak(request(controller.signal),{env,authorize:allowed,startupTimeoutMs:50,timeoutMs:500,fetchImpl:async(_,o)=>{calls++;signal=o!.signal as AbortSignal;queueMicrotask(()=>controller.abort());return pending<Response>();}});
 assert.equal(response.status,503);assert.equal(calls,1);assert.equal(signal?.aborted,true);
});
test('once audio is handed off, even a later stall cannot replay the first words',async()=>{
 let calls=0,cancelled=false;
 const response=await speak(request(),{env,authorize:allowed,startupTimeoutMs:20,timeoutMs:100,fetchImpl:async()=>{calls++;return pcm(new ReadableStream({start(c){c.enqueue(new Uint8Array([1,0]));},cancel(){cancelled=true;}}));}});
 assert.equal(response.status,200);assert.equal(response.headers.get('x-voice-attempts'),'1');const reader=response.body!.getReader();assert.deepEqual([...((await reader.read()).value!)],[1,0]);await assert.rejects(reader.read(),/interrupted/);assert.equal(calls,1);assert.equal(cancelled,true);
});
test('provider rejection is not retried and private diagnostics do not escape',async()=>{
 for(const status of [401,429,503]){
  let calls=0;const response=await speak(request(),{env,authorize:allowed,startupTimeoutMs:20,timeoutMs:500,fetchImpl:async()=>{calls++;return new Response('Private provider detail',{status});}});
  assert.equal(response.status,503);assert.equal(calls,1);assert.doesNotMatch(await response.text(),/Private provider/);
 }
});
