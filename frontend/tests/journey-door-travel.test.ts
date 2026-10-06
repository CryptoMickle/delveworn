import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import live from './fixtures/door-travel-live.json';
import assert from 'node:assert/strict';
import {checkProposal,departureProposal,resolve,restoreSave,newSave,type World,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {newSideSave,newDeeperSave} from '../app/living-dungeon/journey/side-trip';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {travelFeedback} from '../app/living-dungeon/journey/travel-feedback';
import {hasUnsupportedPassageClaim} from '../app/living-dungeon/journey/dialogue';
import {handleJourney,journeyAiInternals,scenarioInstructions} from '../app/living-dungeon/journey/ai.server';
import {operatorSave,garyOpensGate} from './fixtures/npc-operation';
import {doorTravelSave,enterAlcove} from './fixtures/door-travel';
import {effect as e,proposal as p} from './fixtures/journey';
import {placementStep} from './fixtures/object-placement';
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const opened=(w:World,id:string)=>item(w,id).tags.includes('open');

test('open and enter uses the key, stages the open hatch before departure and takes two turns',()=>{
 const w=restoreSave(doorTravelSave())!,before=JSON.stringify(w),plan=enterAlcove(),checked=checkProposal(w,plan);
 assert.ok(checked.ok,checked.reason);assert.equal(JSON.stringify(w),before);
 const r=resolve(w,plan,99);assert.ok(r.success);assert.equal(r.world.room,5);assert.equal(r.world.turn,w.turn+2);
 assert.ok(opened(r.world,'supply-hatch'));assert.ok(opened(r.world,'alcove-return'));assert.equal(item(r.world,'supply-key').place,'player');
 assert.equal(item(r.world,'spare-cord').place,'table');assert.equal(r.world.living!.debts.length,0);
 const beats=stageRoomTurn(w,plan,r).beats,opening=beats.findIndex(b=>b.kind==='open'),arrival=beats.findIndex(b=>b.frame?.room===5);
 assert.ok(opening>=0&&arrival>opening);assert.equal(beats[opening].frame!.room,1);assert.ok(opened(beats[opening].frame!,'supply-hatch'));
 assert.ok(beats.slice(opening+1,arrival).some(b=>b.kind==='approach'&&b.target==='milo'));
});
test('a missing key, waiting Milo or a broken ramp remains a real blocker with no mutation',()=>{
 for(const [w,d,reason]of [
  [restoreSave(newSideSave())!,5,/supply key/],
  [restoreSave(doorTravelSave())!,2,/collapsed|ramp/i],
 ] as const){const raw=JSON.stringify(w),checked=checkProposal(w,departureProposal(w,d));assert.equal(checked.ok,false);assert.match(checked.reason,reason);assert.equal(JSON.stringify(w),raw);}
 const w=restoreSave(doorTravelSave())!;w.company={status:'waiting',room:1,started:w.turn,message:'Milo waits here.'};
 assert.match(checkProposal(w,enterAlcove()).reason,/Milo is waiting/);assert.equal(opened(w,'supply-hatch'),false);
});
test('risky prying can fail after collecting a real tool; successful work remains and no travel runs',()=>{
 const w=restoreSave(newSideSave())!,plan=p([e({kind:'move',target:'hammer',place:'player'}),e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true}),e({kind:'travel',target:'5'})],{risk:'bold'});
 assert.ok(checkProposal(w,plan).ok);
 const missed=resolve(w,plan,99);assert.equal(missed.success,false);assert.equal(missed.world.room,1);assert.equal(missed.world.turn,w.turn+2);
 assert.equal(item(missed.world,'hammer').place,'player');assert.equal(opened(missed.world,'supply-hatch'),false);assert.ok(!missed.segments!.some(s=>s.proposal.effects[0].kind==='travel'));
 const done=resolve(w,plan,0);assert.equal(done.world.room,5);assert.equal(done.world.turn,w.turn+3);assert.equal(done.segments!.at(-1)!.proposal.risk,'safe');
});
test('opening alone stays here, an already open route takes one turn, and the inside latch needs no key',()=>{
 let w=restoreSave(doorTravelSave())!;w=resolve(w,p([e({kind:'tag',target:'supply-hatch',tag:'open',enabled:true})]),0).world;
 assert.equal(w.room,1);assert.equal(departureProposal(w,5).effects.length,1);const oldTurn=w.turn;
 w=resolve(w,departureProposal(w,5),0).world;assert.equal(w.turn,oldTurn+1);
 w=resolve(w,p([e({kind:'tag',target:'alcove-return',tag:'open',enabled:false})]),0).world;
 w=resolve(w,p([e({kind:'move',target:'supply-key',place:'table'})]),0).world;
 const returned=resolve(w,departureProposal(w,1),0);assert.equal(returned.world.room,1);assert.equal(returned.world.turn,w.turn+2);assert.equal(item(returned.world,'supply-key').room,5);
});
test('Milo cannot teleport through a ring of barriers when the player opens and leaves',()=>{
 const w=restoreSave(doorTravelSave())!;w.actors={...w.actors,milo:{left:50,top:50}};
 for(const [i,position]of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`block-${i}`,kind:'object',name:'Screen',description:'Tall screen.',room:1,place:'table',position,tags:['portable','barrier','wooden']});
 const checked=checkProposal(w,enterAlcove());assert.equal(checked.ok,false);assert.match(checked.reason,/Milo cannot reach/);assert.equal(opened(w,'supply-hatch'),false);
});
test('ordinary gates use the same sequence, including Gary opening before the party leaves',()=>{
 const w=restoreSave(operatorSave())!;item(w,'milo').tags=[];
 for(const room of [0,2,3]) {
  const state=structuredClone(w);state.room=room;delete state.actors;delete state.navigation;
  const watcher=room===0?'gary':room===2?'witness':'echo';item(state,watcher).tags=['friendly'];
  const plan=departureProposal(state,room+1),checked=checkProposal(state,plan);assert.ok(checked.ok,checked.reason);
  const r=resolve(state,plan,0);assert.equal(r.world.turn,state.turn+2);assert.equal(r.world.won,room===3);if(room!==3)assert.equal(r.world.room,room+1);
 }
 const plan={...garyOpensGate,effects:[...garyOpensGate.effects,e({kind:'travel',target:'1'})]},r=resolve(w,plan,0),beats=stageRoomTurn(w,plan,r).beats;
 assert.equal(r.world.room,1);assert.equal(r.world.turn,w.turn+2);assert.ok(beats.findIndex(b=>b.kind==='open')<beats.findIndex(b=>b.kind==='speech'));
 assert.ok(beats.findIndex(b=>b.kind==='speech')<beats.findIndex(b=>b.frame?.room===1));
 assert.equal(hasUnsupportedPassageClaim(w,plan),false);
 item(w,'gary').tags=[];w.garyPermission=false;w.combat!.engaged=[];
 assert.match(travelFeedback(w,1).blocked,/bold/i,'Navigation does not start a risky confrontation silently.');
});
test('one actual destination must be last; legacy saves and blocked deep machinery stay protected',()=>{
 const w=restoreSave(doorTravelSave())!,base=enterAlcove();
 for(const effects of [[e({kind:'travel',target:'5'}),...base.effects],[...base.effects,e({kind:'say',target:'kevin',text:'Come back safely.'})],[base.effects[0],e({kind:'travel',target:'3'})],[e({kind:'reflect',text:'Go ahead.'}),base.effects[1]]])assert.equal(checkProposal(w,{...base,effects}).ok,false);
 assert.equal(checkProposal(restoreSave(newSave())!,base).ok,false);
 const flooded=restoreSave(newDeeperSave())!;flooded.room=6;item(flooded,'milo').tags=[];
 assert.match(checkProposal(flooded,departureProposal(flooded,8)).reason,/Floodwater/);
});
test('one saved request replays and packs both rooms and their truthful journal outcomes',()=>{
 let save=doorTravelSave();const original=JSON.stringify(save);save=placementStep(save,enterAlcove());const w=restoreSave(save)!;
 assert.equal(restoreSave(JSON.parse(original))!.room,1);assert.equal(w.room,5);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 const history=readJourney(save)!.memory;assert.ok(history.events.some(x=>x.key==='condition:supply-hatch:open:true'));assert.ok(history.events.some(x=>x.kind==='travel'&&x.text.includes('Supply Alcove')));
 for(let i=0;i<50;i++)save=placementStep(save,p([e({kind:'reflect',target:'player',text:'We entered the alcove.'})]));
 const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
});
test('AI accepts the combined request despite the earlier separate-action advice',async()=>{
 journeyAiInternals.clearCache();const save=doorTravelSave(),world=restoreSave(save)!,plan=enterAlcove();let calls=0;
 assert.doesNotMatch(scenarioInstructions(world),/Never combine travel|MUST be the ONLY effect/);
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'open and enter alcove',requestId:'door-travel-test',conversation:{selected:null,turns:[{attempt:'open and enter alcove',question:'Opening the hatch and travelling must be separate actions. Shall I unlock the hatch first?',selected:null}]}})}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{calls++;const body=JSON.parse(String(init?.body));assert.match(providerInstructionsText(body),/Never ask to split opening and travel/);assert.doesNotMatch(providerInstructionsText(body),/Travel is one safe effect on its own/);return Response.json({status:'completed',output_text:JSON.stringify(plan)});})as typeof fetch,
 });
 const result=await response.json();assert.equal(result.source,'ai');assert.deepEqual(result.proposal,plan);assert.equal(calls,1);
});

test('captured real AI opens and leaves in one request in both directions with exact reload',()=>{
 for(const [index,record]of live.entries()){
  const save=record.save as Save,plan=record.proposal as Proposal,w=restoreSave(save)!;
  const checked=checkProposal(w,plan);assert.ok(checked.ok,checked.reason);
  const result=resolve(w,plan,99);assert.ok(result.success);assert.equal(result.world.room,index===0?5:1);assert.equal(result.world.turn,w.turn+2);
  const saved=placementStep(save,plan);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))),{...result.world,actors:stageRoomTurn(w,plan,result).positions});
 }
});
