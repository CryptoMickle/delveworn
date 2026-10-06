import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {checkProposal,resolve,restoreSave,travelProposal,validProposal,type World} from '../app/living-dungeon/journey/engine';
import {heatGuard,heavyPry,heartStopped} from '../app/living-dungeon/journey/heart-rules';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {readyForgeSave,forgeGuard,forgePry} from './fixtures/forged-equipment';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p,open} from './fixtures/journey';

for(const guard of [true,false])test(`a custom ${guard?'insulated mitt':'hooked lever'} works beyond the forge and survives packing`,()=>{
 let save=readyForgeSave();const source=JSON.stringify(save.origin),world=()=>restoreSave(save)!;
 const action=guard?forgeGuard():forgePry(),before=world(),tool=structuredClone(before.things.find(t=>t.id==='foundry-tongs'));
 assert.ok(validProposal(action));assert.ok(checkProposal(before,action).ok);
 const result=resolve(before,action,0);assert.ok(result.success);
 const made=result.world.things.find(t=>t.name===action.effects[0].name)!;
 assert.deepEqual(result.world.living!.functions[made.id],[guard?'heat-guard':'heavy-pry']);
 assert.deepEqual(result.world.things.find(t=>t.id==='foundry-tongs'),tool);
 assert.equal(result.world.things.some(t=>t.id==='foundry-metal'),false);
 assert.equal(result.world.things.some(t=>t.id==='foundry-cloth'),!guard);
 const staged=stageRoomTurn(before,action,result),creation=staged.beats.find(b=>b.kind==='craft')!;
 assert.equal(creation.item?.name,made.name);assert.ok(creation.frame);
 const layout=roomLayout(creation.frame!),a=layout.pointFor('player'),b=layout.pointFor('foundry-forge');
 assert.ok(Math.hypot(a.left-b.left,a.top-b.top)<25,'the player actually works near the forge');
 assert.deepEqual(creation.frame!.living!.functions[made.id],[guard?'heat-guard':'heavy-pry']);
 save=expandedStep(save,action);
 const memory=readJourney(save)!.memory;
 assert.ok(memory.events.some(event=>event.kind==='construction'&&event.text.includes(made.name)));
 assert.equal(memory.recentAttempts!.at(-1)!.steps[0].actions[0].place,'player');
 for(const step of [open('foundry-exit'),travelProposal(world(),11)])save=expandedStep(save,step);
 if(guard){
  save=expandedStep(save,p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));assert.ok(heartStopped(world()));
  save=expandedStep(save,p([e({kind:'move',target:made.id,place:'table'})]));
  assert.equal(heatGuard(world()),false);assert.equal(checkProposal(world(),open('heart-governor')).ok,false);
  save=expandedStep(save,p([e({kind:'move',target:made.id,place:'player'})]));
  save=expandedStep(save,open('heart-governor'));assert.equal(heartStopped(world()),false);
 }else{
  assert.ok(heavyPry(world()));
  save=expandedStep(save,p([e({kind:'tag',target:'heart-governor',tag:'broken',enabled:true})],{risk:'bold'}));
  assert.ok(heartStopped(world()));assert.equal(checkProposal(world(),open('heart-governor')).ok,false);
 }
 // Real no-turn preference entries exercise the lossless archive without altering equipment.
 for(let i=0;i<50;i++)save.entries.push({proposal:p([e({kind:'reflect',text:'Keep our equipment for later.'})]),roll:0});
 const expected=world();save=JSON.parse(JSON.stringify(compactSave(save)));
 assert.ok(save.archive);assert.deepEqual(world(),expected);assert.equal(JSON.stringify(save.origin),source);
});

test('forging followed by placement binds the actual construction and remembers its material use',()=>{
 const save=readyForgeSave(),plan=forgeGuard();plan.effects.push(e({kind:'place',target:'$craft:1',name:'near',materials:['foundry-forge']}));
 const next=expandedStep(save,plan),read=readJourney(next)!,made=read.world.things.find(t=>t.name==='Ember mitt')!;
 assert.equal(heatGuard(read.world),false);assert.equal(made.room,9);assert.ok(made.position);
 assert.equal(read.memory.recentAttempts!.at(-1)!.steps[1].actions[0].target,made.id);
 const picked=expandedStep(next,p([e({kind:'move',target:made.id,place:'player'})]));assert.ok(heatGuard(restoreSave(picked)!));
 assert.equal(restoreSave(picked)!.things.filter(t=>t.name==='Ember mitt').length,1);
});

test('neither a creative name nor a forging command bypasses real materials, tools and equipment',()=>{
 const base=restoreSave(readyForgeSave())!,action=forgeGuard(),snapshot=JSON.stringify(base);
 const cases:((w:World)=>void)[]=[
  w=>{w.room=10;},
  w=>{delete w.scenario;},
  w=>{w.things.find(t=>t.id==='foundry-forge')!.tags.push('broken');},
  w=>{w.things.find(t=>t.id==='foundry-basin')!.tags=[];},
  w=>{for(const t of w.things)if(t.place==='player'&&t.tags.includes('tool')){t.place='table';t.room=9;}},
  w=>{w.things.find(t=>t.id==='foundry-cloth')!.tags=['portable'];},
  w=>{w.things.find(t=>t.id==='foundry-metal')!.tags.push('broken');},
  w=>{w.things.find(t=>t.id==='foundry-metal')!.place='overseer';},
  w=>{w.attachments.push({material:'foundry-cloth',target:'foundry-forge',mode:'muffle'});},
 ];
 for(const modify of cases){const w=structuredClone(base);modify(w);assert.equal(checkProposal(w,action).ok,false);}
 const toolAsInput=forgePry();toolAsInput.effects[0].materials=['foundry-tongs'];const noOtherTool=structuredClone(base);
 noOtherTool.things=noOtherTool.things.filter(t=>t.id==='foundry-tongs'||!(t.room==='party'&&t.tags.includes('tool')));
 assert.equal(checkProposal(noOtherTool,toolAsInput).ok,false,'a component cannot simultaneously be the only working tool');
 const wrongTarget=forgeGuard();wrongTarget.effects[0].target='foundry-basin';assert.equal(checkProposal(base,wrongTarget).ok,false);
 const ornament=forgePry();ornament.effects[0].kind='craft';ornament.effects[0].target='';
 assert.equal(heavyPry(resolve(base,ornament,0).world),false,'ordinary metal craft gets no forging function from its name');
 const risky={...action,risk:'uncertain' as const},failed=resolve(base,risky,99);
 assert.equal(failed.success,false);assert.equal(heatGuard(failed.world),false);assert.ok(failed.world.things.some(t=>t.id==='foundry-metal'));
 assert.equal(JSON.stringify(base),snapshot);
});

test('the AI contract permits explicit forging while retaining the player design and result references',async()=>{
 journeyAiInternals.clearCache();const save=readyForgeSave(),plan=forgeGuard();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Shape an insulated Ember mitt from the iron blank and cloth. Keep my tongs.',requestId:'custom-forge-contract'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:async(_url,init)=>{
  calls++;const body=JSON.parse(String(init?.body));
  assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes('forge-guard'));
  assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes('forge-pry'));
  assert.match(providerInstructionsText(body),/Keep the player's own requested name and physical design/);
  assert.match(providerInstructionsText(body),/forge-guard and forge-pry count as constructions/);
  return Response.json({status:'completed',output_text:JSON.stringify(plan)});
 }});
 const reply=await response.json();assert.equal(reply.source,'ai');assert.equal(calls,1);assert.deepEqual(reply.proposal,plan);
});
