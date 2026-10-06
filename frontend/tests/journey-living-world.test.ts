import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import { roomLayout } from "../app/living-dungeon/journey/scene-layout";
import test from "node:test";
import assert from "node:assert/strict";
import { newLivingSave, newSave, restoreSave, resolve, checkProposal, walkingSave, travelProposal, chance, type World, type Save } from "../app/living-dungeon/journey/engine";
import { effect, proposal } from "./fixtures/journey";
import { functionsFor, screened } from "../app/living-dungeon/journey/living-world";
import { spokenOutcome } from "../app/living-dungeon/journey/voice-copy";
import { currentGoal } from "../app/living-dungeon/journey/presentation";
import { actionBinding, validConversation } from "../app/living-dungeon/journey/conversation";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
const fresh=()=>restoreSave(newLivingSave())!;
const move=(target:string,place:"player"|"gary"|"gate"|"table"|"kevin")=>effect({kind:"move",target,place});
const tag=(target:string,value:"bound"|"open"|"friendly"|"disguised",enabled=true)=>effect({kind:"tag",target,tag:value,enabled});
const step=(w:World,e:ReturnType<typeof effect>[],risk:"safe"|"uncertain"|"bold"="safe",roll=0)=>resolve(w,proposal(e,{risk}),roll);
function stores(){let w=fresh();w=resolve(w,proposal([move("key","player")],{risk:"uncertain",garyDecision:"accepts-deal",agreements:["return-key"]}),0).world;w=step(w,[tag("milo","bound",false),move("key","gary"),tag("door","open")]).world;return resolve(w,travelProposal(w,1),0).world;}

test("new rules are opt-in by save version; historical saves retain atomic timing and room layout",()=>{
 const old=restoreSave(newSave())!,freshWorld=fresh();assert.equal(old.living,undefined);assert.ok(freshWorld.living);
 const p=proposal([move("cloth","player"),move("rope","player")]);
 assert.equal(resolve(old,p,0).world.turn,1);assert.equal(resolve(freshWorld,p,0).world.turn,2);
 assert.ok(!old.things.find(t=>t.id==="stores-door")!.tags.includes("broken"));assert.ok(freshWorld.things.find(t=>t.id==="stores-door")!.tags.includes("broken"));
});
test("successful earlier steps survive a later failed attempt",()=>{
 const w=fresh(),p=proposal([move("cloth","player"),tag("gary","friendly")],{risk:"uncertain"});
 const r=resolve(w,p,50);assert.equal(r.success,false);assert.equal(r.world.turn,2);assert.equal(r.world.things.find(t=>t.id==="cloth")!.place,"player");assert.ok(!r.world.things.find(t=>t.id==="gary")!.tags.includes("friendly"));
 assert.equal(w.things.find(t=>t.id==="cloth")!.place,"table");assert.match(r.changes.join(" "),/hesitation/);
});
test("room suspicion calms down and does not leak into an unvisited room",()=>{
 let w=stores();w.alert=3;w.living!.suspicion[1]=3;
 w=step(w,[effect({kind:"wait",target:"player"})]).world;assert.equal(w.alert,2);
 w.things.find(t=>t.id==="stores-door")!.tags=["wooden","open"];
 w=resolve(w,travelProposal(w,2),0).world;assert.equal(w.alert,0);assert.equal(w.living!.suspicion[1],2);
});
test("notes are free, editable and persist beyond twenty conversations",()=>{
 let w=fresh();w=step(w,[effect({kind:"remember",text:"Spare the guards."})]).world;assert.equal(w.turn,0);
 for(let i=0;i<30;i++)w=step(w,[effect({target:"milo",text:`Map detail ${i}.`})]).world;
 assert.equal(w.memories.length,20);assert.equal(w.living!.notes[0].text,"Spare the guards.");
 w=step(w,[effect({kind:"forget",target:w.living!.notes[0].id})]).world;assert.equal(w.turn,30);assert.equal(w.living!.notes.length,0);
 assert.equal(checkProposal(w,proposal([effect({kind:"remember",text:"X"}),move("cloth","player")])).ok,false);
});
test("material functions cannot turn food into a barrier",()=>{
 const w=fresh();const bad=proposal([effect({kind:"craft",materials:["cheese"],name:"Cheese wall",text:"A wall",traits:["barrier","portable"],place:"player"})]);
 assert.match(checkProposal(w,bad).reason,/barrier needs/);
 assert.deepEqual(functionsFor(w.things.filter(t=>["planks","cloth"].includes(t.id))),["screen","brace"]);
});
test("a disguise reserves its real garment until removed",()=>{
 let w=step(fresh(),[move("cloth","player"),tag("player","disguised")]).world;
 assert.equal(w.living!.links[0].material,"cloth");assert.equal(checkProposal(w,proposal([effect({kind:"consume",target:"cloth"})])).ok,false);
 w=step(w,[effect({kind:"detach",target:"cloth"})]).world;assert.ok(!w.things.find(t=>t.id==="player")!.tags.includes("disguised"));
 assert.equal(checkProposal(w,proposal([effect({kind:"consume",target:"cloth"})])).ok,true);
});
test("a connected lure works remotely and cannot reuse its attached cord",()=>{
 let w=step(fresh(),[effect({kind:"connect",target:"bell",materials:["rope"]})]).world;
 assert.equal(checkProposal(w,proposal([move("rope","player")])).ok,false);
 w=step(w,[effect({kind:"trigger",target:"bell"})],"uncertain").world;
 assert.equal(w.lastSound!.source,"bell");assert.ok(w.things.find(t=>t.id==="gary")!.tags.includes("distracted"));
});
test("Kevin’s room has two mechanically different crossing solutions",()=>{
 let w=stores();assert.match(checkProposal(w,travelProposal(w,2)).reason,/Open/);
 assert.match(checkProposal(w,proposal([tag("stores-door","open")])).reason,/collapsed/);
 w=step(w,[move("hammer","player")]).world;
 w=step(w,[effect({kind:"repair",target:"stores-door",materials:["stores-boards"]})]).world;
 assert.ok(w.things.find(t=>t.id==="stores-door")!.tags.includes("open"));assert.ok(w.attachments.some(a=>a.material==="stores-boards"));
 let climb=stores();climb.things.find(t=>t.id==="rope")!.room="party";climb.things.find(t=>t.id==="rope")!.place="player";
 climb=step(climb,[effect({kind:"climb",target:"stores-door",materials:["rope"]})],"bold").world;
 assert.ok(climb.living!.links.some(a=>a.material==="rope"));assert.ok(checkProposal(climb,travelProposal(climb,2)).ok);
 assert.equal(climb.things.find(t=>t.id==="rope")!.place,"gate");assert.equal(climb.things.find(t=>t.id==="rope")!.room,1);
});
test("Kevin can heal wounds once, and promises with NPCs have actual consequences",()=>{
 let w=stores();w.combat={health:{player:10},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
 w=step(w,[effect({kind:"rest",target:"kevin"})]).world;assert.equal(w.combat!.health.player,18);
 assert.equal(checkProposal(w,proposal([effect({kind:"rest",target:"kevin"})])).ok,false);
 w=step(w,[effect({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),move("hammer","player")],"uncertain").world;
 assert.equal(w.living!.debts[0].status,"active");w=step(w,[move("hammer","kevin")]).world;assert.equal(w.living!.debts[0].status,"kept");assert.equal(w.living!.trust.kevin,1);
});
test("placed screens affect line of sight and the actual chance",()=>{
 const w=fresh();w.living!.functions["made-screen"]=["screen"];
 w.things.push({id:"made-screen",name:"Screen",description:"Wood and cloth",kind:"object",room:0,place:"gate",tags:["wooden","cloth","barrier","portable"]});
 // Put the watcher and player on opposite sides of the rendered screen.
 w.actors={gary:{left:90,top:25},player:{left:90,top:82}};
 // Placement depends on valid free art space: compare both sides using actual scene mapping.
 const point=roomLayout(w).pointFor("made-screen");
 w.actors={gary:{left:point.left,top:point.top-12},player:{left:point.left,top:point.top+12}};
 assert.equal(screened(w),true);
 const p=proposal([move("key","player")],{risk:"bold"});assert.equal(chance(w,p),75);
 w.things.find(t=>t.id==="made-screen")!.place="player";assert.equal(screened(w),false);assert.equal(chance(w,p),55);
});
test("a missed attack still breaks a promise to spare its target",()=>{
 let w=step(fresh(),[effect({kind:"promise",target:"gary",name:"spare"})],"uncertain").world;
 const r=step(w,[effect({kind:"strike",target:"gary"})],"bold",99);
 assert.equal(r.success,false);w=r.world;
 assert.equal(w.living!.debts[0].status,"broken");assert.equal(w.living!.trust.gary,-1);
});
test("v4 journals replay deterministically and continue beyond 120 turns",()=>{
 const s:Save=newLivingSave();for(let i=0;i<125;i++)s.entries.push({proposal:proposal([effect({target:"milo",text:"Keep watching the route."})]),roll:0});
 const w=restoreSave(s)!;assert.equal(w.turn,125);assert.ok(checkProposal(w,proposal([effect({target:"milo",text:"Another idea."})])).ok);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(s))),w);
});
test("summary prioritises rescue, gifts and victory; objectives change with state",()=>{
 assert.match(spokenOutcome(["It worked.","You promise Gary: "+"A promise. ".repeat(20),"Milo Wrongturn: no longer bound."]),/^Milo/);
 assert.match(spokenOutcome(["It worked.","You: “"+"A long question. ".repeat(30)+"”","Hammer → your satchel."]),/^Hammer/);
 assert.match(spokenOutcome(["It worked.","You bring: Chalk.","You and Milo pass Echo and reach the surface together."]),/^You and Milo reached/);
 const w=fresh();w.things.find(t=>t.id==="milo")!.tags=[];assert.match(currentGoal(w),/Milo is free/);w.won=true;assert.match(currentGoal(w),/complete/);
});
test("walking does not change the pending action binding; another real action does",()=>{
 const s=newSave(),walk=walkingSave(s,{left:75,top:84});assert.equal(actionBinding(walk),actionBinding(s));
 assert.equal(validConversation({selected:"gary",turns:[{attempt:"Use something",question:"Which thing?"}]}),true);
 assert.equal(validConversation({selected:"gary",turns:new Array(8).fill({attempt:"x",question:"y"})}),false);
});
test("the API grounds a short follow-up in its unresolved conversation and selection",async()=>{
 journeyAiInternals.clearCache();const save=newLivingSave();let calls=0;
 const res=await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"The rope.",requestId:"follow-up-123",conversation:{selected:"bell",turns:[{attempt:"Tie something to the bell",question:"What cord should I use?"}]}})}),{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async(_u,init)=>{calls++;const input=JSON.parse(providerInputText(JSON.parse(String(init!.body))));assert.equal(input.conversation.selected,"bell");assert.equal(input.conversation.turns[0].question,"What cord should I use?");return Response.json({status:"completed",output_text:JSON.stringify(proposal([effect({kind:"connect",target:"bell",materials:["rope"]})]))});}) as typeof fetch});
 assert.equal((await res.json()).source,"ai");assert.equal(calls,1);
});

test("removing a ramp's real support closes that crossing again",()=>{
 let w=stores();w=step(w,[move("hammer","player"),effect({kind:"repair",target:"stores-door",materials:["stores-boards"]})]).world;
 w=step(w,[effect({kind:"detach",target:"stores-boards"})]).world;
 assert.ok(w.things.find(t=>t.id==="stores-door")!.tags.includes("broken"));assert.equal(checkProposal(w,travelProposal(w,2)).ok,false);
});
test("a restraint remains visible with its captive and can be detached, freeing them",()=>{
 let w=step(fresh(),[tag("gary","bound")],"uncertain").world;
 assert.equal(w.things.find(t=>t.id==="rope")!.place,"gary");
 w=step(w,[effect({kind:"detach",target:"rope"})]).world;
 assert.ok(!w.things.find(t=>t.id==="gary")!.tags.includes("bound"));assert.equal(w.living!.links.length,0);
});
test("staged sequential ownership retains both a loan and its return",async()=>{
 const {stageRoomTurn}=await import("../app/living-dungeon/journey/interaction-staging");
 const w=fresh(),p=proposal([move("key","player"),tag("milo","bound",false),move("key","gary")],{risk:"uncertain",garyDecision:"accepts-deal",agreements:["return-key"]});
 const r=resolve(w,p,0),stage=stageRoomTurn(w,p,r);
 assert.equal(r.world.turn,3);assert.equal(stage.beats.filter(b=>b.kind==="transfer"&&b.target==="key").length,2);
 const transfer=stage.beats.filter(b=>b.kind==="transfer"&&b.target==="key");
 assert.equal(transfer[0].frame!.things.find(t=>t.id==="key")!.place,"player");assert.equal(transfer[1].frame!.things.find(t=>t.id==="key")!.place,"gary");
});
test("new name labels stay separate even when saved actors stand together",async()=>{
 const {characterLabels}=await import("../app/living-dungeon/journey/scene-layout");
 const w=fresh();w.actors={gary:{left:65,top:65},player:{left:62,top:65},milo:{left:69,top:65}};
 const points=[...characterLabels(w,"gary").values()];
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)assert.ok(Math.abs(points[i].left-points[j].left)>13 || Math.abs(points[i].top-points[j].top)>6);
});

test("unsupported gift narration is caught without inventing a transfer",async()=>{
 const {hasUnsupportedOutcomeClaim}=await import("../app/living-dungeon/journey/dialogue");
 const w=stores(),speech=effect({target:"kevin",text:"I hand you my hammer."});
 assert.equal(hasUnsupportedOutcomeClaim(w,proposal([speech])),true);
 assert.equal(hasUnsupportedOutcomeClaim(w,proposal([move("hammer","player"),speech])),false);
 const refused=resolve(fresh(),proposal([effect({text:"I have given you the key."}),move("key","player")],{risk:"bold"}),99);
 assert.ok(!refused.changes.some(s=>s.includes("I have given")),"a failed handover never says it happened");
});
test("one bounded mechanical repair retains intent instead of returning the first invalid plan",async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const res=await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save:newLivingSave(),text:"Tie the rope to the bell.",requestId:"repair-example-001"})}),{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async(_u,init)=>{calls++;const body=JSON.parse(String(init!.body));if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once/);return Response.json({status:"completed",output_text:JSON.stringify(calls===1?proposal([effect({kind:"connect",target:"bell",materials:["cheese"]})]):proposal([effect({kind:"connect",target:"bell",materials:["rope"]})]))});}) as typeof fetch});
 assert.equal(calls,2);assert.equal((await res.json()).proposal.effects[0].materials[0],"rope");assert.match(res.headers.get("server-timing")!,/journey;dur=/);
});

test("long journals compress without losing an action, location, preference or outcome",async()=>{
 const {compactSave}=await import("../app/living-dungeon/journey/save-archive");let save=newLivingSave();
 save.entries.push({proposal:proposal([effect({kind:"remember",text:"Avoid fire."})]),roll:0});
 for(let i=0;i<140;i++)save.entries.push({proposal:proposal([effect({target:"milo",text:"Let’s check your map."})]),roll:0,scene:{player:{left:20,top:80}}});
 const original=restoreSave(save),bound=actionBinding(save),before=JSON.stringify(save).length;save=compactSave(save);
 assert.ok(JSON.stringify(save).length<before*.5);assert.equal(actionBinding(save),bound);assert.deepEqual(restoreSave(save),original);assert.equal(save.entries.length,24);
 for(let i=0;i<80;i++){save.entries.push({proposal:proposal([effect({target:"milo",text:`I am still listening, ${i}.`})]),roll:0});save=compactSave(save);}
 assert.equal(restoreSave(save)!.turn,220);assert.equal(restoreSave(save)!.living!.notes[0].text,"Avoid fire.");
 const corrupt=JSON.parse(JSON.stringify(save));corrupt.archive.events[0][2][0]=999999;assert.equal(restoreSave(corrupt),null);
 assert.equal(restoreSave({...save,version:3}),null,"historical rules never accept a new archive");
});

test("an aggressive four-room route can win using disarm and Kevin's limited help",()=>{
 let w=fresh();
 const attack=(target:string)=>{w=step(w,[effect({kind:"strike",target})],"bold").world;};
 attack("gary");attack("gary");
 w=step(w,[move("key","player"),tag("milo","bound",false),tag("door","open")]).world;
 w=resolve(w,travelProposal(w,1),0).world;
 w=step(w,[effect({kind:"rest",target:"kevin"}),move("hammer","player"),effect({kind:"repair",target:"stores-door",materials:["stores-boards"]})]).world;
 w=resolve(w,travelProposal(w,2),0).world;
 attack("witness");attack("witness");w=step(w,[tag("archive-door","open")]).world;
 w=resolve(w,travelProposal(w,3),0).world;
 w=step(w,[effect({kind:"disarm",target:"echo"})],"uncertain").world;
 for(let i=0;i<4;i++)attack("echo");
 w=step(w,[tag("echo-door","open")]).world;
 w=resolve(w,travelProposal(w,4),0).world;
 assert.equal(w.won,true);assert.ok(w.combat!.health.player>0);assert.equal(w.living!.rested,true);
});

test("a resourceful route can rescue Milo, climb the ramp and stop reports without combat",()=>{
 let w=fresh();
 w=step(w,[effect({kind:"connect",target:"bell",materials:["rope"]})]).world;
 w=step(w,[effect({kind:"trigger",target:"bell"})],"uncertain").world;
 w=step(w,[move("key","player"),tag("milo","bound",false)],"bold").world;
 w=step(w,[effect({kind:"detach",target:"rope"}),move("rope","player")]).world;
 w=step(w,[tag("door","open")],"bold").world;
 w=resolve(w,travelProposal(w,1),0).world;
 w=step(w,[effect({kind:"climb",target:"stores-door",materials:["rope"]})],"bold").world;
 w=resolve(w,travelProposal(w,2),0).world;
 w=step(w,[tag("conduit","open",false)]).world;
 w=step(w,[tag("archive-door","open")],"bold").world;
 w=resolve(w,travelProposal(w,3),0).world;
 w=step(w,[tag("echo-door","open")],"bold").world;
 w=resolve(w,travelProposal(w,4),0).world;
 assert.equal(w.won,true);assert.equal(w.combat,undefined);assert.ok(w.reports.every(r=>r.status!=="sent"));
});

test("Tilly can recall a lasting preference without speaking through an NPC or spending a turn",async()=>{
 const {roomTurn}=await import('../app/living-dungeon/journey/room-events');
 let w=step(fresh(),[effect({kind:'remember',text:'Avoid fire. Spare guards.'})]).world;
 for(let i=0;i<31;i++)w=step(w,[effect({target:'milo',text:'Check the map.'})]).world;
 const p=proposal([effect({kind:'reflect',target:'player',text:'You prefer avoiding fire and sparing guards.'})]);
 const r=resolve(w,p,0);assert.equal(r.world.turn,31);assert.deepEqual(r.world,w);
 const beat=roomTurn(w,p,r).beats[0];assert.equal(beat.kind,'speech');assert.equal(beat.name,'Tilly');
 assert.equal(checkProposal(w,proposal([p.effects[0],move('cheese','gary')])).ok,false);
});

test("a bounded provider envelope can include metadata beyond 32KB without discarding a valid agreement",async()=>{
 for(const bytes of [50000,130000,513000]){
  journeyAiInternals.clearCache();let calls=0;
  const save=newLivingSave(),before=JSON.stringify(save);
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Promise to spare Gary.',requestId:`provider-size-${bytes}`})}),{
   env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed',fetchImpl:(async()=>{calls++;return Response.json({status:'completed',instructions:'x'.repeat(bytes),output_text:JSON.stringify(proposal([effect({kind:'promise',target:'gary',name:'spare'})],{risk:'uncertain'}))});}) as typeof fetch,
  });
  const body=await response.json();assert.equal(Boolean(body.proposal),bytes<512000);
  if(bytes>512000){assert.equal(body.source,'unavailable');assert.equal(body.proposal,null);assert.equal(body.failureCode,'format');assert.equal(body.providerResponseCode,'response_too_large');}
  assert.equal(calls,1);assert.equal(JSON.stringify(save),before);
 }
});

test("dialogue about health or escape cannot hide a gift or announce a false victory",()=>{
 const words='Gary: “'+('Consider your health carefully. '.repeat(8))+'”';
 const reply=spokenOutcome(['It worked.',words,'Hammer → your satchel.']);
 assert.match(reply,/Hammer is now in your satchel/);assert.doesNotMatch(reply,/health is now|It worked/);
 assert.match(reply,/Read the full reply for the answer/);assert.doesNotMatch(reply,/Consider your health/, 'a long NPC answer is deferred whole rather than clipped');
 assert.doesNotMatch(spokenOutcome(['You talked.','Milo: “We might reach the surface together.”']),/^You and Milo reached/);
});
