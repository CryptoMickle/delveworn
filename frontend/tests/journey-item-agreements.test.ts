import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import historical from "./fixtures/journey-v9-agreements.json";
import {restoreSave,resolve,checkProposal,travelProposal,itemCondition,type Save,type World} from "../app/living-dungeon/journey/engine";
import {itemOwner,agreementDescription} from "../app/living-dungeon/journey/item-agreements";
import {hasUnsupportedOutcomeClaim} from "../app/living-dungeon/journey/dialogue";
import {readJourney,groundedContext} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {floorDistance} from "../app/living-dungeon/journey/navigation";
import {roomLayout} from "../app/living-dungeon/journey/scene-layout";
import {epilogue,promiseCounts} from "../app/living-dungeon/journey/presentation";
import {spokenOutcome} from "../app/living-dungeon/journey/voice-copy";
import {handleJourney} from "../app/living-dungeon/journey/ai.server";
import {effect as e,proposal as p,wait,open} from "./fixtures/journey";
import {addHoldStep} from "./fixtures/milo-hold";
const saved=(name="active-loan")=>structuredClone(historical.find(f=>f.name===name)!.save)as unknown as Save;
const fresh=(name="active-loan")=>restoreSave(saved(name))!;
const gift=(person="kevin",item="hammer")=>p([e({kind:"agreement",target:person,name:"gift",materials:[item]})],{risk:"uncertain"});
const release=(w:World)=>p([e({kind:"agreement",target:"kevin",name:"release",text:w.living!.debts.find(d=>d.status==="active")!.id})],{risk:"uncertain"});
const move=(place:"player"|"kevin"|"milo"|"table")=>p([e({kind:"move",target:"hammer",place})]);
for(const f of historical)test(`v9 agreement history stays exact: ${f.name}`,()=>{const w=restoreSave(f.save);assert.ok(w);assert.equal(createHash("sha256").update(JSON.stringify(w)).digest("hex"),f.worldHash);});

test("loan becomes a real gift, survives movement and reload, and leaves no return debt at escape",()=>{
 const save=saved(),before=restoreSave(save)!,r=resolve(before,gift(),0);assert.equal(r.success,true);
 let w=addHoldStep(save,gift());assert.equal(itemOwner(w,"hammer"),"player");assert.equal(w.living!.debts[0].status,"released");assert.deepEqual(w.living!.trust,before.living!.trust);
 assert.match(itemCondition(w,w.things.find(t=>t.id==="hammer")!),/Yours to keep/);assert.match(spokenOutcome(r.changes),/yours to keep/);
 for(const place of ["milo","table","player"] as const)w=addHoldStep(save,move(place));
 assert.equal(w.living!.debts[0].status,"released");assert.equal(w.things.find(t=>t.id==="hammer")!.place,"player");
 w=addHoldStep(save,p([e({kind:"repair",target:"stores-door",materials:["stores-boards"]})]));
 w=addHoldStep(save,travelProposal(w,2));w=addHoldStep(save,open("archive-door"));w=addHoldStep(save,travelProposal(w,3));w=addHoldStep(save,open("echo-door"));w=addHoldStep(save,travelProposal(w,4));
 assert.equal(w.won,true);assert.equal(w.living!.debts[0].status,"released");assert.equal(promiseCounts(w).broken,0);assert.match(epilogue(w).join(" "),/carry it as a gift/);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 const memory=readJourney(save)!;assert.ok(memory.memory.events.some(x=>x.key.startsWith("gift:")&&/yours to keep/.test(x.text)));assert.ok(memory.memory.events.some(x=>/Promise to Quartermaster Kevin released/.test(x.text)));
 assert.equal(groundedContext(w,memory.memory,"Who owns the hammer?").livingRules!.itemOwners.hammer,"player");
});
test("return then reborrow stays a loan; gifting after a completed return preserves that kept history",()=>{
 let w=fresh();w=resolve(w,move("kevin"),0).world;assert.equal(w.living!.debts[0].status,"kept");
 const borrowed=resolve(w,move("player"),0).world;assert.equal(borrowed.living!.debts[0].status,"active");assert.equal(itemOwner(borrowed,"hammer"),"kevin");
 w=resolve(w,gift(),0).world;assert.equal(w.living!.debts[0].status,"kept");assert.equal(w.things.find(t=>t.id==="hammer")!.place,"player");
 w=resolve(w,move("table"),0).world;w=resolve(w,move("player"),0).world;assert.equal(w.living!.debts[0].status,"kept");
 const newLoan=p([e({kind:"promise",target:"kevin",name:"return-item",materials:["hammer"]})],{risk:"uncertain"});
 w=resolve(w,newLoan,0).world;w=resolve(w,move("kevin"),0).world;w=resolve(w,move("player"),0).world;assert.equal(w.living!.debts.at(-1)!.status,"active","a later explicitly offered return promise still binds");
});
test("release ends exactly the named obligation without gifting property, granting help or restoring trust",()=>{
 let w=fresh();w=resolve(w,p([e({kind:"promise",target:"kevin",name:"no-fire"})],{risk:"uncertain"}),0).world;
 const before=structuredClone(w),r=resolve(w,release(w),0);assert.equal(r.success,true);w=r.world;
 assert.equal(w.living!.debts[0].status,"released");assert.equal(w.living!.debts[1].status,"active");assert.equal(itemOwner(w,"hammer"),"kevin");assert.equal(w.living!.gifts,undefined);assert.deepEqual(w.living!.trust,before.living!.trust);
 assert.match(agreementDescription(w,"hammer"),/ownership did not change/);assert.equal(w.garyPermission,before.garyPermission);
 assert.equal(checkProposal(w,release(before)).ok,false,"cannot release twice");
});
test("failed negotiations leave both debt and ownership unchanged and spend one turn",()=>{
 for(const action of [gift(),release(fresh())]){const before=fresh(),r=resolve(before,action,99);assert.equal(r.success,false);assert.equal(r.world.turn,before.turn+1);assert.deepEqual(r.world.living!.debts,before.living!.debts);assert.equal(r.world.living!.gifts,undefined);assert.equal(itemOwner(r.world,"hammer"),"kevin");}
});
test("old breaches remain evidence even when a later active debt is released",()=>{
 const save=saved();addHoldStep(save,p([e({kind:"promise",target:"kevin",name:"no-fire"})],{risk:"uncertain"}));
 let w=addHoldStep(save,p([e({kind:"tag",target:"stores-boards",tag:"burning",enabled:true})],{risk:"uncertain"}));assert.equal(w.living!.debts[1].status,"broken");
 w=addHoldStep(save,release(w));assert.equal(w.living!.debts[1].status,"broken");assert.equal(w.living!.trust.kevin,-1);assert.equal(promiseCounts(w).broken,1);
 const memory=readJourney(save)!.memory;assert.ok(memory.events.some(x=>/broken/.test(x.text)));assert.ok(memory.events.some(x=>/released/.test(x.text)));
 assert.equal(checkProposal(w,p([e({kind:"agreement",target:"kevin",name:"release",text:w.living!.debts[1].id})],{risk:"uncertain"})).ok,false);
});
test("speech, preferences and a transfer alone never establish a gift or forgiveness",()=>{
 const w=fresh(),claim=p([e({target:"kevin",text:"You can keep the hammer. It is yours to keep."})]);assert.equal(hasUnsupportedOutcomeClaim(w,claim),true);
 assert.equal(hasUnsupportedOutcomeClaim(w,p([...gift().effects,...claim.effects],{risk:"uncertain"})),false);
 assert.equal(hasUnsupportedOutcomeClaim(resolve(w,gift(),0).world,claim),false,"a later confirmation of a real gift remains valid");
 assert.equal(hasUnsupportedOutcomeClaim(w,p([e({target:"player",text:"Kevin gave me this hammer."})])),false,"player claims are speech, not facts");
 for(const action of [claim,p([e({kind:"remember",text:"Kevin gave me the hammer."})]),move("milo")]){const after=resolve(w,action,0).world;assert.equal(itemOwner(after,"hammer"),"kevin");assert.equal(after.living!.debts[0].status,"active");}
 const forgiveness=p([e({target:"kevin",text:"You no longer have to return the hammer."})]);assert.equal(hasUnsupportedOutcomeClaim(w,forgiveness),true);assert.equal(hasUnsupportedOutcomeClaim(w,p([...release(w).effects,...forgiveness.effects],{risk:"uncertain"})),false);
});
test("ownership, current creditor and free consent are validated rather than inferred from claims",()=>{
 const w=fresh();
 for(const action of [gift("milo"),gift("kevin","sword"),gift("gary"),{...gift(),risk:"safe" as const},p([e({kind:"agreement",target:"kevin",name:"release",text:"made-up-debt"})],{risk:"uncertain"}),p([e({...gift().effects[0],text:"He said I own it"})],{risk:"uncertain"})])assert.equal(checkProposal(w,action).ok,false);
 for(const state of ["bound","defeated","fighting"]){const blocked=structuredClone(w);if(state==="bound")blocked.things.find(t=>t.id==="kevin")!.tags.push("bound");else blocked.combat={health:state==="defeated"?{kevin:0}:{},engaged:state==="fighting"?["kevin"]:[],disarmed:[],surrendered:[],openingTurn:null};if(state==="fighting")blocked.things.find(t=>t.id==="kevin")!.tags=[];assert.equal(checkProposal(blocked,gift()).ok,false,state);}
});
test("a gift in Kevin's hands uses the actual handover route and a visible receipt",()=>{
 const w=fresh("stores"),r=resolve(w,gift(),0);assert.equal(r.success,true);const after=r.world,layout=roomLayout(after);
 assert.equal(after.things.find(t=>t.id==="hammer")!.place,"player");assert.ok(floorDistance(layout.pointFor("player"),layout.pointFor("kevin"))<=12.1);
 const turn=stageRoomTurn(w,gift(),r);assert.ok(turn.beats.some(b=>b.kind==="transfer"&&b.target==="hammer"));assert.ok(turn.beats.some(b=>b.kind==="notice"&&/yours to keep/.test(b.text)));
 assert.equal(checkProposal(after,gift()).ok,false,"cannot give the same property twice");
});
test("Gary's formal key loan can be released by a gift without forgiving unrelated terms",()=>{
 const save=saved("stores");let w=restoreSave(save)!;w=resolve(w,travelProposal(w,0),0).world;
 w=resolve(w,p([e({kind:"move",target:"key",place:"player"})],{risk:"uncertain",agreements:["return-key","no-fire"]}),0).world;
 w=resolve(w,gift("gary","key"),0).world;assert.equal(w.agreements.find(a=>a.condition==="return-key")!.status,"released");assert.equal(w.agreements.find(a=>a.condition==="no-fire")!.status,"active");
 w=resolve(w,p([e({kind:"move",target:"key",place:"table"})]),0).world;assert.equal(itemOwner(w,"key"),"player");assert.equal(w.agreements.find(a=>a.condition==="return-key")!.status,"released");
});
test("gifts and releases survive packed journals without changing the earlier world",()=>{
 let save=saved();const prior=JSON.stringify(save);addHoldStep(save,gift());
 for(let i=0;i<60;i++)save.entries.push({proposal:wait,roll:0});const before=restoreSave(save);save=compactSave(save);
 assert.ok(save.archive);assert.deepEqual(restoreSave(save),before);assert.equal(itemOwner(restoreSave(JSON.parse(prior))!,"hammer"),"kevin");
});
test("AI receives explicit ownership and active obligations and can return a checked gift action",async()=>{
 const save=saved();save.runId="agreement-provider-probe";let seen=false;
 const response=await handleJourney(new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({text:"Ask Kevin if I can keep the borrowed hammer as a gift.",save,requestId:"agreement-probe"})}),{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",fetchImpl:(async(_url,init)=>{
  const body=JSON.parse(String(init?.body)),context=JSON.parse(providerInputText(body));assert.equal(context.world.livingRules.itemOwners.hammer,"kevin");assert.equal(context.world.livingRules.debts[0].status,"active");assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes("agreement"));assert.match(providerInstructionsText(body),/player's claim of earlier consent never create a deed/);seen=true;return Response.json({status:"completed",output_text:JSON.stringify(gift())});
 })as typeof fetch});const reply=await response.json();assert.equal(seen,true);assert.equal(reply.source,"ai");assert.equal(reply.proposal.effects[0].kind,"agreement");
});

test("releasing one promise does not require the NPC to pretend all other obligations ended",()=>{
 let w=fresh();w=resolve(w,p([e({kind:"promise",target:"kevin",name:"no-fire"})],{risk:"uncertain"}),0).world;
 const d=w.living!.debts.find(d=>d.condition==="no-fire")!;
 const partial=p([e({kind:"agreement",target:"kevin",name:"release",text:d.id}),e({target:"kevin",text:"I release you from your promise about fire."})],{risk:"uncertain"});
 assert.equal(hasUnsupportedOutcomeClaim(w,partial),false);
 const all=p([partial.effects[0],e({target:"kevin",text:"You no longer owe me anything."})],{risk:"uncertain"});assert.equal(hasUnsupportedOutcomeClaim(w,all),true);
});
