import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { newCampaignSave, newOpeningSave } from "../app/living-dungeon/journey/side-trip";
import { resolve, restoreSave, validProposal, type Save } from "../app/living-dungeon/journey/engine";
import { emptyConversation } from "../app/living-dungeon/journey/conversation";
import { HEART_PERSONAL_INSTRUCTIONS } from "../app/living-dungeon/journey/heart-personal";
import { COLLABORATION_INSTRUCTIONS } from "../app/living-dungeon/journey/milo-collaboration";
import { SWORD_STANCE_INSTRUCTIONS } from "../app/living-dungeon/journey/sword-stance";
import { OPENING_INSTRUCTIONS } from "../app/living-dungeon/journey/opening-rules";
import type { ProviderUsage } from "../app/living-dungeon/journey/provider-wire";
import { effect as e, proposal as p } from "./fixtures/journey";

const env = { LIVING_DUNGEON_AI_ENABLED: "true", OPENAI_API_KEY: "synthetic-only-no-provider" };
const request = (text:string, save:Save=newCampaignSave(), capable=true, extra:Record<string,unknown>={}, signal?:AbortSignal) => new Request("https://delveworn.app/api/living-dungeon/journey", { method:"POST",signal,headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text,requestId:"latency-synthetic",...(capable?{sequenceContinuation:false}:{}),...extra}) });
const provider = (proposal:unknown,usage?:unknown) => Response.json({status:"completed",output_text:JSON.stringify(proposal),...(usage?{usage}:{})});
const question = "Ask Gary where the key is.";
const answer = p([e({kind:"say",target:"player",text:"Gary, where is the key?"}),e({kind:"say",target:"gary",text:"On my belt. You will have to persuade me to lend it."})]);
const compactAnswer = {...answer,effects:answer.effects.map(({kind,target,text})=>({kind,target,text})),firstAction:question,queuedActions:[]};

test("current HTTP expands compact dialogue before guards and returns the same canonical saveable proposal",async()=>{
  journeyAiInternals.clearCache();let calls=0;const save=newCampaignSave(),before=JSON.stringify(save);
  const response=await handleJourney(request(question,save),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body)),items=body.text.format.schema.properties.effects.items;
    assert.ok(Array.isArray(items.anyOf));assert.equal(items.properties,undefined);
    assert.ok(items.anyOf.some((item:{properties:{kind:{enum:string[]}}})=>item.properties.kind.enum.includes("say")));
    assert.ok(!items.anyOf.some((item:{properties:{kind:{enum:string[]}}})=>item.properties.kind.enum.includes("reflect")));
    assert.ok(body.text.format.schema.$defs.effect_materials);assert.match(providerInstructionsText(body),/ONLY the fields required/);assert.match(providerInstructionsText(body),/Leave assumption empty/);
    return provider(compactAnswer);
  }});
  const reply=await response.json();assert.equal(reply.source,"ai",JSON.stringify(reply));assert.deepEqual(reply.proposal,answer);assert.equal(validProposal(reply.proposal),true);assert.equal(calls,1);assert.equal(JSON.stringify(save),before);
  const world=restoreSave(save)!,after=resolve(world,reply.proposal,0);assert.equal(after.success,true);assert.equal(after.world.turn,world.turn+1);
});

test("legacy HTTP keeps its full field schema and filler prompt and never accepts a compact reply",async()=>{
  for(const compact of [false,true]) {
    journeyAiInternals.clearCache();let calls=0;
    const response=await handleJourney(request(question,newCampaignSave(),false),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
      calls++;const body=JSON.parse(String(init?.body)),items=body.text.format.schema.properties.effects.items;
      assert.equal(items.anyOf,undefined);assert.equal(body.text.format.schema.$defs,undefined);assert.equal(items.required.length,9);assert.ok(items.properties.kind.enum.includes("say"));
      assert.match(providerInstructionsText(body),/Fill irrelevant fields target=/);assert.doesNotMatch(providerInstructionsText(body),/Provider output format/);
      return provider(compact?{...answer,effects:compactAnswer.effects}:answer);
    }});
    const reply=await response.json();assert.equal(reply.source,compact?"unavailable":"ai");assert.equal(calls,compact?2:1);
    if(!compact)assert.deepEqual(reply.proposal,answer);
  }
});

test("current prompts remove exactly four duplicated rule blocks without omitting their rules",async()=>{
  const captures:string[]=[];
  for(const capable of [false,true]) {
    journeyAiInternals.clearCache();await handleJourney(request(question,newCampaignSave(),capable),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
      captures.push(providerInstructionsText(JSON.parse(String(init?.body))));return provider(capable?compactAnswer:answer);
    }});
  }
  const count=(text:string,part:string)=>text.split(part).length-1;
  let removed=0;
  for(const part of [HEART_PERSONAL_INSTRUCTIONS,COLLABORATION_INSTRUCTIONS,SWORD_STANCE_INSTRUCTIONS,OPENING_INSTRUCTIONS]){
    assert.equal(count(captures[0],part),2);assert.equal(count(captures[1],part),1);removed+=part.length;
  }
  assert.equal(removed,5631);assert.ok(captures[1].length<captures[0].length);
  console.log(`Prompt example: ${captures[0].length} -> ${captures[1].length} characters; ${removed} duplicate rule characters removed.`);
});

test("compact mechanical repairs remain bounded and preserve future queue intents and canonical mechanics",async()=>{
  journeyAiInternals.clearCache();let calls=0;const text="Take Gary’s key, then free Milo.",first=p([e({kind:"move",target:"key",place:"player"})],{risk:"bold"});
  const wire={...first,effects:[{kind:"move",target:"key",place:"player"}],firstAction:"Take Gary’s key",queuedActions:["Free Milo with Gary’s key"]};
  const response=await handleJourney(request(text,newOpeningSave()),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body));
    if(calls===1)return provider({...wire,effects:[{...wire.effects[0],enabled:true}]});
    assert.match(providerInstructionsText(body),/Invalid structure/);return provider(wire);
  }});
  const reply=await response.json();assert.equal(reply.source,"ai",JSON.stringify(reply));assert.equal(calls,2);assert.deepEqual(reply.proposal,first);assert.deepEqual(reply.queuedActions,wire.queuedActions);
});

test("genuinely compact effects reach the compound guard before repair without executing a future release",async()=>{
  journeyAiInternals.clearCache();let calls=0;const save=newOpeningSave(),before=JSON.stringify(save),text="Take Gary’s key, then free Milo.";
  const first=p([e({kind:"move",target:"key",place:"player"})],{risk:"bold"});
  const wire={...first,effects:[{kind:"move",target:"key",place:"player"}],firstAction:"Take Gary’s key",queuedActions:["Free Milo with Gary’s key"]};
  const response=await handleJourney(request(text,save),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;if(calls===1)return provider({...wire,effects:[...wire.effects,{kind:"unshackle",target:"milo",materials:["key"]}]});
    const body=JSON.parse(String(init?.body)),input=JSON.parse(providerInputText(body));
    assert.match(providerInstructionsText(body),/executes a dormant queued action/);assert.equal(input.draft.effects[1].kind,"unshackle");assert.equal(input.draft.effects[1].enabled,false);assert.deepEqual(input.draft.effects[1].materials,["key"]);assert.deepEqual(input.compoundPlan.queuedActions,wire.queuedActions);
    return provider(wire);
  }});
  const reply=await response.json();assert.equal(reply.source,"ai",JSON.stringify(reply));assert.equal(calls,2);assert.deepEqual(reply.proposal,first);assert.deepEqual(reply.queuedActions,wire.queuedActions);assert.equal(JSON.stringify(save),before);
  const result=resolve(restoreSave(save)!,reply.proposal,0);assert.equal(result.world.room,0);assert.equal(result.world.things.find(t=>t.id==="milo")!.tags.includes("bound"),true);
});

test("compact dialogue-only repair cannot change mechanics or reverse the speaker",async()=>{
  journeyAiInternals.clearCache();let calls=0;
  const bad={...compactAnswer,effects:[compactAnswer.effects[0],{kind:"say",target:"gary",text:"State his terms for Milo’s release."}]};
  const response=await handleJourney(request(question),{env,authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;if(calls===2){const body=JSON.parse(String(init?.body));assert.match(providerInstructionsText(body),/REWRITE ONLY/);assert.equal(JSON.parse(providerInputText(body)).draft.effects[1].materials.length,0);}
    return provider(calls===1?bad:compactAnswer);
  }});
  const reply=await response.json();assert.equal(reply.source,"ai",JSON.stringify(reply));assert.equal(calls,2);assert.deepEqual(reply.proposal,answer);
});

test("safe numeric usage totals aggregate both attempts without leaking private metadata",async()=>{
  journeyAiInternals.clearCache();let calls=0;const seen:ProviderUsage[]=[];
  const response=await handleJourney(request(question),{env,authorize:async()=>"allowed",usage:usage=>seen.push(usage),fetchImpl:async()=>{
    calls++;return provider(calls===1?{...compactAnswer,effects:[{kind:"say",target:"gary"}]}:compactAnswer,{input_tokens:1000,output_tokens:100,total_tokens:1100,input_tokens_details:{cached_tokens:calls===1?0:700,private:"secret-account"},account:"secret-account",free_text:question});
  }});
  const reply=await response.json();assert.equal(reply.source,"ai");assert.equal(calls,2);assert.deepEqual(seen,[{inputTokens:1000,outputTokens:100,totalTokens:1100,cachedInputTokens:0},{inputTokens:1000,outputTokens:100,totalTokens:1100,cachedInputTokens:700}]);
  assert.equal(response.headers.get("X-Journey-Provider-Attempts"),"2");assert.equal(response.headers.get("X-Journey-Input-Tokens"),"2000");assert.equal(response.headers.get("X-Journey-Output-Tokens"),"200");assert.equal(response.headers.get("X-Journey-Cached-Input-Tokens"),"700");assert.equal(response.headers.get("X-Journey-Total-Tokens"),"2200");assert.doesNotMatch(JSON.stringify([...response.headers]),/secret-account|synthetic-only|Ask Gary/);
});

for(const text of ["Wait one turn.", "Wait.", "Sheathe my sword.", "Grab the rope.", "Ask Gary to free Milo."])test(`exact ${text} skips provider after authorization and returns a bound canonical proposal`,async()=>{
  journeyAiInternals.clearCache();let authorizations=0,calls=0;const save=newCampaignSave(),before=JSON.stringify(save);
  const response=await handleJourney(request(text,save),{env,authorize:async()=>{authorizations++;return"allowed";},fetchImpl:async()=>{calls++;throw new Error("must not call provider");}});
  const reply=await response.json();assert.equal(reply.source,"rules",JSON.stringify(reply));assert.equal(reply.revision,0);assert.equal(reply.runId,save.runId);assert.equal(reply.requestId,"latency-synthetic");assert.equal(reply.firstAction,text);assert.deepEqual(reply.queuedActions,[]);assert.equal(validProposal(reply.proposal),true);assert.equal(authorizations,1);assert.equal(calls,0);assert.equal(response.headers.get("X-Journey-Provider-Attempts"),"0");assert.equal(response.headers.get("X-Journey-Input-Tokens"),null);assert.equal(JSON.stringify(save),before);assert.equal(resolve(restoreSave(save)!,reply.proposal,0).world.turn,1);
});

test("rules path preserves quota refusal, invalid-save refusal, cancellation and missing setup",async()=>{
  for(const failure of ["limited","unavailable","cancelled","invalid-save","disabled"] as const) {
    journeyAiInternals.clearCache();let calls=0,authorizations=0;const controller=new AbortController();if(failure==="cancelled")controller.abort();
    const response=await handleJourney(request("Wait one turn.",newCampaignSave(),true,failure==="invalid-save"?{save:{version:999}}:{},controller.signal),{env:failure==="disabled"?{}:env,authorize:async()=>{authorizations++;return failure==="limited"?"limited":failure==="unavailable"?"unavailable":"allowed";},fetchImpl:async()=>{calls++;throw new Error("must not call");}});
    const reply=await response.json();assert.notEqual(reply.source,"rules");assert.equal(reply.proposal??null,null);assert.equal(calls,0);assert.equal(authorizations,["invalid-save","disabled","cancelled"].includes(failure)?0:1);
  }
});

test("cancellation during authorization cannot release a late rules action",async()=>{
  journeyAiInternals.clearCache();const controller=new AbortController();let release!:(value:"allowed")=>void,started!:()=>void;
  const ready=new Promise<void>(resolve=>{started=resolve;});
  const pending=handleJourney(request("Wait one turn.",newCampaignSave(),true,{},controller.signal),{env,authorize:()=>new Promise<"allowed">(resolve=>{release=resolve;started();}),fetchImpl:async()=>{throw new Error("must not call");}});
  await ready;controller.abort();const reply=await(await pending).json();release("allowed");assert.equal(reply.source,"unavailable");assert.equal(reply.proposal,null);assert.equal(reply.failureCode,"timeout");
});

test("already sheathed sword produces a real clarification with no provider or substitute effects",async()=>{
  journeyAiInternals.clearCache();const save=newCampaignSave();save.entries.push({proposal:p([e({kind:"sword",target:"player",name:"sheathe",place:"player"})]),roll:0});
  const response=await handleJourney(request("Sheathe my sword.",save),{env,authorize:async()=>"allowed",fetchImpl:async()=>{throw new Error("must not call");}});
  const reply=await response.json();assert.equal(reply.source,"rules");assert.equal(reply.proposal.status,"clarify");assert.deepEqual(reply.proposal.effects,[]);assert.match(reply.proposal.reason,/already sheathed/);
});

test("legacy, contextual, negative and creative compound requests still reach the interpreter",async()=>{
  for(const [text,capable,conversation] of [
    ["Wait one turn.",false,emptyConversation()],
    ["Sheathe my sword, then ask Gary for the key.",true,emptyConversation()],
    ["Do not sheathe my sword.",true,emptyConversation()],
    ["Grab the rope and give it to Milo.",true,emptyConversation()],
    ["Ask Gary to free Milo if I return the key.",true,emptyConversation()],
    ["Wait one turn.",true,{...emptyConversation(),turns:[{attempt:"Wait until he looks away.",question:"How long should I wait?"}]}],
  ] as const) {
    journeyAiInternals.clearCache();let calls=0;const clarify=p([],{status:"clarify",reason:"What should you do next?"});
    const response=await handleJourney(request(text,newCampaignSave(),capable,{conversation}),{env,authorize:async()=>"allowed",fetchImpl:async()=>{calls++;return provider(clarify);}});
    const reply=await response.json();assert.equal(reply.source,"ai",JSON.stringify(reply));assert.equal(calls,1);assert.equal(reply.proposal.status,"clarify");
  }
});
