import test from "node:test";
import assert from "node:assert/strict";
import { fastAction } from "../app/living-dungeon/journey/fast-action";
import { handleJourney, journeyAiInternals } from "../app/living-dungeon/journey/ai.server";
import { newCampaignSave } from "../app/living-dungeon/journey/side-trip";
import { checkProposal, restoreSave, resolve, type World } from "../app/living-dungeon/journey/engine";
const fresh = () => restoreSave(newCampaignSave())!;
test("exact loose pickup produces one canonical move and replays the same world", () => {
 for(const text of ["Pick up the brass bell.", "take Brass bell", "Please collect the brass bell!"]){
  const save=newCampaignSave(),w=restoreSave(save)!,before=JSON.stringify(w),p=fastAction(w,text)!;
  assert.ok(p,text);assert.equal(p.status,"ready");assert.equal(p.risk,"safe");assert.deepEqual(p.effects.map(e=>[e.kind,e.target,e.place]),[["move","bell","player"]]);assert.equal(checkProposal(w,p).ok,true);
  const out=resolve(w,p,0);assert.equal(out.success,true);assert.equal(out.world.turn,1);assert.equal(out.world.things.find(t=>t.id==="bell")!.place,"player");assert.deepEqual(out.world.agreements,w.agreements);assert.equal(out.world.garyPermission,false);
  assert.deepEqual(restoreSave({...save,entries:[{proposal:p,roll:0}]}),out.world);assert.equal(JSON.stringify(w),before);assert.equal(fastAction(out.world,text),null);
 }
});
test("social, risky, ambiguous, attached, reserved and absent items stay with AI",()=>{
 const cases:[string,(w:World)=>void][]=[
 ["NPC held",w=>{w.things.find(t=>t.id==="bell")!.place="gary";}],
 ["Milo held",w=>{w.things.find(t=>t.id==="bell")!.place="milo";}],
 ["owned stock",w=>{w.living!.gifts={...w.living!.gifts,bell:{from:"player",to:"gary",turn:0,previousLoans:[]}};}],
 ["burning",w=>{w.things.find(t=>t.id==="bell")!.tags.push("burning");}],
 ["fixed",w=>{w.things.find(t=>t.id==="bell")!.tags=[];}],
 ["absent",w=>{w.things.find(t=>t.id==="bell")!.room=1;}],
 ["duplicate",w=>{w.things.push({...w.things.find(t=>t.id==="bell")!,id:"second-bell"});}],
 ["attached",w=>{w.attachments.push({target:"bell",material:"cloth",mode:"muffle"});}],
 ["reserved",w=>{w.helper={item:"bell",room:0,phase:"collecting",status:"working",message:"",started:0};}],
 ["bound player",w=>{w.things.find(t=>t.id==="player")!.tags.push("bound");}]
 ];
 for(const [name,change] of cases){const w=fresh();change(w);const before=JSON.stringify(w);assert.equal(fastAction(w,"Pick up the brass bell."),null,name);assert.equal(JSON.stringify(w),before,name);}
 for(const text of ["Take Gary's iron key","Pick up the bell","Pick it up","Pick up everything","Pick up the brass bell and ring it","Pick up the brass bell if Gary agrees","Don't pick up the brass bell","Can I take the brass bell?","Say pick up the brass bell","Pick up the brass bell\nthen wait","Pick up the brass bell, please","Pick up the old cloak to disguise myself"]){assert.equal(fastAction(fresh(),text),null,text);}
 for(const suffix of ["and free Milo", "while Gary looks away", "to free Milo", "& free Milo", "or free Milo"]){
  const named=fresh();named.things.find(t=>t.id==="bell")!.name=`Brass bell ${suffix}`;assert.equal(fastAction(named,`Pick up the brass bell ${suffix}`),null);
 }
 const crafted=fresh();crafted.things.find(t=>t.id==="bell")!.id="made-1-0";assert.equal(fastAction(crafted,"Pick up the brass bell"),null);
 assert.equal(fastAction(fresh(),"Pick up the brass bell",{selected:"bell",turns:[{attempt:"Borrow the key",question:"What do you offer?"}]}),null);
});
test("HTTP pickup skips provider only after authorization and binds an unchanged save",async()=>{
 journeyAiInternals.clearCache();const save=newCampaignSave(),before=JSON.stringify(save);let calls=0,auth=0;
 const req=()=>new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify({save,text:"Pick up the brass bell.",requestId:"fast-pickup-synthetic",sequenceContinuation:false})});
 const opts={env:{OPENAI_API_KEY:"synthetic-only",LIVING_DUNGEON_AI_ENABLED:"true"},fetchImpl:async()=>{calls++;throw new Error("No paid provider");}};
 const response=await handleJourney(req(),{...opts,authorize:async()=>{auth++;return "allowed";}}),reply=await response.json();assert.equal(reply.source,"rules");assert.equal(auth,1);assert.equal(calls,0);assert.equal(response.headers.get("X-Journey-Provider-Attempts"),"0");assert.equal(reply.runId,save.runId);assert.equal(reply.revision,0);assert.deepEqual(reply.queuedActions,[]);assert.equal(JSON.stringify(save),before);
 const denied=await handleJourney(req(),{...opts,authorize:async()=>"unavailable"});assert.equal((await denied.json()).source,"unavailable");assert.equal(calls,0);
});
