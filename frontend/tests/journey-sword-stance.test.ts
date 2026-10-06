import { providerInstructionsText } from "./helpers/provider-request";
import test from "node:test";
import assert from "node:assert/strict";
import captured from "./fixtures/sword-stance-live.json";
import {checkProposal,resolve,restoreSave,validProposal,walkingSave,type Save,type Proposal} from "../app/living-dungeon/journey/engine";
import {newOpeningSave,newHeartSave} from "../app/living-dungeon/journey/side-trip";
import {stageRoomTurn} from "../app/living-dungeon/journey/interaction-staging";
import {readJourney} from "../app/living-dungeon/journey/journal-memory";
import {compactSave} from "../app/living-dungeon/journey/save-archive";
import {handleJourney,journeyAiInternals} from "../app/living-dungeon/journey/ai.server";
import {combatContext,combatProposal,vitality} from "../app/living-dungeon/journey/combat";
import {requestedSwordStance,swordStanceIssue} from "../app/living-dungeon/journey/sword-stance";
import {effect as e,proposal as p} from "./fixtures/journey";
const stance=(name:"sheathe"|"draw")=>p([e({kind:"sword",target:"player",name,place:"player"})]);
const fresh=()=>restoreSave(newOpeningSave())!;
const row=captured as unknown as {request:{save:Save;text:string;conversation:unknown;requestId:string};proposal:Proposal};
function corrected(){const plan=structuredClone(row.proposal);plan.effects.unshift(stance("sheathe").effects[0]);return plan;}

test("a new explicit stance changes only sword state, consumes one turn and has no permission or peace effect",()=>{
 const w=fresh(),plan=stance("sheathe");assert.equal(validProposal(plan),true);assert.equal(checkProposal(w,plan).ok,true);
 const out=resolve(w,plan,0);assert.equal(out.world.turn,w.turn+1);assert.equal(out.world.swordSheathed,true);
 assert.equal(out.world.garyPermission,w.garyPermission);assert.equal(out.world.garyTrust,w.garyTrust);assert.deepEqual(out.world.things,w.things);assert.deepEqual(out.world.agreements,w.agreements);
 assert.equal(combatContext(out.world).swordStance,"sheathed");assert.equal(checkProposal(out.world,plan).ok,false);
 const drawn=resolve(out.world,stance("draw"),0);assert.equal(drawn.world.swordSheathed,undefined);assert.equal(combatContext(drawn.world).swordStance,"drawn");
 assert.equal(checkProposal(drawn.world,stance("draw")).ok,false);
});

test("sheathing survives real walking, journal, compact replay and reload with one stance beat",()=>{
 let save=newOpeningSave();const w=restoreSave(save)!,plan=stance("sheathe"),out=resolve(w,plan,0),turn=stageRoomTurn(w,plan,out);
 assert.equal(turn.beats.length,1);assert.equal(turn.beats[0].frame!.swordSheathed,true);
 save={...save,entries:[...save.entries,{proposal:plan,roll:0,scene:turn.positions}]};save=walkingSave(save,{left:20,top:72});
 const replay=readJourney(JSON.parse(JSON.stringify(compactSave(save))))!;assert.equal(replay.world.swordSheathed,true);assert.ok(replay.memory.events.some(x=>x.key.startsWith("sword:")&&x.text.includes("sheathed")));
});

for(const [kind,roll] of [["strike",0],["strike",99],["disarm",0],["defend",0]] as const)test(`sheathed ${kind} at controlled roll ${roll} draws visibly before use with its original turn cost`,()=>{
 let w=fresh();w=resolve(w,stance("sheathe"),0).world;
 if(kind==="defend")w.combat={health:{},disarmed:[],engaged:["gary"],surrendered:[],openingTurn:null};
 const plan=combatProposal(kind,kind==="defend"?"player":"gary"),out=resolve(w,plan,roll),turn=stageRoomTurn(w,plan,out);
 assert.equal(out.world.turn,w.turn+1);assert.equal(out.world.swordSheathed,undefined);
 const first=turn.beats.findIndex(b=>b.text==="You draw your sword.");assert.ok(first>=0);
 assert.equal(turn.beats[first].frame!.swordSheathed,undefined);assert.ok(!turn.beats.slice(first).some(b=>b.frame?.swordSheathed));
 assert.ok(out.changes.some(s=>s==="You draw your sword before using it."));
 if(kind==="strike"&&roll===0)assert.equal(vitality(out.world,"gary").health,7);
});

test("an improvised strike or thrown torch leaves the sword sheathed; a forced chain explicitly using it draws it",()=>{
 const w=resolve(fresh(),stance("sheathe"),0).world;
 const strike={...combatProposal("strike","gary"),effects:[e({kind:"strike",target:"gary",materials:["planks"]})]};
 assert.equal(resolve(w,strike,0).world.swordSheathed,true);
 const thrown=p([e({kind:"throw",target:"gary",materials:["torch"]})],{risk:"uncertain"});
 assert.equal(resolve(w,thrown,0).world.swordSheathed,true);
 const release=p([e({kind:"unshackle",target:"milo",materials:["equipped-sword"]})],{risk:"bold"});
 assert.equal(resolve(w,release,99).world.swordSheathed,undefined);
});

test("putting the sword away does not end a fight or stop retaliation",()=>{
 const w=fresh();w.combat={health:{},disarmed:[],engaged:["gary"],surrendered:[],openingTurn:null};
 const out=resolve(w,stance("sheathe"),0);assert.equal(out.world.swordSheathed,true);assert.ok(out.world.combat!.engaged.includes("gary"));assert.ok(vitality(out.world,"player").health<vitality(w,"player").health);
});

test("unavailable equipment, bound hands, other targets and older journeys cannot use the new stance",()=>{
 for(const bad of ["bound","disarmed","target","materials","old"]){
  const w=bad==="old"?restoreSave(newHeartSave())!:fresh(),plan=stance("sheathe");
  if(bad==="bound")w.things.find(t=>t.id==="player")!.tags.push("bound");
  if(bad==="disarmed")w.combat={health:{},disarmed:["player"],engaged:[],surrendered:[],openingTurn:null};
  if(bad==="target")plan.effects[0].target="gary";
  if(bad==="materials")plan.effects[0].materials=["planks"];
  assert.equal(checkProposal(w,plan).ok,false,bad);
 }
});

test("captured peaceful approach sheaths before the negotiation; refusal keeps the real stance but no gate permission",()=>{
 const w=restoreSave(row.request.save)!,plan=corrected();
 assert.equal(requestedSwordStance(row.request.text),"sheathe");assert.ok(swordStanceIssue(w,row.proposal,row.request.text));
 const good=resolve(w,plan,0),failed=resolve(w,plan,99),turn=stageRoomTurn(w,plan,good);
 assert.equal(good.world.swordSheathed,true);assert.equal(failed.world.swordSheathed,true);assert.equal(failed.success,false);
 assert.equal(failed.world.things.find(t=>t.id==="echo-door")!.tags.includes("open"),false);
 const speech=turn.beats.findIndex(b=>b.kind==="speech");assert.ok(speech>0);assert.ok(turn.beats.slice(0,speech).some(b=>b.frame?.swordSheathed));
});

for(const text of ["Can I sheathe my sword?","I sheathed my sword earlier.","Do not sheathe my sword.","If I draw my sword, what will Gary do?","I am thinking about putting away my sword."])
 test(`stance is not inferred from ${text}`,()=>assert.equal(requestedSwordStance(text),undefined));

test("actual captured omitted stance gets one bounded free repair and preserves the rest of the proposal",async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const request=new Request("https://delveworn.app/api/living-dungeon/journey",{method:"POST",headers:{origin:"https://delveworn.app","content-type":"application/json"},body:JSON.stringify(row.request)});
 const reply=await handleJourney(request,{env:{LIVING_DUNGEON_AI_ENABLED:"true",OPENAI_API_KEY:"test"},authorize:async()=>"allowed",timeoutMs:30000,fetchImpl:async(_url,init)=>{
  const body=JSON.parse(String(init?.body));assert.ok(body.text.format.schema.properties.effects.items.properties.kind.enum.includes("sword"));calls++;
  if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once:[\s\S]*explicitly asked to sheathe/);
  return Response.json({status:"completed",output_text:JSON.stringify(calls===1?row.proposal:corrected())});
 }});
 const json=await reply.json();assert.equal(calls,2);assert.equal(json.source,"ai");assert.deepEqual(json.proposal,corrected());
});

test("explicit draw-and-strike uses automatic draw without an invalid extra combat effect, even on a miss",()=>{
 const w=resolve(fresh(),stance("sheathe"),0).world,plan=combatProposal("strike","gary");
 assert.equal(swordStanceIssue(w,plan,"Draw my sword and strike Gary."),"");
 const out=resolve(w,plan,99);assert.equal(out.success,false);assert.equal(out.world.swordSheathed,undefined);assert.equal(out.world.turn,w.turn+1);
});
