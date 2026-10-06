import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,travelProposal,type Save} from '../app/living-dungeon/journey/engine';
import {readJourney,groundedContext} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {craftSave,buildLure} from './fixtures/craft-sequence';
import {placementStep,placePlan} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';
const start=craftSave();
const failed=(roll=50)=>placementStep(structuredClone(start),{...buildLure(),understanding:'Distract the guard with a homemade lure.'},roll);
const last=(s:Save)=>readJourney(s)!.memory.recentAttempts!.at(-1)!;

test('an interrupted plan distinguishes completed, failed and unattempted steps with the actual creation',()=>{
 const save=failed(),raw=JSON.stringify(save),r=readJourney(save)!,a=last(save),id=r.world.things.find(t=>t.name==='Bell lure')!.id;
 assert.equal(a.status,'interrupted');assert.deepEqual(a.steps.map(s=>s.status),['completed','failed','not-attempted']);
 assert.deepEqual(a.steps[0].created,[{id,name:'Bell lure'}]);assert.equal(a.steps[1].actions[0].target,id);assert.equal(a.steps[2].actions[0].target,id);
 assert.deepEqual(a.steps[1].actions[0].materials,['door']);assert.equal(a.turnAfter-a.turnBefore,2);
 assert.equal(r.world.lastSound,null);assert.equal(JSON.stringify(save),raw);assert.deepEqual(r.world,restoreSave(save));
 assert.doesNotMatch(JSON.stringify(a),/\$craft/);
});
test('first-craft failure never invents a result, while last-step failure retains both completed steps',()=>{
 const early=last(failed(99)),late=last(failed(20));
 assert.deepEqual(early.steps.map(s=>s.status),['failed','not-attempted','not-attempted']);assert.equal(early.steps[0].created,undefined);
 assert.deepEqual(early.steps[1].actions[0].target,{unbuiltCraft:1});assert.deepEqual(late.steps.map(s=>s.status),['completed','completed','failed']);
 assert.equal(late.turnAfter-late.turnBefore,3);
});
test('correction is a new completed attempt, not an invitation to execute the old trigger',()=>{
 let save=failed();const id=restoreSave(save)!.things.find(t=>t.name==='Bell lure')!.id;
 save=placementStep(save,placePlan(id,['gary']));const a=last(save);
 assert.equal(a.status,'completed');assert.equal(a.steps.length,1);assert.equal(a.steps[0].actions[0].kind,'place');
 assert.equal(restoreSave(save)!.lastSound,null);assert.equal(restoreSave(save)!.things.filter(t=>t.id===id).length,1);
});
test('walking, preferences, advice, compaction and reload preserve the last physical attempt',()=>{
 let save=failed();const before=last(save);
 for(let i=0;i<50;i++)save.entries.push({walk:{left:18,top:80}});
 save=placementStep(save,p([e({kind:'remember',text:'I prefer silence.'})]));
 save=placementStep(save,p([e({kind:'reflect',text:'The lure is built, but still in your satchel.'})]));
 save=JSON.parse(JSON.stringify(compactSave(save)));assert.ok(save.archive);assert.deepEqual(last(save),before);
});
test('historical creation does not resurrect consumed material or objects left in another room',()=>{
 let save=failed();const id=restoreSave(save)!.things.find(t=>t.name==='Bell lure')!.id;
 save=placementStep(save,placePlan(id,['door']));save=placementStep(save,travelProposal(restoreSave(save)!,1));
 const r=readJourney(save)!,ctx=groundedContext(r.world,r.memory,'Ring it.');
 assert.equal(ctx.things.some(t=>t.id===id||t.id==='bell'||t.id==='rope'),false);
 assert.equal(ctx.history.recentAttempts[0].steps[0].created![0].id,id);assert.equal(ctx.history.recentAttempts.at(-1)!.steps[0].actions[0].kind,'travel');
 let consumed=failed();consumed=placementStep(consumed,p([e({kind:'consume',target:id})]));
 assert.equal(restoreSave(consumed)!.things.some(t=>t.id===id),false);assert.equal(last(consumed).steps[0].actions[0].kind,'consume');
});
test('conversation actions remain distinct from completed physical effects, and the context is bounded',()=>{
 let save=failed();const line=e({kind:'say',target:'milo',text:'The bell is ringing now.'});
 for(let i=0;i<4;i++)save=placementStep(save,p([line]));
 const r=readJourney(save)!;assert.equal(r.memory.recentAttempts!.length,3);assert.equal(r.world.lastSound,null);
 assert.ok(r.memory.recentAttempts!.every(a=>a.steps[0].actions[0].kind==='say'));
});
test('dialogue that was never reached remains unattempted even when placed first in the proposal',()=>{
 const plan=buildLure();plan.effects.unshift(e({kind:'say',target:'gary',text:'I heard it ring.'}));
 const a=last(placementStep(structuredClone(start),plan,20));
 assert.deepEqual(a.steps.map(s=>s.status),['completed','completed','failed','not-attempted']);assert.equal(a.steps.at(-1)!.actions[0].kind,'say');
});
for(const invalid of [false,true])test(`API ${invalid?'rejects client-invented continuation':'supplies grounded continuation after reload'}`,async()=>{
 journeyAiInternals.clearCache();const save=JSON.parse(JSON.stringify(compactSave(failed()))),id=restoreSave(save)!.things.find(t=>t.name==='Bell lure')!.id;let calls=0;
 const plan=p([e({kind:'place',target:id,name:'near',materials:['door']}),e({kind:'trigger',target:id})],{risk:'uncertain'});
 const req=new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Continue.',requestId:'attempt-memory-test',...(invalid?{continuation:{completed:[],remaining:['travel']}}:{})})});
 const res=await handleJourney(req,{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:async(_url,init)=>{
  calls++;const payload=JSON.parse(String(init!.body)),input=JSON.parse(providerInputText(payload));
  const a=input.world.history.recentAttempts.at(-1);assert.deepEqual(a.steps.map((s:{status:string})=>s.status),['completed','failed','not-attempted']);assert.equal(a.steps[2].actions[0].target,id);
  assert.match(providerInstructionsText(payload),/not interpret that as travel/);assert.match(providerInstructionsText(payload),/REPLACES/);
  return Response.json({status:'completed',output_text:JSON.stringify(plan)});
 }});
 if(invalid){assert.equal(res.status,400);assert.equal(calls,0);}else{assert.equal(res.status,200);assert.deepEqual((await res.json()).proposal,plan);assert.equal(calls,1);}
});
