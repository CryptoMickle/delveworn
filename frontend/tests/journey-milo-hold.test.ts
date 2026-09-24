import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import historical from "./fixtures/journey-v8-worlds.json";
import {restoreSave,resolve,checkProposal,walkingSave,roomConditions,travelProposal,type World} from "../app/living-dungeon/journey/engine";
import {activeHelper,activeHold,holdingGate,holdProposal,helperProposal,canMiloHold} from "../app/living-dungeon/journey/milo-help";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {looseMaterial} from "../app/living-dungeon/journey/world-rules";
import {connectedThings} from "../app/living-dungeon/journey/scene-details";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {effect as e,proposal as p,wait,open} from "./fixtures/journey";
import {holdSave,addHoldStep} from "./fixtures/milo-hold";
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
const tick=(w:World,proposal=wait,roll=0)=>resolve(w,proposal,roll).world;
function ready(w:World){for(let i=0;i<15&&w.helper?.phase!=="holding";i++)w=tick(w);assert.equal(w.helper?.phase,"holding");return w;}
const supported=()=>tick(ready(tick(restoreSave(holdSave())!,holdProposal("rope","door"))),open("door"));
for(const f of historical)test(`old v8 world is unchanged: ${f.name}`,()=>{const world=restoreSave(f.save);assert.ok(world);assert.equal(createHash("sha256").update(JSON.stringify(world)).digest("hex"),f.worldHash);});
for(const archive of [false,true])test(`Milo holds ${archive?"Witness's gate with boards":"Gary's gate with rope"} until released`,()=>{
 const gate=archive?"archive-door":"door",material=archive?"archive-boards":"rope",before=restoreSave(holdSave(archive))!;
 assert.equal(canMiloHold(before,item(before,material)),true);
 let w=tick(before,holdProposal(material,gate));assert.equal(holdingGate(w),false);
 w=ready(w);assert.equal(item(w,gate).tags.includes("open"),false);assert.equal(holdingGate(w),false);assert.equal(item(w,material).place,"milo");assert.ok(floorDistance(point(w,"milo"),point(w,gate))<=11.1);
 w=tick(w,open(gate));assert.equal(holdingGate(w),true);assert.equal(roomConditions(w).braced,true);
 const feet=point(w,"milo");w=tick(w);w=tick(w);assert.equal(item(w,gate).tags.includes("open"),true);assert.deepEqual(point(w,"milo"),feet);
 assert.equal(looseMaterial(w,item(w,material)),false);assert.deepEqual(new Set(connectedThings(w,material).map(t=>t.id)),new Set(["milo",gate]));
 w=tick(w,helperProposal("cancel"));assert.equal(holdingGate(w),false);assert.equal(item(w,gate).tags.includes("open"),false);assert.equal(item(w,material).place,"milo");
});
test("no support before arrival; blocked route retains ownership and can recover",()=>{
 let w=restoreSave(holdSave())!;w.actors={...w.actors,milo:{left:8,top:85}};
 const started=tick(w,holdProposal("rope","door"));assert.notEqual(started.helper!.phase,"holding");assert.equal(holdingGate(started),false);assert.equal(item(tick(started),"door").tags.includes("open"),false);
 w=tick(w,p([e({kind:"move",target:"rope",place:"player"})]));w.actors!.player={left:44,top:49};w=tick(w,holdProposal("rope","door"));assert.equal(w.helper!.status,"blocked");assert.equal(item(w,"rope").place,"player");
 w.actors!.player={left:12,top:84};w=ready(w);assert.equal(item(w,"rope").place,"milo");
});
test("free walking and notes preserve support; moving Milo or using his hands releases it",()=>{
 const save=holdSave();addHoldStep(save,holdProposal("rope","door"));for(let i=0;i<15&&restoreSave(save)!.helper!.phase!=="holding";i++)addHoldStep(save,wait);addHoldStep(save,open("door"));
 const before=restoreSave(save)!,after=restoreSave(walkingSave(save,{left:12,top:84}))!;assert.equal(after.turn,before.turn);assert.deepEqual(after.helper,before.helper);assert.equal(holdingGate(after),true);
 const note=tick(after,p([e({kind:"remember",text:"Keep Milo safe."})]));assert.deepEqual(note.helper,after.helper);
 for(const proposal of [p([e({kind:"move",target:"milo",place:"entry"})]),p([e({kind:"contact",target:"milo",name:"handshake"})])]){const next=tick(after,proposal);assert.equal(next.helper!.status,"cancelled");assert.equal(holdingGate(next),false);assert.equal(item(next,"door").tags.includes("open"),false);}
});
test("detaching, replacing and installing a fixed brace release the actual material",()=>{
 const w=supported(),detached=tick(w,p([e({kind:"detach",target:"rope"})]));assert.equal(detached.helper!.status,"cancelled");assert.equal(item(detached,"rope").place,"player");
 const replaced=tick(w,helperProposal("bring","rope"));assert.notEqual(replaced.helper!.kind,"hold");assert.equal(item(replaced,"door").tags.includes("open"),false);
 const braced=tick(w,p([e({kind:"brace",target:"door",materials:["planks"]})]));assert.equal(braced.helper!.status,"cancelled");assert.equal(item(braced,"rope").place,"milo");assert.equal(roomConditions(braced).braced,true);assert.equal(item(braced,"door").tags.includes("open"),true);
 const wood=ready(tick(restoreSave(holdSave())!,holdProposal("planks","door")));
 const burnt=tick(wood,p([e({kind:"tag",target:"planks",tag:"burning",enabled:true})]));assert.equal(activeHold(burnt),false);assert.equal(holdingGate(burnt),false);
});
test("combat, restraint, damage and displacement cannot leave ghost support",()=>{
 for(const fail of [0,99]){const w=tick(supported(),p([e({kind:"strike",target:"gary"})],{risk:"bold"}),fail);assert.equal(activeHold(w),false);assert.equal(roomConditions(w).braced,false);}
 for(const mutation of [(w:World)=>item(w,"milo").tags.push("bound"),(w:World)=>{w.actors!.milo={left:12,top:84};},(w:World)=>{item(w,"rope").tags.push("broken");}]){const w=supported();mutation(w);assert.equal(holdingGate(w),false);assert.equal(tick(w).helper!.status,"cancelled");}
});
test("implicit release is shown before the guard closes the gate",()=>{
 const before=supported(),proposal=p([e({kind:"move",target:"milo",place:"entry"})]),after=resolve(before,proposal,0);
 const beats=stageRoomTurn(before,proposal,after).beats,release=beats.findIndex(b=>b.kind==="notice"&&b.target==="milo"&&b.text.includes("releases")),closed=beats.findIndex(b=>b.kind==="closed");
 assert.ok(release>=0&&closed>release);assert.ok(beats.slice(release).every(b=>!activeHold(b.frame!)));
});
test("travel releases the old gate and carries the actual support with Milo",()=>{
 const w=supported(),next=tick(w,travelProposal(w,1));assert.equal(next.room,1);assert.equal(next.helper!.status,"cancelled");assert.equal(item(next,"door").tags.includes("open"),false);assert.equal(item(next,"rope").place,"milo");assert.equal(item(next,"rope").room,"party");
});
test("no imaginary supports, attached materials, broken ramps or unsupported targets",()=>{
 const w=restoreSave(holdSave())!;for(const proposal of [holdProposal("water-jug","door"),holdProposal("rope","torch"),holdProposal("rope","missing")])assert.equal(checkProposal(w,proposal).ok,false);
 const attached=tick(w,p([e({kind:"connect",target:"bell",materials:["rope"]})]));assert.equal(checkProposal(attached,holdProposal("rope","door")).ok,false);
 const stores=tick(w,travelProposal(w,1));assert.equal(checkProposal(stores,holdProposal("stores-boards","stores-door")).ok,false);
});
test("replay, frames and memory distinguish preparation, holding and release",()=>{
 const save=holdSave(),before=restoreSave(save)!,proposal=holdProposal("rope","door"),out=resolve(before,proposal,0);assert.ok(stageRoomTurn(before,proposal,out).beats.some(b=>b.target==="milo"));
 addHoldStep(save,proposal);for(let i=0;i<15&&restoreSave(save)!.helper!.phase!=="holding";i++)addHoldStep(save,wait);addHoldStep(save,open("door"));
 const w=restoreSave(save)!,release=resolve(w,helperProposal("cancel"),0),frames=stageRoomTurn(w,helperProposal("cancel"),release).beats;const stop=frames.findIndex(b=>b.target==="milo"&&b.kind==="notice");assert.ok(stop>=0);assert.equal(activeHold(frames[stop].frame!),false);assert.ok(frames.filter(b=>b.kind==="closed").every(b=>!holdingGate(b.frame!)));
 addHoldStep(save,helperProposal("cancel"));assert.deepEqual(restoreSave(compactSave(save)),restoreSave(save));const read=readJourney(save)!;assert.ok(read.memory.events.some(f=>f.actor==="milo"&&/holds/.test(f.text)));assert.ok(read.memory.events.some(f=>f.actor==="milo"&&/lets go/.test(f.text)));assert.equal(read.memory.events.filter(f=>f.actor==="milo"&&f.kind==="transfer").length,1);assert.equal(activeHelper(read.world),false);
});
