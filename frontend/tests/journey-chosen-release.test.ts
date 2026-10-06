import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { checkProposal, resolve, restoreSave, newLivingSave, validProposal, type World } from "../app/living-dungeon/journey/engine";
import { chosenChainRelease, unspecifiedChainRelease } from "../app/living-dungeon/journey/unshackle";
import { physicalRisk } from "../app/living-dungeon/journey/world-rules";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { chosenReleaseSave, releaseWith } from "./fixtures/chosen-release";
import { expandedStep } from "./fixtures/expanded-journey";
import { ropeBoundSave } from "./fixtures/rope-release";
import { effect as e, proposal as p, loan } from "./fixtures/journey";
import live from "./fixtures/chosen-release-live.json";

const milo = (w: World) => w.things.find(t => t.id === "milo")!;
const legacy = (id?: string) => p([e({kind:"tag",target:"milo",tag:"bound",enabled:false,materials:id?[id]:[]})]);

test("captured actual AI preserves the chosen tool and recalls it without an extra turn",()=>{
  let save=chosenReleaseSave();const before=restoreSave(save)!;
  const tool=before.things.find(t=>t.name==="Crooked lever")!;
  for(const reply of live){assert.ok(validProposal(reply.proposal));save=expandedStep(save,reply.proposal);}
  const after=restoreSave(save)!;assert.equal(after.turn,before.turn+1);
  assert.ok(!milo(after).tags.includes("bound"));
  assert.equal(after.things.find(t=>t.id===tool.id)!.place,"player");
  assert.equal(after.things.find(t=>t.id==="key")!.place,"player");
  const memory=readJourney(save)!.memory;
  assert.match(memory.events.find(e=>e.kind==="rescue")!.text,/forcing his chain open with Crooked lever/);
  assert.match(memory.words.at(-1)!.text,/Crooked lever.*satchel/);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(save)))),after);
});

test("a selected lever stays risky with a key in the satchel, reaches Milo and records only that tool", () => {
  const save=chosenReleaseSave(),before=restoreSave(save)!,original=JSON.stringify(save);
  const tool=before.things.find(t=>t.name==="Crooked lever")!,action=releaseWith(tool.id);
  assert.ok(validProposal(action));assert.equal(physicalRisk(before,action.effects),"bold");
  assert.match(checkProposal(before,{...action,risk:"safe"}).reason,/even if you also carry the key/);
  const checked=checkProposal(before,action);assert.equal(checked.ok,true);assert.ok(checked.chance<100);
  const result=resolve(before,action,0);assert.ok(!milo(result.world).tags.includes("bound"));
  assert.equal(result.world.things.find(t=>t.id==="key")!.place,"player");
  assert.deepEqual(result.world.things.find(t=>t.id===tool.id)!.tags,tool.tags);
  assert.equal(result.world.things.find(t=>t.id===tool.id)!.place,"player");
  const playback=stageRoomTurn(before,action,result),freed=playback.beats.find(b=>b.kind==="free")!;
  assert.match(freed.text,/Chain forced open · Crooked lever/);
  const layout=roomLayout(freed.frame!),a=layout.pointFor("player"),b=layout.pointFor("milo");
  assert.ok(Math.hypot(a.left-b.left,a.top-b.top)<25);
  const next=expandedStep(save,action),event=readJourney(next)!.memory.events.filter(e=>e.kind==="rescue").at(-1)!;
  assert.equal(event.text,"You freed Milo Wrongturn by forcing his chain open with Crooked lever.");
  assert.deepEqual(event.subjects,["player","milo",tool.id]);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))),restoreSave(next));
  assert.equal(JSON.stringify(save),original);
});

test("a failed force attempt gathers only the selected tool, keeps the chain closed and records no rescue",()=>{
  const save=chosenReleaseSave(),before=restoreSave(save)!,id=before.things.find(t=>t.name==="Crooked lever")!.id;
  const action=releaseWith(id),result=resolve(before,action,99);
  assert.equal(result.success,false);assert.ok(milo(result.world).tags.includes("bound"));
  assert.equal(result.world.things.find(t=>t.id===id)!.place,"player");
  assert.equal(result.world.things.find(t=>t.id==="key")!.place,"player");
  const next={...save,entries:[...save.entries,{proposal:action,roll:99}]};
  assert.equal(readJourney(next)!.memory.events.some(e=>e.kind==="rescue"),false);
});

test("a chosen key works safely without collecting a spare lever and is retained for return",()=>{
  const save=chosenReleaseSave(),before=restoreSave(save)!,action=releaseWith("key");
  assert.equal(checkProposal(before,action).chance,100);
  const next=expandedStep(save,action),after=restoreSave(next)!;
  assert.equal(after.things.find(t=>t.name==="Crooked lever")!.place,"table");
  assert.equal(after.things.find(t=>t.id==="key")!.place,"player");
  assert.equal(readJourney(next)!.memory.events.find(e=>e.kind==="rescue")!.text,"You freed Milo Wrongturn by unlocking his shackle with Iron key.");
  assert.match(checkProposal(after,action).reason,/locked chain/);
  assert.equal(restoreSave(expandedStep(next,p([e({kind:"move",target:"key",place:"gary"})])))!.things.find(t=>t.id==="key")!.place,"gary");
});

test("explicit planks cannot secretly use a pocketed key; old stored tag releases still replay as before",()=>{
  const w=resolve(restoreSave(newLivingSave())!,loan,0).world;
  const raw=legacy("planks"),fresh=chosenChainRelease(w,raw);
  assert.equal(fresh.effects[0].kind,"unshackle");assert.deepEqual(fresh.effects[0].materials,["planks"]);
  assert.match(checkProposal(w,{...fresh,risk:"bold"}).reason,/Loose planks cannot open/);
  assert.equal(checkProposal(w,raw).ok,true,"historical action semantics remain unchanged");
  assert.equal(unspecifiedChainRelease(w,legacy()),true);
});

for(const condition of ["broken","burning","held by Gary","remote","occupied","bound player","two tools","no tool","rope restraint"] as const) test(`a selected method cannot bypass ${condition}`,()=>{
  let w=restoreSave(chosenReleaseSave())!;const tool=w.things.find(t=>t.name==="Crooked lever")!;const action=releaseWith(tool.id);
  if(condition==="broken"||condition==="burning")tool.tags.push(condition);
  if(condition==="held by Gary")tool.place="gary";
  if(condition==="remote")tool.room=1;
  if(condition==="occupied")w.living!.links.push({kind:"tether",material:tool.id,target:"door"});
  if(condition==="bound player")w.things.find(t=>t.id==="player")!.tags.push("bound");
  if(condition==="two tools")action.effects[0].materials.push("key");
  if(condition==="no tool")action.effects[0].materials=[];
  if(condition==="rope restraint")w=restoreSave(ropeBoundSave())!;
  assert.equal(checkProposal(w,action).ok,false);
});

test("the AI schema requests an explicit method and repairs a missing tool without borrowing a hidden fallback",async()=>{
  journeyAiInternals.clearCache();const save=chosenReleaseSave(),w=restoreSave(save)!,tool=w.things.find(t=>t.name==="Crooked lever")!;let calls=0;
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Use my Crooked lever to force Milo's chain. Do not use the key.",requestId:"chosen-tool"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body));
    assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes("unshackle"));
    assert.match(providerInstructionsText(body),/requires bold risk even when a key/);
    if(calls===2)assert.match(providerInstructionsText(body),/Keep the requested method instead/);
    return Response.json({status:"completed",output_text:JSON.stringify(calls===1?legacy():releaseWith(tool.id))});
  }});
  const reply=await response.json();assert.equal(reply.source,"ai");assert.equal(reply.proposal.status,"ready");
  assert.equal(reply.proposal.effects[0].kind,"unshackle");assert.equal(reply.proposal.risk,"bold");assert.equal(calls,2);
});

test("an invalid chosen material stays unexecuted after repair instead of falling back to the key",async()=>{
  journeyAiInternals.clearCache();const save=expandedStep(newLivingSave(),loan);let calls=0;
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Open Milo's chain with the loose planks, not the key.",requestId:"wrong-chosen-tool"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:async()=>{calls++;return Response.json({status:"completed",output_text:JSON.stringify({...legacy("planks"),risk:"bold"})});}});
  const reply=await response.json();assert.equal(reply.proposal.status,"clarify");assert.deepEqual(reply.proposal.effects,[]);assert.equal(calls,2);
  assert.match(reply.proposal.reason,/Loose planks cannot open/);
});
