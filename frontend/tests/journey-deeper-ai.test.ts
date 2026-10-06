import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {aiContext,restoreSave} from '../app/living-dungeon/journey/engine';
import {handleJourney,journeyAiInternals,scenarioInstructions} from '../app/living-dungeon/journey/ai.server';
import {newDeeperSave,sideTripInstructions} from '../app/living-dungeon/journey/side-trip';
import {effect,proposal} from './fixtures/journey';

test('Tilly receives the authoritative lower-dungeon routes instead of the four-room prompt',async()=>{
  const save=newDeeperSave(),world=restoreSave(save)!;
  const chapter=scenarioInstructions(world)+sideTripInstructions(world);
  assert.match(chapter,/eight authored rooms/);
  assert.match(chapter,/Flooded Works/);
  assert.match(chapter,/Old Lift/);
  assert.match(chapter,/Taking it boldly changes possession, not ownership/);
  assert.doesNotMatch(chapter,/There are four connected rooms/);
  assert.doesNotMatch(chapter,/Destination 4 remains escape ONLY from room 3/);
  assert.doesNotMatch(chapter,/Adjacent rooms only/);
  world.room=6;world.visited=[0,1,2,3,6];world.things.find(t=>t.id==='milo')!.tags=[];
  const context=aiContext(world);
  assert.equal(context.currentRoom.index,6);
  const routes=context.connections.routes;assert.ok(routes);
  assert.deepEqual(routes.map(r=>r.destination),[8,3]);
  assert.equal(context.deepRules?.works.passable,false);
  journeyAiInternals.clearCache();
  let calls=0;
  const request=new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Tilly, what routes might we find below Echo? Explain only.',requestId:'deeper-prompt-check'})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:(async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body));
    assert.match(providerInstructionsText(body),/Flooded Works/);
    assert.match(providerInstructionsText(body),/works-sluice/);
    assert.match(providerInstructionsText(body),/Taking it boldly changes possession, not ownership/);
    assert.doesNotMatch(providerInstructionsText(body),/Destination 4 remains escape ONLY from room 3/);
    const input=JSON.parse(providerInputText(body));
    assert.deepEqual(input.world.connections.routes.map((r:{destination:number})=>r.destination),[1]);
    return Response.json({status:'completed',output_text:JSON.stringify(proposal([effect({kind:'reflect',text:'Echo opens a choice: daylight, the flooded works or the beast pens.'})]))});
  }) as typeof fetch});
  assert.equal((await response.json()).source,'ai');assert.equal(calls,1);
});
