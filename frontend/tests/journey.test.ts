import { providerInputText } from "./helpers/provider-request";
import assert from "node:assert/strict";
import test from "node:test";
import { here, aiContext, chance, checkProposal, initialWorld, resolve, restoreSave, travelProposal, roomConditions, echoKnowledge, type World, type Proposal } from "../app/living-dungeon/journey/engine";
import { effect, fixture, loan, open, pack, proposal, rescue, wait } from "./fixtures/journey";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
const act = (w: World, p: Proposal, roll = 0) => {
 const raw = JSON.stringify(w), preview = checkProposal(w,p); assert.equal(preview.ok,true,preview.reason);
 const result = resolve(w,p,roll); assert.deepEqual(result.changes,result.success ? preview.changes : preview.failureChanges); assert.equal(JSON.stringify(w),raw); return result.world;
};
const thing = (w: World,id: string) => w.things.find(t => t.id===id)!;
const start = () => initialWorld("journey-test-new");
test("four rooms preserve real possessions, promises and construction through exact save replay and final escape", () => {
 const save=fixture(3); let w=restoreSave(save)!; assert.equal(w.room,3); assert.equal(w.won,false);
 assert.equal(here(w).some(t=>t.name==="Cloaked screen"),true); assert.equal(thing(w,"canvas").room,"party"); assert.equal(thing(w,"gary").room,0);
 assert.equal(w.agreements.find(a=>a.condition==="return-key")!.status,"kept"); assert.equal(w.agreements.find(a=>a.condition==="no-fire")!.status,"active");
 for(const p of [open("echo-door"),travelProposal(w,4)]) { w=act(w,p); save.entries.push({proposal:p,roll:0}); }
 assert.equal(w.won,true); assert.equal(w.agreements.every(a=>a.status==="kept"),true); assert.equal(w.agreements.find(a=>a.condition==="no-fire")!.resolvedAt,w.turn); assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
});
test("travel needs a real adjacent open passage and freed Milo; positioning alone never leaves the room", () => {
 const w=start(); assert.equal(checkProposal(w,travelProposal(w,1)).ok,false);
 let freed=act(act(w,loan),rescue); assert.equal(freed.won,false); assert.equal(freed.room,0);
 assert.equal(checkProposal(freed,travelProposal(freed,3)).ok,false);
 assert.equal(checkProposal(freed,{...travelProposal(freed,1),effects:[...travelProposal(freed,1).effects,effect({kind:"move",target:"bell",place:"player"})]}).ok,false);
 freed=act(freed,travelProposal(freed,1)); assert.equal(freed.room,1); assert.equal(thing(freed,"milo").place,"entry");
});
test("left-behind items are inaccessible but survive backtracking; containers do not refill", () => {
 let w=act(act(start(),loan),rescue);
 w=act(w,proposal([effect({kind:"pour",target:"cloth",materials:["water-jug"]})]));
 w=act(w,travelProposal(w,1)); assert.equal(here(w).some(t=>t.id==="water-jug"),false);
 for(const p of [proposal([effect({kind:"move",target:"bell",place:"player"})]),proposal([effect({kind:"craft",materials:["planks"],name:"Lever",traits:["wooden"],text:"A lever."})]),proposal([effect({target:"gary",text:"Hello from a different room"})]),proposal([effect({kind:"move",target:"cheese",place:"gary"})])]) assert.equal(checkProposal(w,p).ok,false);
 w=act(w,travelProposal(w,0)); assert.equal(thing(w,"water-jug").water,1); assert.equal(thing(w,"cloth").tags.includes("wet"),true);
 w=act(w,proposal([effect({kind:"move",target:"water-jug",place:"player"})])); w=act(w,travelProposal(w,1)); assert.equal(thing(w,"water-jug").room,"party"); assert.equal(roomConditions(w).water,3);
});
test("wrapped possessions travel together and cannot be used twice or detached from another room", () => {
 let w=act(act(start(),loan),rescue);
 w=act(w,proposal([effect({kind:"muffle",target:"bell",materials:["cloth"]}),effect({kind:"move",target:"bell",place:"player"})]));
 w=act(w,travelProposal(w,1)); assert.equal(thing(w,"cloth").room,"party"); assert.equal(thing(w,"cloth").place,"player");
 assert.equal(checkProposal(w,proposal([effect({kind:"craft",materials:["cloth"],name:"Wrap",traits:["cloth"],text:"Reusable wrap."})])).ok,false);
 w=act(w,proposal([effect({kind:"detach",target:"cloth"})])); assert.equal(w.attachments.length,0);
});
test("Gary's long promise follows the party and a later fire breaches it without erasing earlier kept terms", () => {
 let w=restoreSave(fixture(1))!;
 w=act(w,proposal([effect({kind:"tag",target:"canvas",tag:"burning",enabled:true})]));
 assert.equal(w.agreements.find(a=>a.condition==="no-fire")!.status,"broken"); assert.equal(w.agreements.find(a=>a.condition==="return-key")!.status,"kept"); assert.equal(w.garyPermission,false); assert.equal(w.alert,1);
 let borrowed=act(start(),loan); borrowed=act(borrowed,proposal([effect({kind:"tag",target:"milo",tag:"bound",enabled:false}),effect({kind:"tag",target:"door",tag:"open",enabled:true})]));
 borrowed=act(borrowed,travelProposal(borrowed,1)); assert.equal(borrowed.agreements.find(a=>a.condition==="return-key")!.status,"broken"); assert.equal(thing(borrowed,"key").place,"player");
});
test("visible reports arrive after two actual turns; closing the conduit stops pending but never delivered reports", () => {
 let w=restoreSave(fixture(2))!;
 const fire=proposal([effect({kind:"tag",target:"archive-boards",tag:"burning",enabled:true})]);
 w=act(w,fire); assert.equal(w.reports[0].status,"pending"); assert.deepEqual(echoKnowledge(w),[]);
 const stopped=act(w,proposal([effect({kind:"tag",target:"conduit",tag:"open",enabled:false})])); assert.equal(stopped.reports[0].status,"stopped"); assert.deepEqual(echoKnowledge(stopped),[]);
 w=act(w,wait); assert.equal(w.reports[0].status,"pending");
 w=act(w,{...open("archive-door"),risk:"bold"},99); assert.equal(w.reports[0].status,"sent"); assert.equal(thing(w,"archive-boards").tags.includes("broken"),true);
 w=act(w,proposal([effect({kind:"tag",target:"conduit",tag:"open",enabled:false})])); assert.deepEqual(echoKnowledge(w),["fire"]);
});
test("construction reports create a concrete Echo countermeasure only after delivery, including across travel", () => {
 let w=restoreSave(fixture(2))!;
 const build=proposal([effect({kind:"craft",materials:["archive-boards","canvas"],name:"Second screen",traits:["wooden","cloth","portable","barrier"],text:"Wooden screen.",place:"player"})]);
 w=act(w,build); assert.equal(w.reports[0].status,"pending"); w=act(w,open("archive-door")); w=act(w,travelProposal(w,3));
 assert.equal(w.reports[0].status,"sent"); assert.equal(chance(w,open("echo-door")),55);
 const unknown=structuredClone(w);unknown.reports=[];assert.equal(chance(unknown,open("echo-door")),70);
});
test("darkness hides construction from the witness", () => {
 let w=restoreSave(fixture(2))!;
 w=act(w,proposal([effect({kind:"pour",target:"archive-torch",materials:["water-jug"]})]));
 w=act(w,proposal([effect({kind:"craft",materials:["archive-boards"],name:"Lever",traits:["wooden","portable","tool"],text:"A wooden lever.",place:"player"})]));assert.equal(w.reports.length,0);
});
test("the witness sees the actual order within one attempt, including earlier darkness and distraction", () => {
 const w=restoreSave(fixture(2))!;
 const build=effect({kind:"craft",materials:["archive-boards"],name:"Lever",traits:["wooden","portable","tool"],text:"A wooden lever.",place:"player"});
 const dark=effect({kind:"pour",target:"archive-torch",materials:["water-jug"]});
 assert.equal(act(w,proposal([dark,build])).reports.length,0);
 assert.equal(act(w,proposal([build,dark])).reports[0].status,"pending");
 const distracted=act(w,proposal([effect({kind:"sound",target:"bell"}),build],{risk:"uncertain"}));
 assert.equal(distracted.reports.length,0);
 assert.equal(thing(distracted,"witness").tags.includes("distracted"),true);
});
test("a failed action cannot create a report or consume a resource, but time still passes", () => {
 let w=restoreSave(fixture(2))!;const water=thing(w,"water-jug").water;
 w=act(w,proposal([effect({kind:"pour",target:"archive-torch",materials:["water-jug"]})],{risk:"bold"}),99);
 assert.equal(w.reports.length,0);assert.equal(thing(w,"water-jug").water,water);assert.equal(roomConditions(w).dark,false);
});
test("AI gets only present things plus real persistent context and cannot mutate the submitted save", async () => {
 journeyAiInternals.clearCache();const save=fixture(1),raw=JSON.stringify(save);let calls=0;
 const request=()=>new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Ask Kevin about our earlier choices",requestId:"journey-request-test"})});
 const response=await handleJourney(request(),{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async(_url,init)=>{calls++;const body=JSON.parse(String(init?.body)),ctx=JSON.parse(providerInputText(body)).world;
 assert.equal(ctx.currentRoom.index,1);assert.equal(ctx.things.some((t:{id:string})=>t.id==="gary"||t.id==="echo"),false);assert.ok(ctx.history.events.some((event:{kind:string;room:number})=>event.kind==="rescue"&&event.room===0));assert.ok(ctx.agreements.length);
 return Response.json({status:"completed",output_text:JSON.stringify(proposal([effect({target:"kevin",text:"You returned the key and brought your screen."})]))});}) as typeof fetch});
 assert.equal((await response.json()).source,"ai");assert.equal(calls,1);assert.equal(JSON.stringify(save),raw);
 assert.equal(aiContext(restoreSave(save)!).things.some(t=>t.id==="echo"),false);
 assert.equal(restoreSave({...save,version:5}),null);assert.equal(restoreSave({...save,entries:[...save.entries,{proposal:pack,roll:0}]}),null);
});
test("the new API rejects an AI action against an absent person instead of returning a playable proposal", async () => {
 journeyAiInternals.clearCache();const save=fixture(1);
 const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Talk to Gary from Kevin's room",requestId:"journey-offroom-test"})});
 const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async()=>Response.json({status:"completed",output_text:JSON.stringify(proposal([effect({target:"gary",text:"I magically hear you"})]))})) as typeof fetch});
 const body=await response.json();assert.equal(body.proposal.status,"clarify");assert.deepEqual(body.proposal.effects,[]);assert.match(body.proposal.reason,/not in this room/);
});
test("incomplete provider replies remain unplayable and have a safe diagnostic without exposing provider content", async () => {
 journeyAiInternals.clearCache();const save=fixture(0),raw=JSON.stringify(save);
 const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Ask Milo a question",requestId:"journey-incomplete-test"})});
 const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async()=>Response.json({status:"incomplete",output_text:"private provider details"})) as typeof fetch});
 const body=await response.json();assert.equal(body.failureCode,"incomplete");assert.equal(body.proposal,null);assert.equal(body.source,"unavailable");assert.equal(JSON.stringify(body).includes("private provider"),false);assert.equal(JSON.stringify(save),raw);
});
test("AI cannot reoffer existing active terms or negotiate with Gary from a later room", async () => {
 const first={version:1 as const,runId:"active-promises-ai-test",entries:[{proposal:{...loan,agreements:["return-key","no-fire","spare-gary"] as const},roll:0}]};
 for (const save of [first,fixture(1)]) {
  journeyAiInternals.clearCache();
  const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Carry out our existing plan without new promises",requestId:"journey-agreements-test"})});
  const response=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async(_url,init)=>{
   const body=JSON.parse(String(init?.body)),shape=body.text.format.schema.properties;
   assert.equal(shape.agreements.maxItems,0);assert.equal(shape.garyDecision.enum.includes("accepts-deal"),false);
   return Response.json({status:"completed",output_text:JSON.stringify(wait)});
  }) as typeof fetch});
  assert.equal((await response.json()).source,"ai");
 }
});
