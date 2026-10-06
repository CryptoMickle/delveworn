import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import {checkProposal,resolve,restoreSave,newSave,aiContext,type World,type Proposal} from "../app/living-dungeon/journey/engine";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {contactRoute} from "../app/living-dungeon/journey/physical-contact";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {hasUnsupportedOutcomeClaim} from "../app/living-dungeon/journey/dialogue";
import {requestedOperatorIssue} from "../app/living-dungeon/journey/npc-operation";
import {newDeeperSave} from "../app/living-dungeon/journey/side-trip";
import {handleJourney,journeyAiInternals} from "../app/living-dungeon/journey/ai.server";
import {operatorSave,garyOpensGate} from "./fixtures/npc-operation";
import {placementStep} from "./fixtures/object-placement";
import {effect,proposal} from "./fixtures/journey";
import live from "./fixtures/npc-operation-live.json";
const world=()=>restoreSave(operatorSave())!;
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
const open=(w:World,id="door")=>w.things.find(t=>t.id===id)!.tags.includes("open");

test("both recorded real AI replies operate Gary's gate without moving the player, including reload",()=>{
 let save=operatorSave();const before=restoreSave(save)!;
 for(const [index,record]of live.cases.entries()){
  const p=record.proposal as Proposal,w=restoreSave(save)!,checked=checkProposal(w,p);assert.ok(checked.ok,checked.reason);
  assert.equal(requestedOperatorIssue(w,p,record.text),"");
  assert.ok(p.effects.some(e=>e.kind==="operate"&&e.name==="gary"&&e.enabled===(index===0)));
  save=placementStep(save,p);const after=restoreSave(save)!;
  assert.equal(open(after),index===0);assert.equal(after.turn,before.turn+index+1);
  assert.deepEqual(point(after,"player"),point(before,"player"));assert.deepEqual(after.combat,before.combat);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),after);
 }
});

test("Gary approaches and opens the gate in one turn, while the player stays put",()=>{
 const w=world(),raw=JSON.stringify(w);assert.ok(checkProposal(w,garyOpensGate).ok);assert.equal(JSON.stringify(w),raw);
 const r=resolve(w,garyOpensGate,0);
 assert.ok(open(r.world));assert.equal(r.world.turn,w.turn+1);
 assert.deepEqual(point(r.world,"player"),point(w,"player"));
 assert.notDeepEqual(point(r.world,"gary"),point(w,"gary"));
 assert.ok(floorDistance(point(r.world,"gary"),point(r.world,"door"))<=11.1);
 assert.deepEqual(r.world.combat,w.combat);assert.deepEqual(r.world.agreements,w.agreements);
 assert.equal(r.world.garyPermission,w.garyPermission);
 const stage=stageRoomTurn(w,garyOpensGate,r),walk=stage.beats.findIndex(b=>b.kind==="approach"&&b.target==="gary"),door=stage.beats.findIndex(b=>b.kind==="open"),speech=stage.beats.findIndex(b=>b.kind==="speech");
 assert.ok(walk>=0&&door>walk&&speech>door);
 assert.ok(!stage.beats.some(b=>b.kind==="approach"&&b.target==="player"));
 assert.equal(open(stage.beats[walk].frame!),false);assert.ok(open(stage.beats[door].frame!));assert.ok(open(stage.beats[speech].frame!));
 assert.equal(stage.beats[door].text,"Gary opened the gate");
});
test("ordinary player opening and old dialogue still replay as player actions",()=>{
 const w=world(),p=proposal([effect({kind:"tag",target:"door",tag:"open",enabled:true})]);
 const r=resolve(w,p,0);assert.notDeepEqual(point(r.world,"player"),point(w,"player"));assert.deepEqual(point(r.world,"gary"),point(w,"gary"));
 const old={...p,effects:[...p.effects,effect({kind:"say",target:"gary",text:"I've opened the gate."})]};
 assert.ok(checkProposal(w,old).ok,"Historical replay is not changed by new AI validation.");
 assert.ok(hasUnsupportedOutcomeClaim(w,old));assert.equal(hasUnsupportedOutcomeClaim(w,garyOpensGate),false);
 assert.ok(requestedOperatorIssue(w,p,"Ask Gary to open the exit gate."));assert.equal(requestedOperatorIssue(w,p,"Open the gate."),"");
 assert.equal(requestedOperatorIssue(w,garyOpensGate,"Gary, please open the gate."),"");
});
test("a refused request does not move the player or Gary, open the gate or stage a false reply",()=>{
 const w=world();w.things.find(t=>t.id==="gary")!.tags=[];
 // No continuing fight: this test is a wary guard refusing a request.
 w.combat!.engaged=[];
 assert.equal(checkProposal(w,garyOpensGate).ok,false);
 const p={...garyOpensGate,risk:"uncertain" as const},r=resolve(w,p,99);
 assert.equal(r.success,false);assert.equal(open(r.world),false);assert.deepEqual(point(r.world,"gary"),point(w,"gary"));assert.deepEqual(point(r.world,"player"),point(w,"player"));
 assert.ok(!stageRoomTurn(w,p,r).beats.some(b=>["approach","open","speech"].includes(b.kind)));
 const success=resolve(w,p,0);assert.ok(open(success.world));assert.ok(!success.world.things.find(t=>t.id==="gary")!.tags.includes("friendly"));assert.equal(success.world.garyPermission,false);
});
test("bound, defeated, absent and trapped operators cannot act through walls or teleport",()=>{
 for(const mutate of [
   (w:World)=>w.things.find(t=>t.id==="gary")!.tags.push("bound"),
   (w:World)=>{w.combat!.health.gary=0;},
   (w:World)=>{w.things.find(t=>t.id==="gary")!.room=1;},
 ]){const w=world();mutate(w);const raw=JSON.stringify(w);assert.equal(checkProposal(w,garyOpensGate).ok,false);assert.equal(JSON.stringify(w),raw);}
 const w=world();w.actors={...w.actors,gary:{left:50,top:50}};
 for(const [i,position]of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`block-${i}`,kind:"object",name:"Screen",description:"Tall screen.",room:0,place:"table",position,tags:["portable","barrier","wooden"]});
 assert.equal(contactRoute(w,"gary","door","object"),null);assert.equal(checkProposal(w,garyOpensGate).ok,false);
});
test("delegation respects broken gates, supports, other guards and actual route requirements",()=>{
 const w=world();w.things.find(t=>t.id==="door")!.tags.push("broken");assert.equal(checkProposal(w,garyOpensGate).ok,false);
 const supported=resolve(world(),garyOpensGate,0).world;supported.attachments.push({material:"planks",target:"door",mode:"brace"});
 assert.equal(checkProposal(supported,proposal([effect({kind:"operate",name:"gary",target:"door",tag:"open",enabled:false})])).ok,false);
 const guarded=world();guarded.things.find(t=>t.id==="milo")!.tags=[];guarded.things.find(t=>t.id==="gary")!.tags=[];guarded.combat!.engaged=[];
 const milo=proposal([effect({kind:"operate",name:"milo",target:"door",tag:"open",enabled:true})]);
 assert.equal(checkProposal(guarded,milo).ok,false);assert.equal(checkProposal(guarded,{...milo,risk:"bold"}).ok,true);
 for(const target of ["conduit","torch","key","echo-door"])assert.equal(checkProposal(world(),proposal([effect({kind:"operate",name:"gary",target,tag:"open",enabled:true})])).ok,false);
 assert.equal(checkProposal(restoreSave(newSave())!,garyOpensGate).ok,false);
 const flooded=restoreSave(newDeeperSave())!;flooded.room=6;flooded.things.find(t=>t.id==="milo")!.tags=[];
 const blocked=checkProposal(flooded,proposal([effect({kind:"operate",name:"milo",target:"works-exit",tag:"open",enabled:true})]));
 assert.equal(blocked.ok,false);assert.match(blocked.reason,/Floodwater/);
});
test("Milo stops following or fetching when explicitly asked to operate a gate",()=>{
 const w=world();w.things.find(t=>t.id==="milo")!.tags=[];
 w.company={status:"following",room:0,started:w.turn,message:"Following you."};
 w.helper={item:"bell",room:0,phase:"collecting",status:"working",started:w.turn,message:"Fetching the bell."};
 const p=proposal([effect({kind:"operate",target:"door",name:"milo",tag:"open",enabled:true})]),r=resolve(w,p,0);
 assert.equal(r.world.company!.status,"ended");assert.equal(r.world.helper!.status,"cancelled");assert.ok(open(r.world));
 assert.ok(floorDistance(point(r.world,"milo"),point(r.world,"door"))<=11.1);
 assert.deepEqual(point(r.world,"player"),point(w,"player"));assert.equal(r.world.things.find(t=>t.id==="bell")!.place,w.things.find(t=>t.id==="bell")!.place);
});
test("a bound player can ask Gary for help; closing the gate releases Milo's temporary hold",()=>{
 const w=world();w.things.find(t=>t.id==="player")!.tags.push("bound");
 const opened=resolve(w,garyOpensGate,0).world;assert.ok(open(opened));assert.deepEqual(point(opened,"player"),point(w,"player"));
 opened.things.find(t=>t.id==="milo")!.tags=[];
 opened.helper={kind:"hold",target:"door",item:"rope",room:0,phase:"holding",status:"working",started:opened.turn,message:"Holding the gate."};
 const after=resolve(opened,proposal([effect({kind:"operate",name:"gary",target:"door",tag:"open",enabled:false})]),0).world;
 assert.equal(open(after),false);assert.equal(after.helper!.status,"cancelled");
});
test("the same actor-aware action works for the Witness and closes the gate without moving the player",()=>{
 const w=world();w.room=2;delete w.actors;delete w.navigation;w.things.find(t=>t.id==="witness")!.tags.push("friendly");
 const p=proposal([effect({kind:"operate",name:"witness",target:"archive-door",tag:"open",enabled:true})]);
 let r=resolve(w,p,0);assert.ok(open(r.world,"archive-door"));assert.deepEqual(point(r.world,"player"),point(w,"player"));
 const before=r.world;r=resolve(before,{...p,effects:p.effects.map(e=>({...e,enabled:false}))},0);
 assert.equal(open(r.world,"archive-door"),false);assert.deepEqual(point(r.world,"player"),point(before,"player"));
});
test("actor, position and opened gate survive reload and archive packing without changing older history",()=>{
 let save=operatorSave();const old=JSON.stringify(save);
 save=placementStep(save,garyOpensGate);const after=restoreSave(save)!;
 assert.equal(JSON.stringify({...save,entries:save.entries.slice(0,-1)}),old);
 assert.equal(open(restoreSave(JSON.parse(old))!),false);assert.ok(open(after));
 for(let i=0;i<50;i++)save=placementStep(save,proposal([effect({kind:"reflect",target:"player",text:"Gary opened the gate."})]));
 const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
 const event=readJourney(packed)!.memory.events.find(e=>e.key==="condition:door:open:true");
 assert.equal(event?.actor,"gary");assert.match(event!.text,/Gary opened/);assert.ok(event!.subjects.includes("gary"));
});
test("AI repairs a player action into Gary's action, instead of merely rewriting the misleading dialogue",async()=>{
 journeyAiInternals.clearCache();let calls=0;const save=operatorSave(),raw=JSON.stringify(save);
 const wrong:Proposal={...garyOpensGate,effects:garyOpensGate.effects.map(e=>e.kind==="operate"?{...e,kind:"tag",name:""}:e)};
 const response=await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Ask Gary to open the exit gate.",requestId:"operator-test"})}),{
 env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",
 fetchImpl:(async(_url,init)=>{
  const request=JSON.parse(String(init?.body));calls++;
  assert.ok(request.text.format.schema.properties.effects.items.properties.kind.enum.includes("operate"));
  assert.equal(JSON.parse(providerInputText(request)).world.npcOperations.gate,"door");
  if(calls===2)assert.match(providerInstructionsText(request),/Use operate with that NPC as name/);
  return Response.json({status:"completed",output_text:JSON.stringify(calls===1?wrong:garyOpensGate)});
 }) as typeof fetch});
 const body=await response.json();assert.equal(body.source,"ai");assert.deepEqual(body.proposal,garyOpensGate);assert.equal(calls,2);assert.equal(JSON.stringify(save),raw);
 assert.equal(aiContext(restoreSave(save)!).npcOperations!.gate,"door");
});
