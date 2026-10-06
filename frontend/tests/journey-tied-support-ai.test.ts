import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {restoreSave,checkProposal} from '../app/living-dungeon/journey/engine';
import {openGateSave,tie} from './fixtures/tied-support';

test('Tilly receives the flexible-line affordance and accepts a grounded interpretation',async()=>{
 const save=openGateSave();journeyAiInternals.clearCache();let calls=0;
 const request=new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Tie the open gate back with my rope. Save the wood for later.',requestId:'tied-gate-check'})});
 const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,fetchImpl:(async(_url,init)=>{
  calls++;const body=JSON.parse(String(init?.body));
  assert.match(providerInstructionsText(body),/open current-room gate or turned works-sluice/);
  assert.match(providerInstructionsText(body),/do not substitute a wooden wedge/);
  const w=JSON.parse(providerInputText(body)).world;
  assert.ok(w.things.some((t:{id:string;tags:string[]})=>t.id==='door'&&t.tags.includes('open')));
  return Response.json({status:'completed',output_text:JSON.stringify(tie('door'))});
 }) as typeof fetch});
 const reply=await response.json();assert.equal(reply.source,'ai');assert.equal(calls,1);
 assert.equal(checkProposal(restoreSave(save)!,reply.proposal).ok,true);
});
