import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {newOpeningSave} from '../app/living-dungeon/journey/side-trip';
import {restoreSave,resolve} from '../app/living-dungeon/journey/engine';
import {campaignReadProposal,CAMPAIGN_RECORD} from '../app/living-dungeon/journey/campaign-rules';
import {planIntegratedSave} from './fixtures/plan-integrated';
import {proposal as p,effect as e} from './fixtures/journey';

test('provider boundary exposes read only for campaign and passes attributed local knowledge',async()=>{
 for(const campaign of [false,true]){
  const save=campaign?{...planIntegratedSave('archive-closed'),campaignVersion:1 as const}:newOpeningSave();
  const world=restoreSave(save)!;
  const expected=campaign?campaignReadProposal(world,CAMPAIGN_RECORD)!:p([e({kind:'reflect',text:'You can inspect the room before choosing.'})]);
  let calls=0;journeyAiInternals.clearCache();
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:campaign?'Read that dated custody sheet.':'What can I inspect?',requestId:`campaign-schema-${campaign}`})}),{
   env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed' as const,
   fetchImpl:(async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body)),input=JSON.parse(providerInputText(body));
    assert.equal(body.text.format.schema.properties.effects.items.properties.kind.enum.includes('read'),campaign);
    assert.equal(!!input.world.campaignStory,campaign);
    if(campaign){assert.match(providerInstructionsText(body),/promise belongs to Milo/);assert.ok(input.world.campaignRules.known.some((k:{fact:string})=>k.fact==='milo-promise'));assert.doesNotMatch(JSON.stringify(input.world),/dated shift 18/);}
    return Response.json({status:'completed',output_text:JSON.stringify(expected)});
   }) as typeof fetch,
  });
  const reply=await response.json();assert.equal(reply.source,'ai',JSON.stringify(reply));assert.equal(calls,1);assert.equal(reply.proposal.status,'ready');
  if(campaign){const after=resolve(world,reply.proposal,0).world;assert.equal(after.turn,world.turn);assert.ok(after.campaign!.knowledge.some(k=>k.fact==='thud-record'));}
 }
});
