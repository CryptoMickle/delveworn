import test from "node:test";
import assert from "node:assert/strict";
import { restoreSave, resolve, checkProposal, travelProposal, type World } from "../app/living-dungeon/journey/engine";
import { newHeartSave } from "../app/living-dungeon/journey/side-trip";
import { thudHomePassage, thudHomeContext, personalEnding } from "../app/living-dungeon/journey/heart-personal";
import { roomDefinition, roomDisplayDefinition } from "../app/living-dungeon/journey/rooms";
import { currentGoal } from "../app/living-dungeon/journey/presentation";
import { chapterDescription } from "../app/living-dungeon/journey/chapter-description";
import { itemOwner } from "../app/living-dungeon/journey/item-agreements";
import { stageRoomTurn } from "../app/living-dungeon/journey/interaction-staging";
import { compactSave } from "../app/living-dungeon/journey/save-archive";
import { readJourney } from "../app/living-dungeon/journey/journal-memory";
import { heartSave } from "./fixtures/heart-journey";
import { expandedStep } from "./fixtures/expanded-journey";
import { effect as e, proposal as p } from "./fixtures/journey";

const home = p([e({ kind:"help", target:"thud", name:"home", place:"player" })]);
const item = (w:World,id:string) => w.things.find(t=>t.id===id)!;
function pens(route:"emergency"|"lift"="emergency") {
  const w=restoreSave(newHeartSave())!;
  w.room=7; w.visited=[0,7,8]; w.actors={}; delete w.navigation;
  w.combat={health:{},engaged:[],disarmed:[],surrendered:[],openingTurn:null};
  item(w,"milo").tags=[]; item(w,"thud").tags=[];
  if(route==="emergency") item(w,"heart-manifold").tags.push("open");
  else { item(w,"pens-exit").tags.push("open"); item(w,"lift-exit").tags.push("open"); item(w,"lift-winch").tags=["metal"]; }
  return w;
}

test("opening escape routes does not free, move or command Thud; an invitation is local",()=>{
  const w=pens(); item(w,"heart-manifold").tags=[]; item(w,"thud").tags=["bound"];
  w.room=11; item(w,"control-seal").room="party"; item(w,"control-seal").place="player";
  const result=resolve(w,p([e({kind:"tag",target:"heart-manifold",tag:"open",enabled:true})]),0);
  assert.ok(result.success); assert.equal(item(result.world,"thud").room,7); assert.ok(item(result.world,"thud").tags.includes("bound")); assert.equal(result.world.thudHome,undefined);
  assert.equal(checkProposal(result.world,home).ok,false); assert.match(thudHomeContext(result.world)!.reason!,/Talk to Thud/);
});

test("free Thud chooses the actual Heart passage and keeps his own belongings, without ending the player journey",()=>{
  const w=pens(),old=JSON.stringify(w),owner=itemOwner(w,"pens-harness"),turn=w.turn;
  const result=resolve(w,home,0); assert.ok(result.success);
  assert.equal(JSON.stringify(w),old); assert.equal(result.world.turn,turn+1); assert.equal(result.world.room,7); assert.equal(result.world.won,false);
  assert.equal(result.world.thudHome?.route,"emergency"); assert.equal(item(result.world,"thud").room,4);
  assert.equal(item(result.world,"pens-harness").room,4); assert.equal(item(result.world,"pens-harness").place,"thud"); assert.equal(itemOwner(result.world,"pens-harness"),owner);
  assert.equal(item(result.world,"thud").tags.includes("friendly"),false);
  assert.equal(checkProposal(result.world,home).ok,false); assert.match(thudHomeContext(result.world)!.reason!,/already left/);
  const stage=stageRoomTurn(w,home,result),walk=stage.beats.findIndex(b=>b.kind==="approach"&&b.target==="thud"),arrival=stage.beats.findIndex(b=>b.name==="Thud is safe");
  assert.ok(walk>=0,"Thud visibly walks to the real exit"); assert.ok(arrival>walk); assert.equal(stage.beats[arrival].frame?.things.find(t=>t.id==="thud")?.room,4);
});

test("Thud can leave through a repaired manual lift without changing the Heart",()=>{
  const w=pens("lift"),before=JSON.stringify(item(w,"heart-governor"));
  const result=resolve(w,home,0); assert.ok(result.success); assert.equal(result.world.thudHome?.route,"lift"); assert.equal(result.world.thudHome?.liftPower,"manual");
  assert.equal(item(result.world,"heart-manifold").tags.includes("open"),false); assert.equal(JSON.stringify(item(result.world,"heart-governor")),before);
  assert.match(personalEnding(result.world).thud!,/repaired manual lift/);
});

test("a genuinely powered lift is also usable; new rescue does not require a harness recipe",()=>{
  const w=pens("lift"); item(w,"lift-winch").tags=["metal","broken"]; item(w,"works-pump").tags=["metal"]; item(w,"works-sluice").tags=["metal","open"];
  w.attachments.push({material:"works-spar",target:"works-sluice",mode:"brace"});
  assert.equal(thudHomePassage(w).liftPower,"water"); assert.ok(resolve(w,home,0).success);
});

test("bound, defeated, burning, tethered and fighting Thud cannot be wished home",()=>{
  const cases:Array<[string,(w:World)=>void]>=[
    ["clasp",w=>item(w,"thud").tags.push("bound")],
    ["alive",w=>{w.combat!.health.thud=0;}],
    ["flames",w=>item(w,"thud").tags.push("burning")],
    ["restraints",w=>w.living!.links.push({material:"rope",target:"thud",kind:"tether"})],
    ["fight",w=>w.combat!.engaged.push("thud")],
  ];
  for(const [expected,mutate] of cases){const w=pens();mutate(w);const before=JSON.stringify(w);const checked=checkProposal(w,home);assert.equal(checked.ok,false);assert.match(checked.reason,new RegExp(expected));assert.equal(JSON.stringify(w),before);}
});

test("closed, unknown, damaged and physically blocked routes do not teleport Thud",()=>{
  const cases:Array<[string,(w:World)=>void]>=[
    ["Explore",w=>{w.visited=[0,7];}],
    ["passage",w=>{item(w,"pens-exit").tags=["wooden"];}],
    ["lift exit",w=>{item(w,"lift-exit").tags=["wooden"];}],
    ["cannot carry",w=>{item(w,"lift-winch").tags.push("broken");}],
    ["cannot carry",w=>{item(w,"lift-winch").tags.push("burning");}],
    ["cannot reach",w=>{for(let i=0;i<10;i++)w.things.push({id:`block-${i}`,name:"Placed screen",kind:"object",room:8,place:"entry",tags:["wooden","portable","barrier"],position:{left:6+i*10,top:70},description:"A real placed obstacle."});}],
  ];
  for(const [expected,mutate] of cases){const w=pens("lift");mutate(w);assert.throws(()=>thudHomePassage(w),new RegExp(expected));assert.equal(item(w,"thud").room,7);assert.equal(w.thudHome,undefined);}
});

test("a blocked emergency passage does not reject a usable manual alternative",()=>{
  const w=pens("lift");item(w,"heart-manifold").tags.push("open");w.actors!.thud={left:80,top:50};
  for(let i=0;i<10;i++)w.things.push({id:`pens-block-${i}`,name:"Placed screen",kind:"object",room:7,place:"entry",tags:["wooden","portable","barrier"],position:{left:6+i*10,top:70},description:"A real placed obstacle."});
  assert.equal(thudHomePassage(w).route,"lift");assert.ok(resolve(w,home,0).success);
});

test("departure returns borrowed carried things to the floor and leaves an installed harness in place",()=>{
  const w=pens("lift"); item(w,"hammer").room=7;item(w,"hammer").place="thud";
  const owner=itemOwner(w,"hammer");item(w,"pens-harness").room=8;item(w,"pens-harness").place="table";w.attachments.push({material:"pens-harness",target:"lift-winch",mode:"brace"});
  const result=resolve(w,home,0);assert.ok(result.success);assert.equal(item(result.world,"hammer").room,7);assert.notEqual(item(result.world,"hammer").place,"thud");assert.ok(item(result.world,"hammer").position);assert.equal(itemOwner(result.world,"hammer"),owner);
  assert.equal(item(result.world,"pens-harness").room,8);assert.equal(itemOwner(result.world,"pens-harness"),"thud");assert.ok(result.world.attachments.some(a=>a.material==="pens-harness"));
});

test("borrowed costume is really removed before departure, with no remote attachment or ownership change",()=>{
  const w=pens(),canvas=item(w,"canvas"),owner=itemOwner(w,"canvas");canvas.room=7;canvas.place="thud";item(w,"thud").tags.push("disguised");
  w.living!.links.push({kind:"disguise",target:"thud",material:"canvas"});
  const result=resolve(w,home,0);assert.ok(result.success);assert.equal(item(result.world,"canvas").room,7);assert.equal(itemOwner(result.world,"canvas"),owner);
  assert.ok(!result.world.living!.links.some(link=>link.material==="canvas"));assert.ok(!item(result.world,"thud").tags.includes("disguised"));
  const beats=stageRoomTurn(w,home,result).beats,walk=beats.find(b=>b.kind==="approach"&&b.target==="thud");
  assert.ok(walk);assert.ok(!walk.frame!.living!.links.some(link=>link.material==="canvas"));assert.ok(!item(walk.frame!,"thud").tags.includes("disguised"));
});

test("a real journalled departure survives reload, compaction and revisiting; old prefix is unchanged",()=>{
  let save=heartSave(8);save=expandedStep(save,travelProposal(restoreSave(save)!,7));
  const prefix=JSON.stringify(save.entries); const original=JSON.stringify(save.origin);
  save=expandedStep(save,home);const restored=restoreSave(save)!;assert.ok(restored.thudHome);assert.equal(item(restored,"thud").room,4);
  assert.equal(JSON.stringify(save.entries.slice(0,-1)),prefix);assert.equal(JSON.stringify(save.origin),original);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),restored);
  const padded={...save,entries:[...save.entries,...Array.from({length:50},()=>({proposal:p([e({kind:"reflect",target:"player",text:"Thud took the real route home."})]),roll:0}))]};
  const compacted=compactSave(padded);assert.ok(compacted.archive);assert.deepEqual(restoreSave(compacted),restoreSave(padded));
  assert.ok(readJourney(save)!.memory.events.some(event=>event.key==="thud-home"&&event.kind==="rescue"));
  save=expandedStep(save,travelProposal(restored,8));save=expandedStep(save,travelProposal(restoreSave(save)!,7));assert.equal(item(restoreSave(save)!,"thud").room,4);
});

test("ending distinguishes Milo together, waiting and already home, and Thud free from actually rescued",()=>{
  const w=pens();assert.match(personalEnding(w).introduction,/Milo unfolds/);assert.match(personalEnding(w).thud!,/still in the Beast Pens/);
  w.miloWaiting={room:7,point:{left:20,top:80}};assert.match(personalEnding(w).introduction,/alone/);assert.doesNotMatch(personalEnding(w).introduction,/unfolds/);
  delete w.miloWaiting;w.miloHome={from:3,turn:1};assert.match(personalEnding(w).introduction,/already safely home/);
  item(w,"thud").tags.push("bound");assert.match(personalEnding(w).thud!,/still held/);
  w.visited=[0,3];assert.equal(personalEnding(w).thud,null,"no invented knowledge of an unvisited person");
});

test("Works current guidance removes invented time pressure without changing historical wording",()=>{
  assert.doesNotMatch(roomDisplayDefinition(6).goal,/rising/);assert.match(roomDefinition(6).goal,/rising/);
});

test("the known person's interest is visible before the Heart choice and absent after actual departure",()=>{
  const w=pens();w.room=11;
  assert.match(chapterDescription(w,item(w,"heart-manifold"))!,/Thud wants a way out/);
  w.visited=[0,11];assert.doesNotMatch(chapterDescription(w,item(w,"heart-manifold"))!,/Thud/);
  const local=pens(),after=resolve(local,home,0).world;
  assert.match(currentGoal(local),/Invite him/);assert.match(currentGoal(after),/safely at the surface/);
  assert.match(chapterDescription(after,item(after,"thud"))!,/reached the surface/);
});
