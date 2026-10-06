import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import {checkProposal,resolve,restoreSave,type World,validProposal} from "../app/living-dungeon/journey/engine";
import {newHeartSave} from "../app/living-dungeon/journey/side-trip";
import {chosenRepair,repairName} from "../app/living-dungeon/journey/chosen-repair";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {handleJourney,journeyAiInternals} from "../app/living-dungeon/journey/ai.server";
import {chosenRepairSave,fitRepair} from "./fixtures/chosen-repair";
import {placementStep} from "./fixtures/object-placement";
import {expandedStep} from "./fixtures/expanded-journey";
import {effect as e,proposal as p} from "./fixtures/journey";
import {heartSave} from "./fixtures/heart-journey";

const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
test("repair collects only the chosen tool, fits the actual boards, remembers both roles and restores",()=>{
  const save=chosenRepairSave(),before=restoreSave(save)!,raw=JSON.stringify(save),tool=before.things.find(t=>t.name==="Crooked lever")!;
  const action=fitRepair("stores-door","stores-boards",tool.id);
  assert.ok(validProposal(action));assert.equal(checkProposal(before,action).ok,true);
  const result=resolve(before,action,0),after=result.world;
  assert.ok(after.attachments.some(a=>a.material==="stores-boards"&&a.target==="stores-door"));
  assert.equal(item(after,tool.id).place,"player");assert.equal(item(after,"hammer").place,"player");
  assert.deepEqual(item(after,tool.id).tags,tool.tags);
  const gathered=result.segments![0].result.preparations!.filter(s=>s.kind==="gather").map(s=>s.item.id);
  assert.deepEqual(gathered,["stores-boards",tool.id]);
  const turn=stageRoomTurn(before,action,result),beat=turn.beats.find(b=>b.target==="stores-door"&&b.condition?.tag==="broken")!;
  assert.match(beat.text,/using Crooked lever/);const layout=roomLayout(beat.frame!),a=layout.pointFor("player"),b=layout.pointFor("stores-door");
  assert.ok(Math.hypot(a.left-b.left,a.top-b.top)<15);
  const next=expandedStep(save,action),event=readJourney(next)!.memory.events.find(e=>e.kind==="route"&&e.subjects.includes("stores-door"))!;
  assert.match(event.text,/Spare ramp boards, using Crooked lever/);assert.match(event.text,/part stays fitted; you keep the tool/);assert.ok(!event.subjects.includes("hammer"));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))),after);
  assert.equal(JSON.stringify(save),raw);
});

test("cheese cannot secretly use a carried hammer; historical repair outcomes are unchanged",()=>{
  const w=restoreSave(chosenRepairSave())!,raw=p([e({kind:"repair",target:"stores-door",materials:["stores-boards","cheese"]})]);
  assert.equal(checkProposal(w,raw).ok,true,"old action remains replayable");
  const fresh=chosenRepair(w,raw);assert.equal(fresh.effects[0].kind,"fit-repair");
  assert.match(checkProposal(w,fresh).reason,/Wrapped cheese cannot fit/);
});

test("failure gathers supplies without fitting them or inventing a successful repair memory",()=>{
  const save=chosenRepairSave(),before=restoreSave(save)!,id=before.things.find(t=>t.name==="Crooked lever")!.id;
  const action={...fitRepair("stores-door","stores-boards",id),risk:"uncertain" as const};
  const after=resolve(before,action,99);assert.equal(after.success,false);
  assert.ok(item(after.world,"stores-door").tags.includes("broken"));assert.equal(item(after.world,"stores-boards").place,"player");
  assert.equal(item(after.world,id).place,"player");assert.equal(after.world.attachments.length,before.attachments.length);
  assert.equal(readJourney(placementStep(save,action,99))!.memory.events.some(e=>e.kind==="route"&&e.subjects.includes("stores-door")),false);
});

for(const condition of ["missing","broken","burning","remote","owned","occupied","same part and tool","bound hands"] as const)test(`chosen repair rejects ${condition} without another-tool fallback`,()=>{
  const w=restoreSave(chosenRepairSave())!,tool=w.things.find(t=>t.name==="Crooked lever")!,action=fitRepair("stores-door","stores-boards",tool.id);
  if(condition==="missing")action.effects[0].materials.pop();
  if(condition==="broken"||condition==="burning")tool.tags.push(condition);
  if(condition==="remote")tool.room=0;
  if(condition==="owned")tool.place="kevin";
  if(condition==="occupied")w.attachments.push({target:"stores-door",material:tool.id,mode:"brace"});
  if(condition==="same part and tool")action.effects[0].materials=[tool.id,tool.id];
  if(condition==="bound hands")item(w,"player").tags.push("bound");
  assert.equal(checkProposal(w,action).ok,false);
});

function machineWorld(room:number){
  const w=restoreSave(newHeartSave())!;w.room=room;w.visited.push(room);delete w.actors;delete w.navigation;
  for(const id of ["player","milo","hammer"]){const t=item(w,id);t.room="party";if(id==="hammer")t.place="player";if(id==="milo")t.tags=[];}
  return w;
}
for(const [room,target,part,tool] of [[6,"works-pump","works-timber","hammer"],[8,"lift-winch","lift-salvage","hammer"],[9,"foundry-forge","foundry-patch","foundry-tongs"]] as const)test(`chosen repair keeps ${target} requirements, fits one part and allows later removal`,()=>{
  let w=machineWorld(room);if(room===9)item(w,"foundry-basin").tags.push("wet");
  const action=fitRepair(target,part,tool);assert.equal(checkProposal(w,action).ok,true);
  assert.equal(checkProposal(w,{...action,risk:"bold"}).ok,false);
  w=resolve(w,action,0).world;assert.ok(!item(w,target).tags.includes("broken"));assert.equal(item(w,tool).place,"player");
  assert.deepEqual(w.attachments.find(a=>a.target===target),{material:part,target,mode:"brace"});
  assert.equal(checkProposal(w,action).ok,false);
  w=resolve(w,p([e({kind:"detach",target:part})]),0).world;
  assert.ok(item(w,target).tags.includes("broken"));assert.equal(item(w,part).place,"player");
  w=resolve(w,action,0).world;assert.ok(!item(w,target).tags.includes("broken"));assert.equal(w.things.filter(t=>t.id===part).length,1);
});
test("a flexible winch part fits by hand without gathering a spare tool; hot forge and wrong parts stay invalid",()=>{
  const w=machineWorld(8);item(w,"rope").room="party";item(w,"rope").place="player";
  const result=resolve(w,fitRepair("lift-winch","rope"),0);
  assert.ok(!item(result.world,"lift-winch").tags.includes("broken"));assert.match(result.changes.join(" "),/by hand/);
  assert.equal(result.segments![0].result.preparations?.some(s=>s.kind==="gather"&&s.item.id==="hammer"),false);
  const hot=machineWorld(9);assert.match(checkProposal(hot,fitRepair("foundry-forge","foundry-patch","foundry-tongs")).reason,/Cool the forge/);
  const wrong=machineWorld(6);item(wrong,"cheese").room="party";assert.equal(checkProposal(wrong,fitRepair("works-pump","cheese","hammer")).ok,false);
});

test("actual forge journal names the forge and keeps installed part separate from the selected tongs",()=>{
  let save=heartSave(9);
  save=expandedStep(save,p([e({kind:"pour",target:"foundry-basin",materials:["foundry-water"]})]));
  const original=restoreSave(save)!;
  const historical=expandedStep(save,p([e({kind:"repair",target:"foundry-forge",materials:["foundry-patch"]})]));
  const oldEvent=readJourney(historical)!.memory.events.find(e=>e.kind==="route"&&e.subjects.includes("foundry-forge"))!;
  assert.match(oldEvent.text,/repaired the forge/);assert.doesNotMatch(oldEvent.text,/loading ramp/);
  save=expandedStep(save,fitRepair("foundry-forge","foundry-patch","foundry-tongs"));
  const event=readJourney(save)!.memory.events.find(e=>e.kind==="route"&&e.subjects.includes("foundry-forge"))!;
  assert.match(event.text,/Forge patch plate, using Forge tongs/);assert.equal(item(original,"foundry-tongs").place,"entry");
  assert.equal(item(restoreSave(save)!,"foundry-tongs").place,"player");
  assert.equal(repairName(original,"works-pump"),"the water pump");assert.equal(repairName(original,"lift-winch"),"the lift winch");
});

test("fresh AI repair asks for explicit roles and cannot use cheese as a tool through an implicit hammer",async()=>{
  const save=chosenRepairSave();journeyAiInternals.clearCache();let calls=0;
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Repair the ramp with the boards and cheese as my tool. Do not use the hammer.",requestId:"repair-chosen-material"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body));assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes("fit-repair"));assert.match(providerInstructionsText(body),/Preserve the player's chosen tool/);
    return Response.json({status:"completed",output_text:JSON.stringify(p([e({kind:"repair",target:"stores-door",materials:["stores-boards","cheese"]})]))});
  }});
  const reply=await response.json();assert.equal(calls,2);assert.equal(reply.proposal.status,"clarify");assert.deepEqual(reply.proposal.effects,[]);assert.match(reply.proposal.reason,/Wrapped cheese cannot fit/);
});
