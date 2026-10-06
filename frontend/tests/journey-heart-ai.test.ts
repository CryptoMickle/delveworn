import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {aiContext,restoreSave,resolve,checkProposal} from '../app/living-dungeon/journey/engine';
import {newHeartSave,sideTripInstructions} from '../app/living-dungeon/journey/side-trip';
import {scenarioInstructions,handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {heartSave} from './fixtures/heart-journey';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p} from './fixtures/journey';
import {heatGuard} from '../app/living-dungeon/journey/heart-rules';

test('Tilly gets eleven rooms, both Heart branches and physical authority without global report knowledge',()=>{
 const w=restoreSave(newHeartSave())!;w.room=10;
 const instructions=scenarioInstructions(w)+sideTripInstructions(w);
 assert.match(instructions,/eleven authored rooms/);assert.match(instructions,/two new branches are alternatives/);
 assert.doesNotMatch(instructions,/There are four connected rooms|There are eight authored rooms|Adjacent rooms only/);
 assert.match(instructions,/no delivery route to him/);assert.match(instructions,/tag\(heart-governor,open,false\)/);
 const context=aiContext(w);assert.deepEqual(context.connections.routes?.map(r=>r.destination),[11,8]);assert.equal(context.heartRules?.controls.authority,false);
 assert.equal(context.npcMotives.overseer.offer,null);assert.ok(context.things.some(t=>t.id==='control-seal'&&t.place==='overseer'));
 assert.ok(!context.things.some(t=>t.id==='foundry-metal'));
});

test('a missing forged-tool trait is repaired without consuming the working hammer',async()=>{
 let save=heartSave(9);
 save=expandedStep(save,p([e({kind:'move',target:'foundry-tongs',place:'player'})]));
 save=expandedStep(save,p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));
 save=expandedStep(save,p([e({kind:'repair',target:'foundry-forge',materials:['foundry-patch']})]));
 const world=restoreSave(save)!,hammer=structuredClone(world.things.find(t=>t.id==='hammer')!);
 const attempted=p([e({kind:'craft',name:'Heat guard',materials:['foundry-metal','foundry-cloth'],traits:['metal','cloth','portable'],text:'A metal guard lined with insulating cloth.',place:'player'})]);
 assert.equal(checkProposal(world,attempted).ok,false);
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Make a heat guard from the spare iron blank and insulating cloth. Use my hammer as a tool, not as a material, and carry the result.',requestId:'heart-forge-trait-repair'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:(async(_url,init)=>{
  calls++;const body=JSON.parse(String(init?.body));
  assert.match(providerInstructionsText(body),/Heat guard traits:\[metal,cloth,portable,tool\]/);
  if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once: For this forged equipment, craft traits must include portable and tool/);
  const action=structuredClone(attempted);if(calls===2)action.effects[0].traits.push('tool');
  return Response.json({status:'completed',output_text:JSON.stringify(action)});
 })as typeof fetch});
 const reply=await response.json();assert.equal(reply.source,'ai');assert.equal(reply.proposal.status,'ready');assert.equal(calls,2);
 const made=resolve(world,reply.proposal,0).world;assert.ok(heatGuard(made));
 assert.deepEqual(made.things.find(t=>t.id==='hammer'),hammer);
 assert.ok(!made.things.some(t=>t.id==='foundry-metal'));assert.ok(!made.things.some(t=>t.id==='foundry-cloth'));
});
