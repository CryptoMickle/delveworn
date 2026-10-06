import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import captures from "./fixtures/milo-collaboration-live.json";
import {checkProposal,resolve,restoreSave,type Save,type Proposal,type World,validProposal} from "../app/living-dungeon/journey/engine";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {itemOwner} from "../app/living-dungeon/journey/item-agreements";
import {handleJourney,journeyAiInternals} from "../app/living-dungeon/journey/ai.server";
import {requestedCollaboration,collaborationIssue,collaborationPoint,authorizesCollaboration} from "../app/living-dungeon/journey/milo-collaboration";
import {effect as e,proposal as p} from "./fixtures/journey";
const rows=captures as unknown as {request:{save:Save;text:string;conversation:unknown;requestId:string};proposal:Proposal;roll:number;scene:unknown}[];
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
const digest=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const alongside=()=>e({kind:"help",target:"milo",name:"alongside",place:"player"});
function action(index:number) {const a=structuredClone(rows[index].proposal);if(index===0)a.effects.find(e=>e.kind==="fit-repair")!.kind="assist-repair";else a.effects.unshift(alongside());return a;}
const oldHashes=[
 ["03428497fbff5d30a455216278ab91a8ffa84a893eafca12ed316554c9b179de","03df2ea01b367939b5d49cf9ada7091c16e8d53d7c38716654d1c5a84bd415c1"],
 ["82656810908ab2a89878de63cc5a68bb4863dc60c330ac99d6bf06e6bc45f6f2","96f90ee3f8089e970930ccfe0939838c3f70e91955ceae4a3e056d3411583b0b"],
];
for(const [i,row] of rows.entries())test(`captured historical ${i} world, memory and actual recorded roll remain exact`,()=>{
 const save={...row.request.save,entries:[...row.request.save.entries,{proposal:row.proposal,roll:row.roll,scene:row.scene}]} as Save;
 assert.equal(digest(restoreSave(save)),oldHashes[i][0]);assert.equal(digest(readJourney(save)!.memory),oldHashes[i][1]);
});

test("chosen repair has both checked approaches and Milo support before completion, one fitted part, unchanged owner and reload",()=>{
 const save=rows[0].request.save,before=restoreSave(save)!,proposal=action(0),raw=JSON.stringify(before);
 assert.equal(validProposal(proposal),true);assert.equal(checkProposal(before,proposal).ok,true);
 const out=resolve(before,proposal,rows[0].roll),turn=stageRoomTurn(before,proposal,out);
 assert.equal(out.success,true);assert.equal(out.world.turn,before.turn+1);
 const support=turn.beats.findIndex(b=>b.target==="milo"&&b.text.startsWith("Milo steadies"));
 const completed=turn.beats.findIndex(b=>b.target==="stores-door"&&b.condition?.tag==="broken"&&b.condition.enabled===false);
 assert.ok(support>0&&completed>support);
 for(const actor of ["player","milo"]) {
  assert.ok(turn.beats.slice(0,support).some(b=>b.kind==="approach"&&b.target===actor));
  assert.ok(floorDistance(point(turn.beats[support].frame!,actor),collaborationPoint(turn.beats[support].frame!,proposal.effects[0]))<=11.1);
 }
 assert.ok(thing(turn.beats[support].frame!,"stores-door").tags.includes("broken"));
 assert.equal(out.world.attachments.filter(a=>a.material==="stores-boards").length,1);
 assert.equal(thing(out.world,"hammer").place,"player");assert.equal(itemOwner(out.world,"hammer"),itemOwner(before,"hammer"));
 const next:Save={...save,entries:[...save.entries,{proposal,roll:rows[0].roll,scene:turn.positions}]};
 const replay=restoreSave(JSON.parse(JSON.stringify(compactSave(next))))!;
 assert.equal(thing(replay,"stores-door").tags.includes("broken"),false);assert.deepEqual(point(replay,"milo"),turn.positions!.milo);
 const event=readJourney(next)!.memory.events.find(x=>x.kind==="route"&&x.subjects.includes("stores-door"))!;
 assert.match(event.text,/Milo steadied the part/);assert.match(event.text,/Kevin’s spare hammer/);
 assert.equal(JSON.stringify(before),raw);
});

test("uncertain joint work can fail after both approaches without fitting a part or recording completion",()=>{
 const before=restoreSave(rows[0].request.save)!,proposal={...action(0),risk:"uncertain" as const},out=resolve(before,proposal,99),turn=stageRoomTurn(before,proposal,out);
 assert.equal(out.success,false);assert.ok(thing(out.world,"stores-door").tags.includes("broken"));
 assert.ok(turn.beats.some(b=>b.text.startsWith("Milo steadies")));assert.ok(!out.world.attachments.some(a=>a.material==="stores-boards"));
 assert.equal(thing(out.world,"hammer").place,"player");assert.equal(itemOwner(out.world,"hammer"),"kevin");
});

for(const reason of ["absent","chained","defeated","player bound","fight","wrong tool","owned tool","occupied part","unreachable"] as const)test(`joint repair rejects ${reason} without state mutation or implicit substitute`,()=>{
 const w=restoreSave(rows[0].request.save)!,proposal=action(0);
 if(reason==="absent")thing(w,"milo").room=0;
 if(reason==="chained")thing(w,"milo").tags.push("bound");
 if(reason==="defeated")w.combat={health:{milo:0},disarmed:[],engaged:[],surrendered:[],openingTurn:null};
 if(reason==="player bound")thing(w,"player").tags.push("bound");
 if(reason==="fight"){w.combat={health:{},disarmed:[],engaged:["kevin"],surrendered:[],openingTurn:null};thing(w,"kevin").tags=thing(w,"kevin").tags.filter(t=>t!=="friendly");}
 if(reason==="wrong tool")proposal.effects[0].materials[1]="cheese";
 if(reason==="owned tool")thing(w,"hammer").place="kevin";
 if(reason==="occupied part")w.attachments.push({material:"stores-boards",target:"bell",mode:"brace"});
 if(reason==="unreachable")w.actors={...w.actors,milo:{left:-20,top:-20}};
 const raw=JSON.stringify(w);assert.equal(checkProposal(w,proposal).ok,false);assert.equal(JSON.stringify(w),raw);
});

test("joint repair replaces an earlier helper job without delivering or resuming its unrelated carried item",()=>{
 const w=restoreSave(rows[0].request.save)!;
 thing(w,"water-jug").place="milo";thing(w,"water-jug").room="party";
 w.helper={item:"water-jug",room:w.room,phase:"returning",status:"working",message:"Bringing water",started:w.turn};
 w.company={status:"following",room:w.room,message:"Following",started:w.turn,beforeInteraction:true};
 const out=resolve(w,action(0),0);
 assert.equal(out.world.helper?.status,"cancelled");assert.equal(out.world.company?.status,"ended");assert.equal(thing(out.world,"water-jug").place,"milo");
 assert.match(out.changes.join(" "),/stops his previous task/);assert.equal(out.world.things.filter(t=>t.id==="water-jug").length,1);
 const waited=resolve(out.world,p([e({kind:"wait"})]),0).world;assert.equal(waited.helper?.status,"cancelled");assert.equal(thing(waited,"water-jug").place,"milo");
});

test("explicit joint work recalls a waiting Milo and preserves the checked support position",()=>{
 const w=restoreSave(rows[0].request.save)!;
 w.miloWaiting={room:w.room,point:point(w,"milo")};w.company={status:"waiting",room:w.room,started:w.turn,message:"Waiting"};
 const out=resolve(w,action(0),0),turn=stageRoomTurn(w,action(0),out);
 assert.equal(out.success,true);assert.equal(out.world.miloWaiting,undefined);assert.equal(out.world.company?.status,"ended");
 assert.deepEqual(point(out.world,"milo"),turn.positions!.milo);
 assert.ok(floorDistance(point(out.world,"milo"),collaborationPoint(out.world,action(0).effects[0]))<=11.1);
});

test("alongside reaches the player before the actual conduit closure and records the real two turns",()=>{
 const before=restoreSave(rows[1].request.save)!,proposal=action(1),out=resolve(before,proposal,rows[1].roll),turn=stageRoomTurn(before,proposal,out);
 assert.equal(out.success,true);assert.equal(out.world.turn,before.turn+2);assert.equal(out.world.company?.beforeInteraction,true);
 const closed=turn.beats.findIndex(b=>b.kind==="closed"&&b.target==="conduit");assert.ok(closed>0);
 const prior=turn.beats.slice(0,closed),player=prior.findLastIndex(b=>b.kind==="approach"&&b.target==="player");
 assert.ok(prior.slice(player+1).some(b=>b.kind==="approach"&&b.target==="milo"));
 assert.ok(floorDistance(point(turn.beats[closed].frame!,"milo"),point(turn.beats[closed].frame!,"player"))<=12.1);
 const next:Save={...rows[1].request.save,entries:[...rows[1].request.save.entries,{proposal,roll:rows[1].roll,scene:turn.positions}]};
 const replay=restoreSave(JSON.parse(JSON.stringify(compactSave(next))))!;assert.equal(replay.company?.beforeInteraction,true);assert.deepEqual(point(replay,"milo"),turn.positions!.milo);
});

test("already following can upgrade during the interaction without a duplicate order turn; already alongside needs no order",()=>{
 const w=restoreSave(rows[1].request.save)!;w.company={status:"following",room:w.room,started:w.turn,message:"Following"};
 const upgraded=resolve(w,action(1),0);assert.equal(upgraded.success,true);assert.equal(upgraded.world.turn,w.turn+1);assert.equal(upgraded.world.company?.beforeInteraction,true);
 const now=structuredClone(w);now.company!.beforeInteraction=true;
 const single=resolve(now,rows[1].proposal,0);assert.equal(single.world.turn,now.turn+1);assert.equal(collaborationIssue(now,rows[1].proposal,rows[1].request.text),"");
 assert.equal(checkProposal(now,p([alongside()])).ok,false,"duplicate orders are rejected");
});

test("waiting or cancellation ends alongside and a later ordinary shutter action does not move Milo",()=>{
 for(const name of ["stay","cancel"]){
  let w=restoreSave(rows[1].request.save)!;w=resolve(w,p([alongside()]),0).world;
  w=resolve(w,p([e({kind:"help",target:"milo",name,place:"player"})]),0).world;const feet=point(w,"milo");
  const out=resolve(w,rows[1].proposal,0);assert.deepEqual(point(out.world,"milo"),feet);
 }
});

for(const request of ["Can Milo hold the boards while I repair the ramp?","I told Milo to hold the boards earlier. Repair the ramp.","If Milo holds the boards, I might repair the ramp.","Do not ask Milo to help repair the ramp.","I am thinking about asking Milo to hold the boards for a repair.","Close the conduit without Milo.","Did I ask Milo to keep beside me earlier?"])
 test(`no new helper intent from ${request}`,()=>assert.equal(requestedCollaboration(request),undefined));

test("fresh helper coverage rejects omitted participation rather than accepting unsupported prose",()=>{
 for(const [i,row] of rows.entries()){
  const w=restoreSave(row.request.save)!;assert.ok(collaborationIssue(w,row.proposal,row.request.text));assert.equal(collaborationIssue(w,action(i),row.request.text),"");
 }
 assert.ok(collaborationIssue(restoreSave(rows[0].request.save)!,action(0),"Repair the ramp with the boards and hammer."));
});

async function fakeAttempt(index:number,repeatOmission=false){
 const row=rows[index];journeyAiInternals.clearCache();let calls=0;
 const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify(row.request)});
 const reply=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",timeoutMs:30000,fetchImpl:async(_url,init)=>{
  const body=JSON.parse(String(init?.body));assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes("assist-repair"));
  assert.match(providerInstructionsText(body),/repair help is optional and physical/);calls++;
  if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once:[\s\S]*explicitly asked Milo/);
  return Response.json({status:"completed",output_text:JSON.stringify(calls===1||repeatOmission?row.proposal:action(index))});
 }});return {reply:await reply.json(),calls};
}
for(const index of [0,1])test(`exact live ${index} omission uses one free bounded interpretation repair and then actual execution`,async()=>{
 const {reply,calls}=await fakeAttempt(index);assert.equal(calls,2);assert.equal(reply.source,"ai");assert.deepEqual(reply.proposal,action(index));
 assert.equal(resolve(restoreSave(rows[index].request.save)!,reply.proposal,rows[index].roll).success,true);
});
test("a second omission returns an honest clarification with no executable fallback or third call",async()=>{
 const {reply,calls}=await fakeAttempt(0,true);assert.equal(calls,2);assert.equal(reply.proposal.status,"clarify");assert.deepEqual(reply.proposal.effects,[]);assert.match(reply.proposal.reason,/explicitly asked Milo/);
});

for(const request of ["Milo, lend me a hand fixing the pump with this patch and hammer.","With Milo helping, mend the winch.","Milo, hold this brace in place while I hammer the ramp back together.","Ask Milo to support the boards while I repair the ramp with the hammer."])
 test(`explicit creative repair authorization remains valid: ${request}`,()=>{
  assert.equal(authorizesCollaboration(request),true);
  assert.equal(collaborationIssue(restoreSave(rows[0].request.save)!,action(0),request),"");
 });
test("alongside approaches before an actual conversation rather than after the reply",()=>{
 const before=restoreSave(rows[1].request.save)!;
 before.company={status:"following",room:before.room,started:before.turn,message:"Following",beforeInteraction:true};
 const proposal=p([e({kind:"say",target:"witness",text:"The shutter is still open."})]),out=resolve(before,proposal,0),turn=stageRoomTurn(before,proposal,out);
 const dialogue=turn.beats.findIndex(b=>b.kind==="speech");
 assert.ok(turn.beats.slice(0,dialogue).some(b=>b.kind==="approach"&&b.target==="milo"));
 assert.ok(floorDistance(point(turn.beats[dialogue].frame!,"milo"),point(turn.beats[dialogue].frame!,"player"))<=12.1);
});

for(const kind of ["operate","toll"] as const)test(`alongside ${kind} uses pre-opening routes and reaches handover before the gate effect`,()=>{
 const w=restoreSave(rows[1].request.save)!;w.company={status:"following",room:w.room,started:w.turn,message:"Alongside",beforeInteraction:true};
 const effect=kind === "operate" ? e({kind:"operate",target:"archive-door",name:"witness",tag:"open",enabled:true}) : e({kind:"agreement",target:"witness",name:"gate-toll",materials:["cheese","archive-door"]});
 const proposal=p([effect],{risk:"uncertain"});assert.equal(checkProposal(w,proposal).ok,true);
 const out=resolve(w,proposal,0),turn=stageRoomTurn(w,proposal,out),opened=turn.beats.findIndex(b=>b.kind==="open"&&b.target==="archive-door");
 assert.ok(opened>=0);assert.ok(turn.beats.slice(0,opened).some(b=>b.kind==="approach"&&b.target==="milo"));
 const frame=turn.beats[opened].frame!;assert.ok(floorDistance(point(frame,"milo"),point(frame,"player"))<=12.1);
});

test("an old fit-repair name remains inert; new collaboration is a different formerly rejected kind",()=>{
 const w=restoreSave(rows[0].request.save)!,legacy=structuredClone(rows[0].proposal);legacy.effects[0].name="with-milo";
 const out=resolve(w,legacy,rows[0].roll);assert.deepEqual(point(out.world,"milo"),point(w,"milo"));
 assert.equal(stageRoomTurn(w,legacy,out).beats.some(b=>b.text.startsWith("Milo steadies")),false);
});
