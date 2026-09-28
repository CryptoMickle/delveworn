import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import history from "./fixtures/journey-v7-worlds.json";
import {newLivingSave,restoreSave,resolve,checkProposal,upgradeLivingSave,walkingSave,travelProposal,type Save,type World,type Proposal} from "../app/living-dungeon/journey/engine";
import {helperProposal,activeHelper} from "../app/living-dungeon/journey/milo-help";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {looseMaterial} from "../app/living-dungeon/journey/world-rules";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {effect as e,proposal as p,loan,rescue,wait} from "./fixtures/journey";
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
const rescued=()=>resolve(resolve(restoreSave(newLivingSave())!,loan,0).world,rescue,0).world;
function tick(w:World,proposal=wait,roll=0){return resolve(w,proposal,roll);}
function deliver(w:World){for(let i=0;i<16&&activeHelper(w);i++)w=tick(w).world;assert.equal(w.helper?.status,"done");return w;}

for(const f of history)test(`v7 remains exact with helper support: ${f.name}`,()=>{
  const world=restoreSave(f.save);assert.ok(world);
  assert.equal(createHash("sha256").update(JSON.stringify(world)).digest("hex"),f.worldHash);
});
test("v8 preserves all four rule boundaries and the last old walk through packing",()=>{
  const old=structuredClone(history[0].save) as unknown as Save;
  for(let i=0;i<52;i++)old.entries.push({proposal:wait,roll:0});old.entries.push({walk:{left:12,top:83}});
  const packed=compactSave(old),before=restoreSave(packed)!,upgraded=upgradeLivingSave(packed);
  assert.equal(upgraded.helperEntries,53);assert.equal(upgraded.materialEntries,0);assert.equal(upgraded.version,11);
  assert.deepEqual(restoreSave(upgraded),{...before,living:{...before.living!,rules:11}});
  assert.deepEqual(restoreSave(compactSave(upgraded)),restoreSave(upgraded));
  const walked=walkingSave(upgraded,{left:15,top:85});assert.equal(walked.entries.length,packed.entries.length+1);
  for(const helperEntries of [undefined,-1,.3,999])assert.equal(restoreSave({...upgraded,helperEntries}),null);
  assert.equal(checkProposal(before,helperProposal("bring","water-jug")).ok,false);
});

test("Milo fetches actual water and hands it over within reach in several bounded phases",()=>{
  const before=rescued();before.actors={...before.actors,player:{left:10,top:85},milo:{left:88,top:82}};
  let w=before,picked=false,delivered=false;const phases=[];
  for(let n=0;n<16;n++){
    const out=tick(w,n===0?helperProposal("bring","water-jug"):wait), staged=stageRoomTurn(w,n===0?helperProposal("bring","water-jug"):wait,out);
    for(const segment of out.segments!){for(const beat of segment.result.helperBeats??[]){
      if(beat.kind==="approach")assert.ok(beat.route!.slice(1).reduce((sum,p,i)=>sum+floorDistance(beat.route![i],p),0)<=18.01);
      if(beat.kind==="transfer"){phases.push(beat.item!.place);if(beat.item!.place==="milo")picked=true;else{assert.ok(picked);delivered=true;assert.ok(floorDistance(point(beat.frame!,"milo"),point(beat.frame!,"player"))<=12.1);}}
    }}
    assert.deepEqual(staged.positions!.milo,point(out.world,"milo"));w=out.world;if(w.helper!.status==="done")break;
  }
  assert.deepEqual(phases,["milo","player"]);assert.ok(delivered);assert.equal(thing(w,"water-jug").water,2);
  assert.equal(thing(before,"water-jug").place,"table");
  const raw=JSON.stringify(w);stageRoomTurn(before,helperProposal("bring","water-jug"),tick(before,helperProposal("bring","water-jug")));assert.equal(JSON.stringify(w),raw);
});

test("the same job fetches Kevin's shared hammer and keeps transfer promises consistent",()=>{
  let w=tick(rescued(),travelProposal(rescued(),1)).world;
  w=tick(w,helperProposal("bring","hammer")).world;w=deliver(w);
  assert.equal(thing(w,"hammer").place,"player");assert.equal(w.room,1);
  w=tick(w,p([e({kind:"repair",target:"stores-door",materials:["stores-boards"]})])).world;
  assert.ok(thing(w,"stores-door").tags.includes("open"));
  let key=rescued();key=tick(key,helperProposal("bring","key")).world;key=deliver(key);
  assert.equal(key.agreements.find(a=>a.condition==="return-key")!.status,"active");
});

test("Milo follows the current recipient position and does not advance on a free walk",()=>{
  const save=newLivingSave();
  for(const proposal of [loan,rescue,helperProposal("bring","water-jug")]){const w=restoreSave(save)!,out=tick(w,proposal);save.entries.push({proposal,roll:0,scene:stageRoomTurn(w,proposal,out).positions});}
  const before=restoreSave(save)!,walked=walkingSave(save,{left:12,top:84}),after=restoreSave(walked)!;
  assert.deepEqual(after.helper,before.helper);assert.deepEqual(point(after,"milo"),point(before,"milo"));assert.equal(after.turn,before.turn);
  const end=deliver(after);assert.ok(floorDistance(point(end,"milo"),point(end,"player"))<=12.1);
  assert.deepEqual(point(end,"player"),point(after,"player"));
});

test("cancelling before pickup and after pickup preserves the actual holder",()=>{
  for(const afterPickup of [false,true]){
    let w=rescued();w.actors={...w.actors,player:{left:10,top:85},milo:{left:88,top:82}};
    w=tick(w,helperProposal("bring","water-jug")).world;
    if(afterPickup)for(let i=0;i<10&&thing(w,"water-jug").place!=="milo";i++)w=tick(w).world;
    const holder=thing(w,"water-jug").place,feet=point(w,"milo");w=tick(w,helperProposal("cancel")).world;
    assert.equal(w.helper!.status,"cancelled");assert.equal(thing(w,"water-jug").place,holder);assert.deepEqual(point(w,"milo"),feet);
    w=tick(w).world;assert.equal(thing(w,"water-jug").place,holder);assert.deepEqual(point(w,"milo"),feet);
  }
});

test("replacement, player takeover, and implicit material selection cannot duplicate a reserved item",()=>{
  let w=rescued();w.actors={...w.actors,player:{left:10,top:85},milo:{left:88,top:82}};
  w=tick(w,helperProposal("bring","rope")).world;assert.equal(looseMaterial(w,thing(w,"rope")),false);
  w=tick(w,helperProposal("bring","water-jug")).world;assert.equal(w.helper!.item,"water-jug");assert.equal(looseMaterial(w,thing(w,"rope")),true);
  const out=tick(w,p([e({kind:"pour",target:"torch",materials:["water-jug"]})]));
  assert.equal(out.world.helper!.status,"cancelled");assert.equal(thing(out.world,"water-jug").water,1);assert.equal(thing(out.world,"water-jug").place,"player");
  assert.ok(stageRoomTurn(w,p([e({kind:"pour",target:"torch",materials:["water-jug"]})]),out).beats.some(b=>b.target==="milo"&&b.text.includes("stops")));
});

test("a blocked route pauses an errand, and incapacitation or room travel ends it safely",()=>{
  let w=rescued();w.actors={...w.actors,player:{left:44,top:49},milo:{left:80,top:85}};
  thing(w,"water-jug").place="milo";w=tick(w,helperProposal("bring","water-jug")).world;
  assert.equal(w.helper!.status,"blocked");assert.equal(thing(w,"water-jug").place,"milo");
  w.actors!.player={left:12,top:84};assert.equal(deliver(w).helper!.status,"done");
  w.actors!.player={left:44,top:49};thing(w,"milo").tags.push("bound");w=tick(w).world;assert.equal(w.helper!.status,"cancelled");
  let journey=rescued();journey=tick(journey,helperProposal("bring","water-jug")).world;
  const holder=thing(journey,"water-jug").place;journey=tick(journey,travelProposal(journey,1)).world;
  assert.equal(journey.helper!.status,"cancelled");assert.equal(thing(journey,"water-jug").place,holder);
});

test("Milo cannot steal, collect attached materials, or work while bound",()=>{
  assert.equal(checkProposal(restoreSave(newLivingSave())!,helperProposal("bring","water-jug")).ok,false);
  const w=rescued();w.garyPermission=false;thing(w,"gary").tags=thing(w,"gary").tags.filter(t=>t!=="friendly");
  assert.equal(checkProposal(w,helperProposal("bring","key")).ok,false);
  const tied=tick(w,p([e({kind:"connect",target:"bell",materials:["rope"]})])).world;
  assert.equal(checkProposal(tied,helperProposal("bring","rope")).ok,false);assert.equal(checkProposal(tied,helperProposal("bring","bell")).ok,false);
});

test("Milo advances when an attempt fails but not for an answer or saved preference",()=>{
  let w=rescued();w.actors={...w.actors,player:{left:10,top:85},milo:{left:88,top:82}};
  w=tick(w,helperProposal("bring","water-jug")).world;
  for(const proposal of [p([e({kind:"reflect",text:"Milo is still fetching the flask."})]),p([e({kind:"remember",text:"I prefer water to fire."})])]){
    const next=tick(w,proposal).world;assert.equal(next.turn,w.turn);assert.deepEqual(next.helper,w.helper);assert.deepEqual(point(next,"milo"),point(w,"milo"));
  }
  const before=point(w,"milo"), failed=tick(w,{...wait,risk:"bold"},99);
  assert.equal(failed.success,false);assert.equal(failed.world.turn,w.turn+1);assert.notDeepEqual(point(failed.world,"milo"),before);
});

test("replay, saved scenes, compaction and factual memory keep exactly one pickup and delivery",()=>{
  const save=newLivingSave();const add=(proposal:Proposal)=>{const before=restoreSave(save)!,out=tick(before,proposal);save.entries.push({proposal,roll:0,scene:stageRoomTurn(before,proposal,out).positions});};
  add(loan);add(rescue);add(helperProposal("bring","water-jug"));
  for(let i=0;i<16&&activeHelper(restoreSave(save)!);i++)add(wait);
  assert.equal(restoreSave(save)!.helper!.status,"done");
  const read=readJourney(save)!;assert.deepEqual(read.world,restoreSave(compactSave(save)));
  const transfers=read.memory.events.filter(f=>f.actor==="milo"&&f.kind==="transfer");assert.equal(transfers.length,2);
  assert.match(transfers[0].text,/picks up/);assert.match(transfers[1].text,/hands you/);
  assert.deepEqual(readJourney(JSON.parse(JSON.stringify(save))),read);
});
