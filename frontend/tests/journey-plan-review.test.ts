import test from 'node:test';
import assert from 'node:assert/strict';
import captures from './fixtures/milo-collaboration-live.json';
import {checkProposal,resolve,restoreSave,travelProposal,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {personalEnding} from '../app/living-dungeon/journey/heart-personal';
import {heartSave} from './fixtures/heart-journey';
import {expandedStep} from './fixtures/expanded-journey';
import {effect as e,proposal as p} from './fixtures/journey';
const rows=captures as unknown as {request:{save:Save;text:string;conversation:unknown;requestId:string};proposal:Proposal;roll:number}[];

test('a valid explicit joint-work paraphrase reaches execution without a repair keyword or a second provider call',async()=>{
 const row=rows[0],action=structuredClone(row.proposal);
 action.effects.find(effect=>effect.kind==='fit-repair')!.kind='assist-repair';
 const body={...row.request,requestId:'plan-review-brace',text:'Milo, hold this brace in place while I hammer the ramp back together.'};
 journeyAiInternals.clearCache();let calls=0;
 const reply=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify(body)}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',timeoutMs:30000,
  fetchImpl:async()=>{calls++;return Response.json({status:'completed',output_text:JSON.stringify(action)});},
 });
 const result=await reply.json();assert.equal(result.source,'ai');assert.equal(calls,1,'valid explicit cooperation must not be rejected by a narrow keyword guard');
 assert.deepEqual(result.proposal,action);assert.equal(resolve(restoreSave(row.request.save)!,result.proposal,0).success,true);
});

test('sheathing and an explicit alongside order retain visible order through the physical shutter interaction',()=>{
 const before=restoreSave(rows[1].request.save)!;
 const action=p([e({kind:'sword',target:'player',name:'sheathe',place:'player'}),e({kind:'help',target:'milo',name:'alongside',place:'player'}),...rows[1].proposal.effects]);
 assert.equal(checkProposal(before,action).ok,true);
 const out=resolve(before,action,0),stage=stageRoomTurn(before,action,out);
 assert.equal(out.success,true);assert.equal(out.world.turn,before.turn+3);assert.equal(out.world.swordSheathed,true);assert.equal(out.world.company?.beforeInteraction,true);
 const stance=stage.beats.findIndex(beat=>beat.frame?.swordSheathed===true);
 const closed=stage.beats.findIndex(beat=>beat.kind==='closed'&&beat.target==='conduit');
 assert.ok(stance>=0&&closed>stance);
 assert.ok(stage.beats.slice(stance,closed).some(beat=>beat.kind==='approach'&&beat.target==='milo'));
 const frame=stage.beats[closed].frame!;assert.equal(frame.swordSheathed,true);
 assert.ok(floorDistance(roomLayout(frame).pointFor('milo'),roomLayout(frame).pointFor('player'))<=12.1);
 const save={...rows[1].request.save,entries:[...rows[1].request.save.entries,{proposal:action,roll:0,scene:stage.positions}]};
 assert.equal(restoreSave(JSON.parse(JSON.stringify(save)))!.swordSheathed,true);
});

test('saying goodbye precedes the checked departure; a later remote reply is rejected without erasing the rescue',()=>{
 let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,7));
 const before=restoreSave(save)!,action=p([
  e({kind:'say',target:'thud',text:'The passage is open. You can go home now.'}),
  e({kind:'help',target:'thud',name:'home',place:'player'}),
 ]);
 const out=resolve(before,action,0),stage=stageRoomTurn(before,action,out);
 assert.equal(out.success,true);
 assert.ok(out.world.thudHome);assert.equal(out.world.things.find(t=>t.id==='thud')!.room,4);
 assert.equal(out.world.turn,before.turn+2);
 const after=JSON.stringify(out.world),remote=p([e({kind:'say',target:'thud',text:'Are you still here?'})]);
 assert.equal(checkProposal(out.world,remote).ok,false);assert.equal(JSON.stringify(out.world),after);
 const speech=stage.beats.findIndex(beat=>beat.kind==='speech'),walk=stage.beats.findIndex(beat=>beat.kind==='approach'&&beat.target==='thud'),home=stage.beats.findIndex(beat=>beat.name==='Thud is safe');
 assert.ok(speech>=0&&walk>speech&&home>walk);
 assert.equal(stage.beats.filter(beat=>beat.kind==='speech').length,1);
 assert.match(personalEnding(out.world).thud!,/safe at the surface/);
});
