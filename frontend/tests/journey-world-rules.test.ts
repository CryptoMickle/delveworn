import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import historical from "./fixtures/journey-historical-worlds.json";
import {newLivingSave,restoreSave,upgradeLivingSave,walkingSave,resolve,checkProposal,travelProposal,type World,type Save,type Effect,type Proposal} from "../app/living-dungeon/journey/engine";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {promiseCounts,epilogue} from "../app/living-dungeon/journey/presentation";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {characterCapabilities} from "../app/living-dungeon/journey/world-rules";
import {effect as e,proposal as p,loan,rescue} from "./fixtures/journey";
const fresh=()=>restoreSave(newLivingSave())!;
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const move=(target:string,place:Effect["place"])=>e({kind:"move",target,place});
const tag=(target:string,tag:Effect["tag"],enabled=true)=>e({kind:"tag",target,tag,enabled});
const step=(w:World,effects:Effect[],risk:Proposal["risk"]="safe",roll=0)=>resolve(w,p(effects,{risk}),roll);
const connect=e({kind:"connect",target:"bell",materials:["rope"]});
const pry=e({kind:"craft",materials:["planks","bell"],name:"Pry bar",text:"Wood and metal.",traits:["wooden","metal","tool","portable"],place:"player"});
function stores(){let w=resolve(fresh(),loan,0).world;w=resolve(w,rescue,0).world;return resolve(w,travelProposal(w,1),0).world;}

for(const f of historical)test(`historical replay is byte-for-byte stable: ${f.name}`,()=>{
  const w=restoreSave(f.save);assert.ok(w);assert.equal(createHash('sha256').update(JSON.stringify(w)).digest('hex'),f.worldHash);
  const packed=compactSave(f.save as Save);assert.deepEqual(restoreSave(packed),w);
});
test("upgrading preserves past failures and applies new rules only beyond the journal boundary",()=>{
  const old=historical.find(f=>f.name==="v4-stopped-pry")!.save as Save;
  const unchanged=JSON.stringify(old),before=restoreSave(old)!,next=upgradeLivingSave(old);
  assert.equal(next.version,6);assert.equal(next.legacyEntries,old.entries.length);assert.equal(next.contactEntries,old.entries.length);
  assert.deepEqual(restoreSave(next)!.memories,before.memories);assert.equal(restoreSave(next)!.turn,before.turn);assert.ok(thing(restoreSave(next)!,"milo").tags.includes("bound"));
  next.entries=[...next.entries,{proposal:p([tag("milo","bound",false)],{risk:"bold"}),roll:0}];
  const after=restoreSave(next)!;assert.ok(after);assert.equal(after.turn,before.turn+1);assert.ok(!thing(after,"milo").tags.includes("bound"));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(next)))),after);assert.equal(JSON.stringify(old),unchanged);
  assert.equal(upgradeLivingSave(next),next);
});
test("an archived legacy prefix and final old walk survive continuation, compaction and reload",()=>{
  const old:Save={version:4,runId:"archived-old-journey",entries:Array.from({length:51},()=>({walk:{left:20,top:82}}))};
  const upgraded=upgradeLivingSave(compactSave(old)),w=restoreSave(upgraded)!;
  const next=walkingSave(upgraded,{left:25,top:82});assert.equal(next.legacyEntries,51);assert.equal(restoreSave(next)!.turn,w.turn);
  assert.deepEqual(restoreSave(compactSave(next)),restoreSave(next));
  const again=walkingSave(next,{left:28,top:82});assert.equal(again.entries.length,next.entries.length);assert.equal(again.legacyEntries,51);
  for(const n of [-1,52.5,99999])assert.equal(restoreSave({...upgraded,legacyEntries:n}),null);
  assert.equal(restoreSave({...upgraded,legacyEntries:undefined}),null);
  assert.equal(restoreSave({...old,legacyEntries:0}),null);
});
test("upgrading reconciles duplicated materials and unsupported disguises without replaying the old actions",()=>{
  const duplicate=restoreSave(upgradeLivingSave(historical.find(f=>f.name==="v4-double-rope")!.save as Save))!;
  assert.equal(duplicate.living!.links.filter(a=>a.material==="rope").length,1);assert.ok(!thing(duplicate,"gary").tags.includes("bound"));assert.ok(duplicate.living!.updates!.length);
  const disguise=restoreSave(upgradeLivingSave(historical.find(f=>f.name==="v4-unbacked-disguise")!.save as Save))!;
  assert.ok(!thing(disguise,"player").tags.includes("disguised"));assert.ok(disguise.living!.updates!.length);
});
for(const tool of ["lever","key"] as const)for(const roll of [0,99])test(`${tool} release has matching prediction and resolution at roll ${roll}`,()=>{
  let w=fresh();if(tool==="lever")w=step(w,[pry]).world;else w=resolve(w,loan,0).world;
  const q=p([tag("milo","bound",false)],{risk:"bold"}),check=checkProposal(w,q),out=resolve(w,q,roll);
  assert.ok(check.ok);assert.equal(out.world.turn,w.turn+1);
  assert.deepEqual(out.changes,roll===0?check.changes:check.failureChanges);
  assert.equal(thing(out.world,"milo").tags.includes("bound"),tool==="lever"&&roll===99);
  assert.ok(!out.changes.some(s=>s.includes("remaining plan stops")));
});
for(const risk of ["uncertain","bold"] as const)for(const roll of [0,99])test(`moving fire preserves ${risk} risk and the failure branch at ${roll}`,()=>{
  const w=step(fresh(),[tag("planks","burning")]).world,q=p([move("planks","player")],{risk}),check=checkProposal(w,q);
  assert.ok(check.ok);const out=resolve(w,q,roll);assert.equal(out.world.turn,w.turn+1);
  assert.equal(thing(out.world,"planks").place,roll===0?"player":"table");assert.deepEqual(out.changes,roll===0?check.changes:check.failureChanges);
  assert.equal(checkProposal(w,p(q.effects)).ok,false);
});
test("a safe first step cannot erase the risk of the later physical step",()=>{
  const w=step(fresh(),[pry]).world,q=p([move("cloth","player"),tag("milo","bound",false)],{risk:"bold"});
  assert.equal(resolve(w,q,0).world.turn,w.turn+2);assert.ok(!thing(resolve(w,q,0).world,"milo").tags.includes("bound"));
  const failure=resolve(w,q,99);assert.equal(thing(failure.world,"cloth").place,"player");assert.ok(thing(failure.world,"milo").tags.includes("bound"));
});
test("occupied rope cannot also bind, explicit cloth can bind, and detachment makes it reusable",()=>{
  let w=step(fresh(),[connect]).world;
  // There is a second flexible material: a free cloak remains a valid alternative.
  const explicit=p([e({...tag("gary","bound"),materials:["rope"]})],{risk:"uncertain"});assert.equal(checkProposal(w,explicit).ok,false);
  w=step(w,[tag("gary","bound")],"uncertain").world;
  assert.equal(w.living!.links.find(a=>a.kind==="restraint")!.material,"cloth");assert.equal(new Set(w.living!.links.map(a=>a.material)).size,w.living!.links.length);
  w=step(w,[e({kind:"detach",target:"cloth"})]).world;assert.ok(!thing(w,"gary").tags.includes("bound"));assert.equal(thing(w,"cloth").place,thing(w,"gary").place);
  w=step(w,[e({kind:"detach",target:"rope"})]).world;assert.ok(checkProposal(w,explicit).ok);
  w=step(w,[e({...tag("gary","bound"),materials:["rope"]})],"uncertain").world;
  assert.equal(checkProposal(w,p([e({kind:"trigger",target:"bell"})],{risk:"uncertain"})).ok,false);
});
test("implicit restraint cannot steal an occupied cord when no other flexible material remains",()=>{
  const w=step(fresh(),[e({kind:"consume",target:"cloth"}),connect]).world;
  assert.equal(checkProposal(w,p([tag("gary","bound")],{risk:"uncertain"})).ok,false);
});
test("disguise requires its actual carried garment, and burning or detaching ends it",()=>{
  let w=step(fresh(),[move("cloth","player"),e({kind:"connect",target:"bell",materials:["cloth"]})]).world;
  assert.equal(checkProposal(w,p([tag("player","disguised")])).ok,false);
  w=step(w,[e({kind:"detach",target:"cloth"}),move("cloth","player"),tag("player","disguised")]).world;
  assert.equal(w.living!.links.find(a=>a.kind==="disguise")!.material,"cloth");
  assert.equal(checkProposal(w,p([move("cloth","table")])).ok,false);
  const burned=step(w,[tag("cloth","burning")]).world;assert.ok(!thing(burned,"player").tags.includes("disguised"));
  const removed=step(w,[e({kind:"detach",target:"cloth"}),e({kind:"consume",target:"cloth"})]).world;assert.ok(!thing(removed,"player").tags.includes("disguised"));
});
test("connected components cannot become crafting or combat materials until detached",()=>{
  let w=step(fresh(),[connect]).world;
  for(const q of [p([pry]),p([e({kind:"consume",target:"bell"})]),p([e({kind:"strike",target:"gary",materials:["bell"]})],{risk:"bold"})])assert.equal(checkProposal(w,q).ok,false);
  w=step(w,[e({kind:"detach",target:"rope"}),pry]).world;
  const tool=w.things.find(t=>t.id.startsWith("made-"))!;assert.ok(tool);assert.ok(w.living!.functions[tool.id].includes("lever"));
});
for(const state of ["alive","bound","yielded","defeated"] as const)for(const kind of ["sound","trigger"] as const)test(`${kind} respects a ${state} watcher in both outcome and staging`,()=>{
  let w=step(fresh(),[connect]).world;
  if(state==="bound")w=step(w,[e({...tag("gary","bound"),materials:["cloth"]})],"uncertain").world;
  if(state==="yielded"){w.combat={health:{gary:2},surrendered:["gary"],engaged:[],disarmed:[],openingTurn:null};}
  if(state==="defeated"){for(let i=0;i<2;i++)w=step(w,[e({kind:"strike",target:"gary"})],"bold").world;}
  if(state==="alive"||state==="bound")assert.equal(checkProposal(w,p([e({kind,target:"bell"})])).ok,false);
  const q=p([e({kind,target:"bell"})],{risk:state==="yielded"||state==="defeated"?"safe":"uncertain"}),before=thing(w,"gary").place,result=resolve(w,q,0);
  assert.equal(thing(result.world,"gary").place,state==="alive"?"table":before);
  assert.equal(thing(result.world,"gary").tags.includes("distracted"),state==="alive");
  assert.equal(characterCapabilities(result.world,"gary").canInvestigate,state==="alive");
  if(state!=="alive")assert.ok(!result.changes.some(s=>/follows|investigates/.test(s)));
  if(state==="defeated")assert.ok(!stageRoomTurn(w,q,result).beats.some(b=>b.kind==="approach"&&b.target==="gary"));
});
test("loans reopen on reborrowing and cannot farm trust from repeated returns",()=>{
  let w=step(stores(),[e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),move("hammer","player")],"uncertain").world;
  for(let i=0;i<3;i++){
    w=step(w,[move("hammer","kevin")]).world;assert.equal(w.living!.debts[0].status,"kept");assert.equal(w.living!.trust.kevin,1);
    w=step(w,[move("hammer","player")]).world;assert.equal(w.living!.debts[0].status,"active");assert.equal(w.living!.trust.kevin,0);
  }
  const old=historical.find(f=>f.name==="v4-reborrowed-hammer")!.save as Save;
  const migrated=restoreSave(upgradeLivingSave(old))!;assert.equal(migrated.living!.debts[0].status,"active");assert.equal(migrated.living!.trust.kevin,0);
});
test("completed obligations do not block new promises and defeated NPCs cannot accept them",()=>{
  const w=stores();for(let i=0;i<40;i++)w.living!.debts.push({id:`old-${i}`,person:"kevin",condition:"spare",item:"",status:"kept",text:"An old promise."});
  assert.ok(checkProposal(w,p([e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]})],{risk:"uncertain"})).ok);
  w.combat={health:{kevin:0},surrendered:[],engaged:[],disarmed:[],openingTurn:null};assert.equal(checkProposal(w,p([e({kind:"promise",target:"kevin",name:"spare"})],{risk:"uncertain"})).ok,false);
});

for(const reborrow of [false,true])test(`the ending accounts for Kevin’s ${reborrow?"reopened":"returned"} loan`,()=>{
  let w=step(stores(),[e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]}),move("hammer","player")],"uncertain").world;
  w=step(w,[e({kind:"repair",target:"stores-door",materials:["stores-boards"]}),move("hammer","kevin")]).world;
  if(reborrow)w=step(w,[move("hammer","player")]).world;
  for(const [room,person,gate] of [[2,"witness","archive-door"],[3,"echo","echo-door"]] as const){
    w=resolve(w,travelProposal(w,room),0).world;w=step(w,[tag(person,"friendly"),tag(gate,"open")],"uncertain").world;
  }
  w=resolve(w,travelProposal(w,4),0).world;
  assert.ok(w.won);assert.equal(w.living!.debts[0].status,reborrow?"broken":"kept");
  assert.equal(promiseCounts(w).broken,reborrow?1:0);assert.ok(epilogue(w).some(s=>s.includes("Kevin")&&s.includes(reborrow?"1 broken":"1 kept")));
});
test("Gary’s original key loan also revokes the return credit on a new withdrawal",()=>{
  let w=resolve(fresh(),loan,0).world;w=step(w,[move("key","gary")]).world;assert.equal(w.garyTrust,1);
  w=step(w,[move("key","player")]).world;assert.equal(w.garyTrust,0);assert.equal(w.agreements[0].status,"active");
  w=step(w,[move("key","gary")]).world;assert.equal(w.garyTrust,1);
});
test("burning the wooden sound-maker releases its tether when the target breaks",()=>{
  let w=step(fresh(),[e({kind:"craft",materials:["planks","bell"],name:"Wooden gong",text:"Metal on wood.",traits:["wooden","metal","portable"],place:"table"})]).world;
  const target=w.things.find(t=>t.id.startsWith("made-"))!.id;
  w=step(w,[e({kind:"connect",target,materials:["rope"]}),tag(target,"burning"),e({kind:"wait"}),e({kind:"wait"})]).world;
  assert.ok(thing(w,target).tags.includes("broken"));assert.equal(w.living!.links.length,0);
  assert.ok(checkProposal(w,p([tag("gary","bound")],{risk:"uncertain"})).ok);
});
