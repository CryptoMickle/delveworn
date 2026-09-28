import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import historical from "./fixtures/journey-v8-reports.json";
import {restoreSave,resolve,upgradeLivingSave,walkingSave,travelProposal,echoKnowledge,preparation,type Save,type World} from "../app/living-dungeon/journey/engine";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {carriedReports,reportStatus,reportDescription,courierCanCloseGate} from "../app/living-dungeon/journey/report-delivery";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {actionBinding} from "../app/living-dungeon/journey/conversation";
import {holdSave,addHoldStep} from "./fixtures/milo-hold";
import {holdProposal} from "../app/living-dungeon/journey/milo-help";
import {effect as e,proposal as p,wait,open} from "./fixtures/journey";
const ignite=p([e({kind:"tag",target:"archive-boards",tag:"burning",enabled:true})]);
const shutter=p([e({kind:"tag",target:"conduit",tag:"open",enabled:false})]);
const sound=p([e({kind:"sound",target:"hammer"})],{risk:"uncertain"});
const tick=(w:World,proposal=wait)=>resolve(w,proposal,0).world;
const phase=(w:World)=>w.courier?.phase;
const queued=()=>tick(restoreSave(holdSave(true))!,ignite);
function ready(w:World){for(let i=0;i<12&&w.courier?.phase!=="ready";i++)w=tick(w);assert.equal(w.courier?.phase,"ready");return w;}
for(const f of historical)test(`v8 reports remain exact: ${f.name}`,()=>{const w=restoreSave(f.save);assert.ok(w);assert.equal(createHash("sha256").update(JSON.stringify(w)).digest("hex"),f.worldHash);});
test("current upgrades only future reports and preserves every archived boundary",()=>{
 const old=structuredClone(historical.find(f=>f.name==="pending-fire")!.save)as unknown as Save,raw=JSON.stringify(old),before=restoreSave(old)!,next=upgradeLivingSave(old);
 assert.equal(next.version,11);assert.equal(next.reportEntries,old.entries.length);assert.equal(next.helperEntries,old.helperEntries);assert.equal(JSON.stringify(old),raw);
 assert.deepEqual(restoreSave(next),{...before,living:{...before.living!,rules:11}});
 assert.notEqual(actionBinding(next),actionBinding({...next,reportEntries:0}));
 assert.match(reportDescription(restoreSave(next)!,"conduit")!,/already in transit/);assert.match(reportStatus(before,before.reports[0]),/In transit/);
 addHoldStep(next,wait);const sent=addHoldStep(next,wait);assert.equal(sent.reports[0].status,"sent");assert.equal(sent.courier,undefined);
 for(const reportEntries of [undefined,-1,.5,999])assert.equal(restoreSave({...next,reportEntries}),null);
 const packed=structuredClone(historical.find(f=>f.name==="packed-stopped-report")!.save)as unknown as Save;
 packed.entries.push({walk:{left:12,top:85}});const up=upgradeLivingSave(packed),walk=walkingSave(up,{left:16,top:85});assert.equal(walk.entries.length,packed.entries.length+1);assert.deepEqual(restoreSave(compactSave(up)),restoreSave(up));
});
test("record, bounded route, separate delivery turn and physical return",()=>{
 let w=queued();assert.equal(w.reports[0].physical,true);assert.equal(w.courier!.phase,"queued");assert.deepEqual(echoKnowledge(w),[]);
 for(let i=0;i<12&&phase(w)!=="ready";i++){
  const before=w,out=resolve(w,wait,0),turn=stageRoomTurn(before,wait,out);w=out.world;
  assert.ok(floorDistance(before.courier!.point,w.courier!.point)<=18.01);assert.deepEqual(turn.positions!.witness,w.courier!.point);assert.equal(w.reports[0].status,"pending");
  assert.ok(turn.beats.some(b=>b.kind==="approach"&&b.target==="witness"));assert.ok(turn.beats.every(b=>b.frame!.reports[0].status==="pending"));
 }
 assert.equal(w.courier!.phase,"ready");assert.ok(floorDistance(w.courier!.point,roomLayout(w).pointFor("conduit"))<=11.1);assert.match(reportStatus(w,w.reports[0]),/next turn/);
 const delivered=resolve(w,wait,0),frames=stageRoomTurn(w,wait,delivered).beats;w=delivered.world;assert.equal(w.reports[0].status,"sent");assert.deepEqual(echoKnowledge(w),["fire"]);assert.ok(frames.some(b=>b.kind==="report"&&b.frame!.reports[0].status==="sent"));
 assert.equal(courierCanCloseGate(w),false);for(let i=0;i<12&&w.courier!.phase!=="watching";i++)w=tick(w);assert.equal(w.courier!.phase,"watching");assert.equal(courierCanCloseGate(w),true);
});
test("closing at the conduit stops delivery permanently, including after reopening",()=>{
 let w=ready(queued());w=tick(w,shutter);assert.equal(w.reports[0].status,"stopped");assert.deepEqual(echoKnowledge(w),[]);
 w=tick(w,p([e({kind:"tag",target:"conduit",tag:"open",enabled:true})]));for(let i=0;i<7;i++)w=tick(w);assert.equal(w.reports[0].status,"stopped");
 const delivered=tick(ready(queued()));assert.equal(tick(delivered,shutter).reports[0].status,"sent");
});
test("distraction buys the next whole action, then delivery resumes from actual feet",()=>{
 const at=ready(queued()),distracted=tick(at,sound);assert.equal(distracted.courier!.phase,"distracted");assert.equal(distracted.reports[0].status,"pending");
 const next=tick(distracted);assert.equal(next.reports[0].status,"pending");assert.deepEqual(next.courier!.point,distracted.courier!.point);
 const resumed=tick(next);assert.equal(resumed.reports[0].status,"pending");assert.ok(["walking","ready"].includes(resumed.courier!.phase));assert.equal(tick(ready(resumed)).reports[0].status,"sent");
});
test("blocked route, combat and restraint cannot deliver from afar",()=>{
 const w=queued();w.actors={...w.actors,player:{left:12,top:32}};const blocked=tick(w);assert.equal(blocked.courier!.phase,"blocked");assert.equal(blocked.reports[0].status,"pending");
 blocked.actors!.player={left:8,top:85};assert.notEqual(tick(blocked).courier!.phase,"blocked");
 const fighting=queued();fighting.combat={health:{},engaged:["witness"],surrendered:[],disarmed:[],openingTurn:null};const paused=tick(fighting);assert.equal(paused.courier!.phase,"fighting");assert.equal(paused.reports[0].status,"pending");
 const bound=queued();bound.things.find(t=>t.id==="witness")!.tags.push("bound");assert.equal(tick(bound).reports[0].status,"stopped");
});
test("free walking, notes, preview and replay do not carry a report",()=>{
 const save=holdSave(true);addHoldStep(save,ignite);const before=restoreSave(save)!,raw=JSON.stringify(save);
 const walked=restoreSave(walkingSave(save,{left:8,top:85}))!;assert.equal(walked.turn,before.turn);assert.deepEqual(walked.courier,before.courier);assert.deepEqual(walked.reports,before.reports);
 assert.deepEqual(tick(before,p([e({kind:"remember",text:"Keep the report away from Echo."})])).courier,before.courier);
 const result=resolve(before,wait,0);stageRoomTurn(before,wait,result);assert.equal(JSON.stringify(save),raw);
});
test("report carries on after travel, keeps its archive position and only then teaches Echo",()=>{
 const save=holdSave(true);addHoldStep(save,ignite);let w=addHoldStep(save,open("archive-door"));const leave=addHoldStep(save,travelProposal(w,3));assert.equal(leave.room,3);assert.equal(leave.reports[0].status,"pending");assert.deepEqual(echoKnowledge(leave),[]);
 const away=structuredClone(leave.courier!.point);w=addHoldStep(save,wait);assert.ok(floorDistance(away,w.courier!.point)<=18.01);
 for(let i=0;i<12&&w.reports[0].status==="pending";i++)w=addHoldStep(save,wait);assert.deepEqual(echoKnowledge(w),["fire"]);
 const opening=p([e({kind:"tag",target:"echo-door",tag:"open",enabled:true})],{risk:"bold"});
 w.things.push({id:"echo-smoke-test",name:"Burning wood",kind:"object",room:3,place:"entry",tags:["wooden","burning"],litAt:w.turn,description:"A loose fire makes smoke."});
 const informed=preparation(w,opening);assert.equal(informed.bonus,0);assert.match(informed.reason,/prepared for smoke/);
 const uninformed=structuredClone(w);uninformed.reports[0].status="pending";assert.equal(preparation(uninformed,opening).bonus,20);
 const back=addHoldStep(save,travelProposal(restoreSave(save)!,2));assert.deepEqual(roomLayout(back).pointFor("witness"),back.courier!.point);
 const memory=readJourney(save)!;assert.ok(memory.memory.events.some(f=>f.kind==="report"&&f.text.includes("reached Echo")&&f.room===2&&f.actor==="witness"));assert.deepEqual(restoreSave(compactSave(save)),restoreSave(save));
});
test("Milo's own task and the courier each keep their physical position in playback",()=>{
 const save=holdSave(true);addHoldStep(save,holdProposal("archive-boards","archive-door"));
 // A different loose combustible material is reported while Milo has his boards.
 const w=restoreSave(save)!;w.things.push({id:"test-cloth",name:"Cloth",kind:"object",room:2,place:"entry",tags:["cloth","portable"],description:"Test cloth."});
 const burn=p([e({kind:"tag",target:"test-cloth",tag:"burning",enabled:true})]);const out=resolve(w,burn,0),next=resolve(out.world,wait,0),turn=stageRoomTurn(out.world,wait,next);
 assert.deepEqual(turn.positions!.witness,next.world.courier!.point);assert.deepEqual(turn.positions!.milo,roomLayout(next.world).pointFor("milo"));assert.equal(carriedReports(next.world).length,1);
});
