import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import { checkProposal, resolve, restoreSave, newSave, aiContext, type World, type Proposal, validProposal } from "../app/living-dungeon/journey/engine";
import { vitality, combatProposal, opponents } from "../app/living-dungeon/journey/combat";
import { contactRoute } from "../app/living-dungeon/journey/physical-contact";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import { floorDistance } from "../app/living-dungeon/journey/navigation";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { rearmSave, rearmGary, rearmConversation } from "./fixtures/rearm";
import { placementStep } from "./fixtures/object-placement";
import { effect, proposal } from "./fixtures/journey";
import live from "./fixtures/rearm-live.json";
const world = () => restoreSave(rearmSave())!;

test("rearming friendly Gary costs one turn, approaches, restores strength and keeps wounds, belongings and allegiance", () => {
  const w=world(),raw=JSON.stringify(w),checked=checkProposal(w,rearmGary);
  assert.ok(checked.ok,checked.reason);assert.equal(JSON.stringify(w),raw);
  const r=resolve(w,rearmGary,0),after=r.world;
  assert.equal(after.turn,w.turn+1);assert.ok(!after.combat!.disarmed.includes("gary"));
  assert.equal(aiContext(after).combatRules.people.find(t=>t.id==="gary")!.retaliation,3);
  assert.deepEqual(after.combat!.health,w.combat!.health);assert.deepEqual(after.things,w.things);
  assert.deepEqual(after.agreements,w.agreements);assert.equal(after.garyPermission,w.garyPermission);
  assert.deepEqual(after.combat!.engaged,w.combat!.engaged);assert.deepEqual(opponents(after),[]);
  assert.ok(floorDistance(roomLayout(after).pointFor("player"),roomLayout(after).pointFor("gary"))<=12.1);
  assert.equal(checkProposal(after,rearmGary).ok,false,"Cannot repeatedly rearm an armed person.");
});
test("later betrayal uses restored damage; rearm alone does not cause a new fight",()=>{
  const w=resolve(world(),rearmGary,0).world;
  const r=resolve(w,combatProposal("strike","gary"),99);
  assert.equal(vitality(w,"player").health-vitality(r.world,"player").health,3);
  assert.ok(!r.world.things.find(t=>t.id==="gary")!.tags.includes("friendly"));
});
test("unwilling Gary can refuse; a miss keeps disarm and an existing enemy can hit at full strength on success",()=>{
  const w=world();w.things.find(t=>t.id==="gary")!.tags=[];
  assert.equal(checkProposal(w,rearmGary).ok,false);
  const p={...rearmGary,risk:"uncertain" as const};
  for(const roll of [0,99]) {
    const r=resolve(w,p,roll);assert.equal(r.success,roll===0);
    assert.equal(r.world.combat!.disarmed.includes("gary"),roll===99);
    assert.equal(vitality(w,"player").health-vitality(r.world,"player").health,roll===0?3:1);
    assert.ok(!r.world.things.find(t=>t.id==="gary")!.tags.includes("friendly"));
  }
});
test("yielded people can ready their gear without being healed or forced back into a fight",()=>{
  const w=world();w.combat!.health.gary=2;w.combat!.surrendered.push("gary");w.things.find(t=>t.id==="gary")!.tags=[];
  const after=resolve(w,rearmGary,0).world;assert.ok(!after.combat!.disarmed.includes("gary"));
  assert.equal(vitality(after,"gary").health,2);assert.ok(after.combat!.surrendered.includes("gary"));assert.deepEqual(opponents(after),[]);
});
test("bound, absent, defeated, unreachable and invented equipment attempts are rejected without mutation",()=>{
  const mutations:Array<(w:World)=>void>=[
    w=>w.things.find(t=>t.id==="gary")!.tags.push("bound"),
    w=>w.things.find(t=>t.id==="player")!.tags.push("bound"),
    w=>{w.combat!.health.gary=0;},
    w=>{w.things.find(t=>t.id==="gary")!.room=1;},
  ];
  for(const change of mutations){const w=world();change(w);const raw=JSON.stringify(w);assert.equal(checkProposal(w,rearmGary).ok,false);assert.equal(JSON.stringify(w),raw);}
  const w=world();w.actors={...w.actors,player:{left:18,top:80},gary:{left:50,top:50}};
  for(const [i,position] of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`screen-${i}`,name:"Tall screen",description:"A solid screen.",kind:"object",room:0,place:"table",position,tags:["wooden","barrier","portable"]});
  assert.equal(contactRoute(w,"player","gary"),null);
  assert.equal(checkProposal(w,rearmGary).ok,false);
  for(const action of [
    proposal([effect({kind:"rearm",target:"player"})]),
    proposal([effect({kind:"rearm",target:"door"})]),
    proposal([effect({kind:"rearm",target:"gary",materials:["key"]})]),
    proposal([effect({kind:"rearm",target:"gary",name:"Infinite sword",traits:["metal"]})]),
    proposal([...rearmGary.effects,effect({kind:"tag",target:"gary",tag:"friendly",enabled:true})]),
  ])assert.equal(checkProposal(world(),action).ok,false);
  assert.equal(checkProposal(restoreSave(newSave())!,rearmGary).ok,false);
});
test("the room shows the approach before rearmed status; dialogue belongs to the same turn",()=>{
  const w=world(),p=proposal([...rearmGary.effects,effect({kind:"say",target:"gary",text:"I'll keep this ready."})]);
  const r=resolve(w,p,0),staged=stageRoomTurn(w,p,r),index=staged.beats.findIndex(b=>b.text==="Rearmed · weapon ready");
  assert.equal(r.world.turn,w.turn+1);assert.ok(index>0);
  assert.ok(staged.beats.slice(0,index).some(b=>b.kind==="approach"&&b.target==="player"));
  assert.ok(staged.beats[0].frame!.combat!.disarmed.includes("gary"));
  assert.ok(!staged.beats[index].frame!.combat!.disarmed.includes("gary"));
});
test("old disarm history is unchanged; rearming survives reload, packing and a second disarm",()=>{
  let save=rearmSave();const old=JSON.stringify(save),before=restoreSave(save)!;
  save=placementStep(save,rearmGary);
  assert.equal(JSON.stringify({...save,entries:save.entries.slice(0,-1)}),old);
  assert.ok(restoreSave(JSON.parse(old))!.combat!.disarmed.includes("gary"));
  for(let i=0;i<50;i++)save=placementStep(save,proposal([effect({kind:"reflect",target:"player",text:"Gary has his weapon ready."})]));
  const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
  assert.ok(readJourney(packed)!.memory.events.some(e=>e.key==="rearmed:gary"));
  assert.equal(restoreSave(packed)!.turn,before.turn+1);
  const again=placementStep(packed,combatProposal("disarm","gary"));assert.ok(restoreSave(again)!.combat!.disarmed.includes("gary"));
  assert.equal(aiContext(restoreSave(again)!).combatRules.people.find(t=>t.id==="gary")!.retaliation,1);
});
test("the AI route advertises rearm and accepts the exact short request despite earlier permanent-disarm advice",async()=>{
  const save=rearmSave(),raw=JSON.stringify(save);journeyAiInternals.clearCache();let calls=0;
  const response=await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"rearm gary",requestId:"rearm-regression",conversation:rearmConversation})}),{
    env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",
    fetchImpl:(async(_url,init)=>{
      calls++;const input=JSON.parse(String(init?.body));
      assert.ok(input.text.format.schema.properties.effects.items.properties.kind.enum.includes("rearm"));
      assert.match(providerInstructionsText(input),/Earlier dialogue claiming disarmament lasts forever is outdated/);
      const context=JSON.parse(providerInputText(input)).world;
      assert.deepEqual(JSON.parse(providerInputText(input)).conversation.turns,rearmConversation.turns);
      assert.equal(context.combatRules.people.find((t:{id:string})=>t.id==="gary").disarmed,true);
      return Response.json({status:"completed",output_text:JSON.stringify(rearmGary)});
    }) as typeof fetch,
  });
  const reply=await response.json();assert.equal(reply.source,"ai");assert.deepEqual(reply.proposal as Proposal,rearmGary);assert.equal(calls,1);assert.equal(JSON.stringify(save),raw);
});


test("the captured real AI rearm reply resolves and reloads with original wounds and friendship",()=>{
  const save=rearmSave(),before=restoreSave(save)!;assert.ok(validProposal(live.proposal));
  const p=live.proposal;assert.ok(checkProposal(before,p).ok);
  const updated=placementStep(save,p),after=restoreSave(updated)!;
  assert.ok(!after.combat!.disarmed.includes("gary"));assert.equal(after.turn,before.turn+1);
  assert.deepEqual(after.combat!.health,before.combat!.health);assert.deepEqual(after.things,before.things);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(updated))),after);
  assert.ok(readJourney(updated)!.memory.events.some(e=>e.key==="rearmed:gary"));
});
