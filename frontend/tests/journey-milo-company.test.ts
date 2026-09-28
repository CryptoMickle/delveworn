import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import historical from "./fixtures/journey-v9-agreements.json";
import {newLivingSave,restoreSave,resolve,checkProposal,walkingSave,checkpointCompanyWalk,planWalk,travelProposal,type Save,type World,type Proposal} from "../app/living-dungeon/journey/engine";
import {companyProposal,following,advanceCompany,applyCompanyPosition} from "../app/living-dungeon/journey/milo-company";
import {helperProposal,holdProposal} from "../app/living-dungeon/journey/milo-help";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {floorDistance,walkRoute} from "../app/living-dungeon/journey/navigation";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {effect as e,proposal as p,loan,rescue,wait} from "./fixtures/journey";
const point=(w:World,id:string)=>roomLayout(w).pointFor(id);
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
export function add(save:Save,proposal:Proposal):Save {const before=restoreSave(save)!,out=resolve(before,proposal,0);assert.equal(out.success,true);return {...save,entries:[...save.entries,{proposal,roll:0,scene:stageRoomTurn(before,proposal,out).positions}]};}
const seed=()=>add(add(newLivingSave(),loan),rescue);
const together=()=>add(seed(),companyProposal("follow"));

for(const f of historical)test(`v9 exact before following was introduced: ${f.name}`,()=>{const w=restoreSave(f.save);assert.ok(w);assert.equal(createHash("sha256").update(JSON.stringify(w)).digest("hex"),f.worldHash);});

test("following is voluntary, costs one order and approaches on a real route",()=>{
 const initial=restoreSave(newLivingSave())!;assert.equal(checkProposal(initial,companyProposal("follow")).ok,false);
 const before=restoreSave(seed())!,without=walkingSave(seed(),{left:12,top:85});assert.equal(restoreSave(without)!.company,undefined);
 const out=resolve(before,companyProposal("follow"),0);assert.equal(out.world.turn,before.turn+1);assert.equal(out.world.company!.status,"following");
 const staged=stageRoomTurn(before,companyProposal("follow"),out);assert.deepEqual(staged.positions!.milo,point(out.world,"milo"));assert.ok(floorDistance(point(out.world,"milo"),point(out.world,"player"))<=12.1);
 assert.equal(checkProposal(out.world,companyProposal("follow")).ok,false);
 const merelySaid=resolve(before,p([e({target:"milo",text:"I will follow you."})]),0).world;assert.equal(merelySaid.company,undefined);
});

test("free following detours around furniture, preserves time and records a redirected visible origin",()=>{
 const save=together(),before=restoreSave(save)!,target={left:12,top:85};
 const motion=planWalk(before,target);assert.ok(motion.companionRoute.length>=2);
 for(const [i,pt] of motion.companionRoute.entries()){if(i===0)continue;assert.ok(walkRoute({...before,navigation:{point:target,anchorPlace:"entry"},actors:{...before.actors,player:target}},pt,motion.companionRoute[i-1],"milo"));}
 const walked=walkingSave(save,target),after=restoreSave(walked)!;assert.equal(after.turn,before.turn);assert.deepEqual(after.reports,before.reports);assert.deepEqual(after.helper,before.helper);assert.deepEqual(after.agreements,before.agreements);
 assert.ok(floorDistance(point(after,"milo"),target)<=12.1);
 const actualPlayer=motion.route[0],actualMilo=motion.companionRoute[0],redirect={left:85,top:83};
 const changed=planWalk(after,redirect,actualPlayer,actualMilo);assert.deepEqual(changed.companionRoute[0],actualMilo);
 const redirected=walkingSave(walked,redirect,actualPlayer,actualMilo),reloaded=restoreSave(JSON.parse(JSON.stringify(redirected)))!;
 assert.deepEqual(point(reloaded,"milo"),point(changed.world,"milo"));assert.deepEqual(reloaded.company,changed.world.company);assert.equal(reloaded.turn,before.turn);assert.equal(redirected.entries.length,walked.entries.length);
});

test("waiting persists through walking and ordinary actions; leaving requires recalling Milo",()=>{
 const save=add(together(),companyProposal("stay")),before=restoreSave(save)!,feet=point(before,"milo");
 const walked=walkingSave(save,{left:12,top:85}),after=restoreSave(walked)!;assert.deepEqual(point(after,"milo"),feet);assert.equal(after.company!.status,"waiting");
 const waited=restoreSave(add(walked,wait))!;assert.deepEqual(point(waited,"milo"),feet);
 assert.match(checkProposal(waited,travelProposal(waited,1)).reason,/Milo is waiting/);
 const recalled=restoreSave(add(walked,companyProposal("follow")))!,out=resolve(recalled,travelProposal(recalled,1),0);
 assert.equal(out.world.room,1);assert.equal(out.world.company!.room,1);assert.equal(out.world.company!.status,"following");assert.ok(out.changes.some(s=>s.includes("comes through")));
 assert.deepEqual(stageRoomTurn(recalled,travelProposal(recalled,1),out).positions!.milo,point(out.world,"milo"));
});

test("unreachable companion waits visibly and resumes when the player reaches clear floor",()=>{
 const w=restoreSave(together())!;w.navigation={point:{left:44,top:49},anchorPlace:"table"};w.actors={...w.actors,player:{left:44,top:49},milo:{left:80,top:85}};
 const feet=point(w,"milo"),changes:string[]=[];advanceCompany(w,changes);assert.equal(w.company!.status,"blocked");assert.deepEqual(point(w,"milo"),feet);assert.ok(changes.some(s=>s.includes("cannot reach")));
 assert.equal(checkProposal(w,travelProposal(w,1)).ok,false);
 const moved=planWalk(w,{left:12,top:84}).world;assert.equal(moved.company!.status,"following");assert.ok(floorDistance(point(moved,"milo"),point(moved,"player"))<=12.1);assert.equal(moved.turn,w.turn);
});

test("fetch and hold replace company, following replaces an errand without teleporting its item",()=>{
 for(const task of [helperProposal("bring","water-jug"),holdProposal("rope","door")]) {
  const out=resolve(restoreSave(together())!,task,0).world;assert.equal(out.company!.status,"ended");assert.ok(out.helper);
  const again=resolve(out,companyProposal("follow"),0).world;assert.equal(again.helper!.status,"cancelled");assert.ok(following(again));assert.equal(thing(again,out.helper!.item).place,thing(out,out.helper!.item).place);
 }
 const ended=resolve(restoreSave(together())!,companyProposal("cancel"),0).world;assert.equal(ended.company!.status,"ended");
});

test("combat, restraints, defeat and explicit relocation end the old company instruction",()=>{
 const before=restoreSave(together())!;
 const fight=resolve(before,p([e({kind:"strike",target:"gary"})],{risk:"bold"}),0).world;assert.equal(fight.company!.status,"ended");
 const bound=resolve(before,p([e({kind:"tag",target:"milo",tag:"bound",enabled:true,materials:["rope"]})]),0).world;assert.equal(bound.company!.status,"ended");
 const dead=structuredClone(before);dead.combat={health:{milo:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};advanceCompany(dead,[]);assert.equal(dead.company!.status,"ended");
 const moved=resolve(before,p([e({kind:"move",target:"milo",place:thing(before,"milo").place === "entry" ? "gate" : "entry"})]),0).world;assert.equal(moved.company!.status,"ended");
});

test("packed history retains follower positions and remembers orders as facts, not claims",()=>{
 let save=together();save=walkingSave(save,{left:12,top:85});save=add(save,companyProposal("stay"));for(let i=0;i<52;i++)save=add(save,wait);
 const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
 const memory=readJourney(packed);assert.ok(JSON.stringify(memory).includes("Milo is waiting here"));
});

test("invalid or unrelated walking snapshots cannot grant following or change other actors",()=>{
 const save=together();const good=walkingSave(save,{left:12,top:85}),entry=good.entries.at(-1)!;assert.ok("walk" in entry && entry.company);
 for(const company of [null,{point:{left:1000,top:50},blocked:false},{point:{left:12,top:85},blocked:"yes"},{point:{left:12,top:85},blocked:false,other:"gary"}])assert.equal(restoreSave({...good,entries:[...good.entries.slice(0,-1),{...entry,company}]}),null);
 assert.equal(restoreSave({...seed(),entries:[...seed().entries,entry]}),null);
 assert.equal(restoreSave({...good,entries:[...good.entries.slice(0,-1),{walk:{left:12,top:85}}]}),null);
 assert.throws(()=>applyCompanyPosition(restoreSave(seed())!,{point:{left:12,top:85},blocked:false}));
});

test("interrupting a walk checkpoints visible feet before the wait order, without a second movement or turn",()=>{
 const save=together(),walked=walkingSave(save,{left:12,top:85}),feet={player:{left:72,top:82},milo:{left:58,top:79}};
 const stopped=checkpointCompanyWalk(walked,feet),before=restoreSave(save)!;assert.equal(restoreSave(stopped)!.turn,before.turn);
 const out=restoreSave(add(stopped,companyProposal("stay")))!;assert.deepEqual(point(out,"milo"),feet.milo);assert.deepEqual(point(out,"player"),feet.player);assert.equal(out.turn,before.turn+1);
 const target=roomLayout(restoreSave(walked)!).pointFor("milo");
 // The old future follower position is not an obstacle after redirection.
 assert.ok(planWalk(restoreSave(walked)!,target,feet.player,feet.milo).route.length);
});
