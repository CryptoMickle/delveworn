import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import {newLivingSave,restoreSave,checkProposal,resolve,validProposal,type World} from "../app/living-dungeon/journey/engine";
import live from "./fixtures/rope-release-live.json";
import {groundedRelease} from "../app/living-dungeon/journey/release-interpretation";
import {handleJourney,journeyAiInternals} from "../app/living-dungeon/journey/ai.server";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {ropeBoundSave,freePerson} from "./fixtures/rope-release";
import {expandedStep} from "./fixtures/expanded-journey";
import {effect as e,proposal as p} from "./fixtures/journey";

for(const person of ["milo","gary"])test(`untying ${person} uses the real rope, approaches them and preserves the saved past`,()=>{
  const save=ropeBoundSave(person),w=restoreSave(save)!,source=JSON.stringify(save);
  const raw=freePerson(person),unchanged=JSON.stringify(raw),action=groundedRelease(w,raw);
  assert.equal(action.effects[0].kind,"detach");assert.equal(action.effects[0].target,"rope");
  assert.equal(checkProposal(w,action).ok,true);
  const result=resolve(w,action,0),after=result.world;
  assert.equal(after.turn,w.turn+1);assert.ok(!after.things.find(t=>t.id===person)!.tags.includes("bound"));
  assert.equal(after.things.filter(t=>t.id==="rope").length,1);assert.equal(after.things.find(t=>t.id==="rope")!.place,"player");
  assert.equal(after.things.find(t=>t.id==="key")!.place,"gary");
  const playback=stageRoomTurn(w,action,result),freed=playback.beats.find(b=>b.kind==="free"&&b.target===person)!;
  assert.ok(freed?.frame);
  const layout=roomLayout(freed.frame!),player=layout.pointFor("player"),captive=layout.pointFor(person);
  assert.ok(Math.hypot(player.left-captive.left,player.top-captive.top)<25,"the player comes close to undo the binding");
  const next=expandedStep(save,action),memory=readJourney(next)!.memory;
  const event=memory.events.filter(event=>event.subjects.includes(person)&&(event.kind==="rescue"||event.kind==="condition")).at(-1)!;
  assert.equal(event.actor,"player");
  if(person==="milo"){assert.match(event.text,/untying Coil of rope/);assert.ok(event.subjects.includes("rope"));assert.ok(!event.subjects.includes("key"));}
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))),restoreSave(next));
  assert.equal(JSON.stringify(save),source);assert.equal(JSON.stringify(raw),unchanged);
});

test("a locked chain, an explicit tool, a destructive method or an earlier change is not silently replaced",()=>{
  const fresh=restoreSave(newLivingSave())!,raw=freePerson();
  assert.equal(groundedRelease(fresh,raw),raw);assert.equal(checkProposal(fresh,raw).ok,false);
  const w=restoreSave(ropeBoundSave())!;
  const withTool=p([{...raw.effects[0],materials:["hammer"]}]);
  assert.equal(groundedRelease(w,withTool),withTool);
  assert.equal(groundedRelease(w,raw,"Cut Milo's rope with my sword."),raw);
  const changed=p([e({kind:"detach",target:"rope"}),...raw.effects]);
  assert.equal(groundedRelease(w,changed),changed);
  const travelled=p([e({kind:"travel",name:"1"}),...raw.effects]);
  assert.equal(groundedRelease(w,travelled),travelled);
  const remote=structuredClone(w);remote.room=1;remote.things.find(t=>t.id==="milo")!.room=0;
  assert.equal(groundedRelease(remote,raw),raw);
});

test("a person's id is resolved only for a real attached rope; physical constraints still apply",()=>{
  const w=restoreSave(ropeBoundSave())!,raw=p([e({kind:"detach",target:"milo"})]);
  const action=groundedRelease(w,raw);assert.equal(action.effects[0].target,"rope");
  const tiedHands:World=structuredClone(w);tiedHands.things.find(t=>t.id==="player")!.tags.push("bound");
  assert.equal(checkProposal(tiedHands,groundedRelease(tiedHands,raw)).ok,false);
  const original=restoreSave(newLivingSave())!;
  assert.equal(groundedRelease(original,raw),raw);assert.equal(checkProposal(original,raw).ok,false);
});

test("a failed attempt to untie a guard grants no release or fabricated rescue memory",()=>{
  const save=ropeBoundSave("gary"),before=restoreSave(save)!;
  const action=groundedRelease(before,{...freePerson("gary"),risk:"uncertain"});
  const result=resolve(before,action,99);assert.equal(result.success,false);
  assert.ok(result.world.things.find(t=>t.id==="gary")!.tags.includes("bound"));
  const next={...save,entries:[...save.entries,{proposal:action,roll:99}]};
  const events=readJourney(next)!.memory.events.filter(event=>event.turn>before.turn);
  assert.equal(events.some(event=>event.kind==="rescue"||event.kind==="condition"&&/freed/.test(event.text)),false);
});

test("a fresh AI release is grounded without a paid repair and its context describes the rope",async()=>{
  const save=ropeBoundSave();journeyAiInternals.clearCache();let calls=0;
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Untie Milo and keep the rope.",requestId:"actual-rope-release"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:async(_url,init)=>{
    calls++;const body=JSON.parse(String(init?.body)),context=JSON.parse(providerInputText(body)).world;
    assert.match(providerInstructionsText(body),/use detach with the MATERIAL id/);
    assert.match(providerInstructionsText(body),/An actual rope restraint instead uses detach/);
    assert.ok(!providerInstructionsText(body).includes("Releasing Milo without the key requires"));
    assert.match(context.things.find((t:{id:string})=>t.id==="milo").description,/does not need the Iron key/);
    return Response.json({status:"completed",output_text:JSON.stringify(freePerson())});
  }});
  const reply=await response.json();assert.equal(reply.source,"ai");assert.equal(reply.proposal.status,"ready");
  assert.equal(reply.proposal.effects[0].kind,"detach");assert.equal(reply.proposal.effects[0].target,"rope");
  assert.equal(calls,1);assert.equal(checkProposal(restoreSave(save)!,reply.proposal).ok,true);
});

test("the actual AI release and its later recollection replay without an extra turn or invented resources",()=>{
  let save=ropeBoundSave();const before=restoreSave(save)!,source=JSON.stringify(save);
  for(const reply of live) {
    assert.ok(validProposal(reply.proposal));
    save=expandedStep(save,reply.proposal);
  }
  const after=restoreSave(save)!;
  assert.equal(after.turn,before.turn+1);
  assert.equal(after.things.find(t=>t.id==="key")!.place,"gary");
  assert.equal(after.things.find(t=>t.id==="rope")!.place,"player");
  assert.equal(after.things.filter(t=>t.id==="rope").length,1);
  assert.ok(!after.things.find(t=>t.id==="milo")!.tags.includes("bound"));
  const memory=readJourney(save)!.memory;
  assert.match(memory.events.filter(e=>e.kind==="rescue").at(-1)!.text,/untying Coil of rope/);
  assert.match(memory.words.at(-1)!.text,/coil is now in your satchel/);
  assert.notEqual(JSON.stringify(save),source);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(save)))),after);
});
