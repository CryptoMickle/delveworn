import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,checkProposal,travelProposal,walkingSave,type World,type Save} from '../app/living-dungeon/journey/engine';
import {craftSave,buildScreen,buildLure} from './fixtures/craft-sequence';
import {placementStep,placePlan} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {screened} from '../app/living-dungeon/journey/living-world';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {spokenOutcome} from '../app/living-dungeon/journey/voice-copy';
const saves=new Map<number,Save>();
const base=(room=0)=>{if(!saves.has(room))saves.set(room,craftSave(room));return structuredClone(saves.get(room)!);};
const made=(w:World)=>w.things.filter(t=>t.id.startsWith('made-'));
for(const room of [0,2]) {
 test(`build and place a screen from a single request in room ${room+1}, without guessing a future ID`,()=>{
  const save=base(room),w=restoreSave(save)!,original=structuredClone(w),plan=buildScreen(room===0?'gary':'witness');
  const checked=checkProposal(w,plan);assert.equal(checked.ok,true,checked.reason);
  const result=resolve(w,plan,0),out=result.world,item=made(out)[0];assert.ok(result.success);assert.equal(out.turn,w.turn+2);assert.ok(screened(out));assert.ok(item.position);assert.equal(item.room,room);
  const spoken=spokenOutcome(['It worked.',...result.changes]);assert.match(spoken,/You make Cloth screen/);assert.match(spoken,/on the floor between/);assert.ok(spoken.indexOf('You make')<spoken.indexOf('on the floor between'));
  assert.equal(out.things.some(t=>['planks','cloth'].includes(t.id)),false);assert.deepEqual(w,original);
  assert.equal(result.segments![1].proposal.effects[0].target,item.id);assert.doesNotMatch(JSON.stringify(result.segments),/\$craft/);
  const beats=stageRoomTurn(w,plan,result).beats,craft=beats.findIndex(b=>b.kind==='craft'),drop=beats.findIndex(b=>b.kind==='transfer'&&b.item?.position);
  assert.ok(craft>=0&&drop>craft);assert.ok(beats.slice(craft+1,drop).some(b=>b.kind==='approach'));assert.equal(beats[drop].target,item.id);assert.ok(screened(beats[drop].frame!));
  const saved=placementStep(save,plan);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))),restoreSave(saved));assert.doesNotMatch(JSON.stringify(readJourney(saved)),/\$craft/);
  const walked=restoreSave(walkingSave(saved,{left:88,top:82}))!;assert.deepEqual(made(walked)[0].position,item.position);assert.equal(screened(walked),false);
 });
 test(`build, place and trigger one physical lure in room ${room+1}`,()=>{
  const save=base(room),w=restoreSave(save)!,plan=buildLure(room===0?'door':'archive-door'),result=resolve(w,plan,0),item=made(result.world)[0];
  assert.equal(result.world.turn,w.turn+3);assert.ok(item.position);assert.deepEqual(result.world.lastSound!.point,item.position);assert.equal(result.world.lastSound!.source,item.id);
  assert.equal(result.world.things.some(t=>['bell','rope'].includes(t.id)),false);
  const beats=stageRoomTurn(w,plan,result).beats,craft=beats.findIndex(b=>b.kind==='craft'),drop=beats.findIndex(b=>b.kind==='transfer'&&b.item?.position),sound=beats.findIndex(b=>b.kind==='sound');
  assert.ok(craft>=0&&craft<drop&&drop<sound);assert.equal(beats[sound].target,item.id);
  if(room===0) assert.ok(floorDistance(roomLayout(result.world).pointFor('gary'),item.position!)<=11.1);
  else {
   const step=result.segments!.at(-1)!,from=roomLayout(step.before).pointFor('witness'),to=roomLayout(result.world).pointFor('witness');
   assert.ok(floorDistance(from,to)>1&&floorDistance(from,to)<=18.1);assert.ok(floorDistance(to,item.position!)<floorDistance(from,item.position!));
   assert.equal(step.result.responses!.filter(m=>m.actor==='witness').length,0,'one report route, no teleporting back after a second investigation');
   const reactions=stageRoomTurn(step.before,step.proposal,step.result).beats.filter(b=>b.kind==='approach'&&b.target==='witness');
   assert.equal(reactions.length,1);assert.match(reactions[0].text,/follows the sound/);assert.deepEqual(reactions[0].from,from);assert.deepEqual(reactions[0].point,to);
   assert.ok(result.world.reports.some(r=>r.status==='pending'));
  }
 });
}
test('a failed placement preserves the completed construction and spends only attempted turns',()=>{
 const w=restoreSave(base())!,plan=buildLure(),r=resolve(w,plan,50),item=made(r.world)[0];
 assert.equal(r.success,false);assert.equal(r.world.turn,w.turn+2);assert.equal(item.place,'player');assert.equal(item.position,undefined);assert.equal(r.world.lastSound,null);
 const beats=stageRoomTurn(w,plan,r).beats;assert.ok(beats.some(b=>b.kind==='craft'));assert.equal(beats.some(b=>b.kind==='sound'||b.kind==='transfer'&&b.item?.position),false);
 assert.match(spokenOutcome(['The plan was interrupted.',...r.changes]),/Placing it failed/);assert.doesNotMatch(spokenOutcome(r.changes),/sounds remotely/);
 const after=placementStep(base(),plan,50),retry=placementStep(after,placePlan(item.id,['door']));assert.ok(made(restoreSave(retry)!)[0].position);
});
test('a failed trigger leaves the lure on its floor spot and never speaks unperformed dialogue',()=>{
 const save=base(),w=restoreSave(save)!,plan=buildLure();plan.effects.push(e({target:'gary',text:'That bell rang.'}));
 const r=resolve(w,plan,20);assert.equal(r.success,false);assert.equal(r.world.turn,w.turn+3);assert.ok(made(r.world)[0].position);assert.equal(r.world.lastSound,null);
 assert.equal(r.changes.some(s=>s.includes('That bell rang.')),false);assert.match(spokenOutcome(['The plan was interrupted.',...r.changes]),/It did not sound/);
 const packed=compactSave({...placementStep(save,plan,20),entries:[...placementStep(save,plan,20).entries,...Array.from({length:50},()=>({proposal:wait,roll:0}))]});
 assert.ok(packed.archive);assert.ok(restoreSave(packed));assert.deepEqual(made(restoreSave(packed)!)[0].position,made(r.world)[0].position);
});
test('a failed first craft leaves only gathered inputs, with no invented result',()=>{
 const w=restoreSave(base())!,r=resolve(w,buildLure(),99);assert.equal(r.success,false);assert.equal(made(r.world).length,0);assert.equal(r.world.turn,w.turn+1);
 for(const id of ['bell','rope'])assert.equal(r.world.things.find(t=>t.id===id)!.place,'player');
 assert.equal(stageRoomTurn(w,buildLure(),r).beats.some(b=>b.kind==='craft'||b.kind==='sound'),false);
});
test('references count crafts, support real construction as an input, and cannot resurrect consumed results',()=>{
 const w=restoreSave(base())!,first=buildScreen().effects[0];
 const second=e({kind:'craft',target:'',materials:['$craft:1','rope'],name:'Reinforced screen',traits:['wooden','cloth','flexible','portable','barrier'],text:'A cloth screen braced with rope.',place:'player'});
 const plan=p([e({kind:'move',target:'bell',place:'player'}),first,second,e({kind:'place',target:'$craft:2',name:'between',materials:['player','gary']})]);
 const r=resolve(w,plan,0);assert.ok(r.success);assert.equal(made(r.world).length,1);assert.equal(made(r.world)[0].name,'Reinforced screen');assert.ok(screened(r.world));
 const illegal={...plan,effects:[...plan.effects,e({kind:'move',target:'$craft:1',place:'player'})]};assert.equal(checkProposal(w,illegal).ok,false);assert.match(checkProposal(w,illegal).reason,/no longer available/);
});
test('invalid, forward, self and cross-request references fail without changing the room',()=>{
 const w=restoreSave(base())!,snapshot=JSON.stringify(w);
 for(const ref of ['$craft:0','$craft:2','$craft:01','$craft:7','$craft:x','$made:1']) {
  const plan=buildScreen();plan.effects[1].target=ref;assert.equal(checkProposal(w,plan).ok,false,ref);
 }
 assert.equal(checkProposal(w,p([buildScreen().effects[1],buildScreen().effects[0]])).ok,false);
 const self=buildScreen();self.effects[0].materials=['$craft:1','cloth'];assert.equal(checkProposal(w,self).ok,false);
 const out=resolve(w,buildScreen(),0).world;assert.equal(checkProposal(out,p([buildScreen().effects[1]])).ok,false);assert.equal(JSON.stringify(w),snapshot);
});
test('preflight rejects impossible later steps, counterfeit functions, occupied parts, and standalone-only actions',()=>{
 const w=restoreSave(base())!,original=JSON.stringify(w);
 const missing=buildScreen();missing.effects[1].materials=['kevin'];missing.effects[1].name='near';assert.equal(checkProposal(w,missing).ok,false);
 const fake=buildScreen();fake.effects[1]=e({kind:'trigger',target:'$craft:1'});fake.risk='uncertain';assert.equal(checkProposal(w,fake).ok,false);
 for(const extra of [e({kind:'reflect',text:'I know the plan.'}),e({kind:'strike',target:'gary',materials:['$craft:1']})]) {
  const plan=buildScreen();plan.effects.push(extra);plan.risk='bold';assert.equal(checkProposal(w,plan).ok,false);
 }
 const onward=buildScreen();onward.effects.push(e({kind:'travel',target:'1'}));onward.risk='bold';assert.equal(checkProposal(w,onward).ok,true,'A valid final departure can follow a construction under the current departure rules.');
 const tied=resolve(w,p([e({kind:'connect',target:'bell',materials:['rope']})]),0).world;assert.equal(checkProposal(tied,buildLure()).ok,false);
 const old=structuredClone(w);old.living!.rules=8;assert.equal(checkProposal(old,buildScreen()).ok,false);assert.equal(JSON.stringify(w),original);
});
test('new constructions stay in their actual room on travel and return',()=>{
 let save=placementStep(base(2),buildScreen('witness'));const item=made(restoreSave(save)!)[0];
 save=placementStep(save,travelProposal(restoreSave(save)!,1));assert.deepEqual(made(restoreSave(save)!)[0],item);
 save=placementStep(save,travelProposal(restoreSave(save)!,2));assert.deepEqual(made(restoreSave(save)!)[0],item);
});


// Provider mocked here; the browser's opted-in production test uses real AI.
for(const invalidFirst of [false,true])test(`AI accepts a grounded construction sequence${invalidFirst?' after rejecting a future reference':''}`,async()=>{
 const {handleJourney,journeyAiInternals}=await import('../app/living-dungeon/journey/ai.server');journeyAiInternals.clearCache();
 const save=base(),raw=JSON.stringify(save),plan=buildScreen();let calls=0;
 const fetchImpl=(async(_url:unknown,init:RequestInit)=>{
  const body=JSON.parse(String(init.body));calls++;assert.match(providerInstructionsText(body),/\$craft:1/);assert.match(providerInstructionsText(body),/never guess/i);
  const world=JSON.parse(providerInputText(body)).world;assert.equal(world.things.some((t:{id:string})=>t.id.startsWith('made-')),false);
  const reply=structuredClone(plan);if(invalidFirst&&calls===1)reply.effects[1].target='$craft:2';
  if(calls===2)assert.match(providerInstructionsText(body),/REPAIR/);
  return Response.json({status:'completed',output_text:JSON.stringify(reply)});
 }) as typeof fetch;
 const request=new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Build a screen and set it between me and Gary.',requestId:'creative-sequence-test'})});
 const reply=await(await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl})).json();
 assert.equal(reply.source,'ai');assert.deepEqual(reply.proposal,plan);assert.equal(calls,invalidFirst?2:1);assert.equal(JSON.stringify(save),raw);
});
