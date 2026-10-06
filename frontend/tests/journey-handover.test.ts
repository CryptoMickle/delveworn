import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,checkProposal,resolve,travelProposal,type Save} from '../app/living-dungeon/journey/engine';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {sealAuthority} from '../app/living-dungeon/journey/heart-rules';
import {hasUnsupportedOutcomeClaim} from '../app/living-dungeon/journey/dialogue';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {handleJourney} from '../app/living-dungeon/journey/ai.server';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {heartSave} from './fixtures/heart-journey';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
const original=heartSave(10);
const originalRaw=JSON.stringify(original);
const originalWorld=restoreSave(original)!;
const fresh=()=>structuredClone(originalWorld);
const handover=()=>p([e({kind:'agreement',target:'overseer',name:'handover',materials:['control-seal']})],{risk:'uncertain',understanding:'Ask the Overseer to hand over the control seal.',assumption:'He keeps ownership and may refuse.',reason:'If he agrees, he puts the seal in your satchel.'});
const take=()=>p([e({kind:'move',target:'control-seal',place:'player'})]);
test('a handover transfers the actual seal within reach without a gift, friendship or passage',()=>{
 const before=fresh(),r=resolve(before,handover(),0),after=r.world;
 assert.equal(r.success,true);assert.equal(after.turn,before.turn+1);assert.equal(after.things.find(t=>t.id==='control-seal')!.place,'player');assert.equal(sealAuthority(after),true);
 assert.equal(itemOwner(after,'control-seal'),'overseer');assert.equal(after.living!.gifts?.['control-seal'],undefined);
 assert.deepEqual(after.living!.debts,before.living!.debts);assert.deepEqual(after.living!.trust,before.living!.trust);assert.deepEqual(after.combat,before.combat);assert.deepEqual(after.things.find(t=>t.id==='overseer')!.tags,[]);
 assert.equal(after.things.find(t=>t.id==='office-exit')!.tags.includes('open'),false);
 const layout=roomLayout(after);assert.ok(floorDistance(layout.pointFor('player'),layout.pointFor('overseer'))<=12.1);
 const staged=stageRoomTurn(before,handover(),r);assert.ok(staged.beats.some(b=>b.kind==='transfer'&&b.target==='control-seal'));assert.ok(staged.beats.some(b=>b.kind==='notice'&&/still belongs to/.test(b.text)));
 assert.equal(checkProposal(after,handover()).ok,false);
});
test('a refused handover leaves the seal and promises untouched without starting a theft fight',()=>{
 const before=fresh(),r=resolve(before,handover(),99);assert.equal(r.success,false);assert.equal(r.world.things.find(t=>t.id==='control-seal')!.place,'overseer');assert.equal(sealAuthority(r.world),false);
 assert.deepEqual(r.world.combat,before.combat);assert.deepEqual(r.world.living!.debts,before.living!.debts);assert.equal(r.world.turn,before.turn+1);
});
test('explicit borrowing records a return promise and returns the same physical seal',()=>{
 const before=fresh(),loan=p([e({kind:'promise',target:'overseer',name:'return-item',materials:['control-seal'],text:'I will return your seal.'}),...handover().effects],{risk:'uncertain'});
 assert.deepEqual(resolve(before,loan,99).world.living!.debts,before.living!.debts);
 const r=resolve(before,loan,0);assert.equal(r.success,true);assert.equal(r.world.living!.debts.at(-1)!.status,'active');
 const back=resolve(r.world,p([e({kind:'move',target:'control-seal',place:'overseer'})]),0);assert.equal(back.success,true);assert.equal(back.world.living!.debts.at(-1)!.status,'kept');assert.equal(itemOwner(back.world,'control-seal'),'overseer');assert.equal(sealAuthority(back.world),false);
 assert.equal(checkProposal(back.world,take()).ok,false,'permission is not permanent access');
 const again=resolve(back.world,handover(),0);assert.equal(again.success,true);assert.equal(again.world.living!.debts.at(-1)!.status,'active','reborrowing does not erase the original return obligation');
});
test('unconsented taking still requires bold theft, while a new handover can be refused',()=>{
 const w=fresh();assert.equal(checkProposal(w,take()).ok,false);const theft={...take(),risk:'bold' as const};assert.equal(checkProposal(w,theft).ok,true);assert.ok(resolve(w,theft,0).world.combat?.engaged.includes('overseer'));assert.equal(checkProposal(w,{...handover(),risk:'safe'}).ok,false);
});
test('handover cannot bypass absence, restraint, combat, ownership or occupied materials',()=>{
 for(const scenario of ['absent','bound','combat','defeated','other-owner','elsewhere','attached','bound-player']){
  const w=fresh(),person=w.things.find(t=>t.id==='overseer')!,seal=w.things.find(t=>t.id==='control-seal')!;
  if(scenario==='absent')person.room=9;if(scenario==='bound')person.tags.push('bound');
  if(scenario==='combat'||scenario==='defeated')w.combat={health:scenario==='defeated'?{overseer:0}:{},engaged:scenario==='combat'?['overseer']:[],disarmed:[],surrendered:[],openingTurn:null};
  if(scenario==='other-owner')w.living!.gifts={'control-seal':{from:'overseer',turn:1,previousLoans:[]}};
  if(scenario==='elsewhere')seal.place='table';if(scenario==='attached')w.attachments.push({material:'control-seal',target:'office-register',mode:'brace'});if(scenario==='bound-player')w.things.find(t=>t.id==='player')!.tags.push('bound');
  assert.equal(checkProposal(w,handover()).ok,false,scenario);
 }
});
test('handover survives travel, reload and packing, with a grounded transfer memory',()=>{
 let save:Save=placementStep(structuredClone(original),handover());let w=restoreSave(save)!;
 assert.ok(readJourney(save)!.memory.events.some(x=>x.kind==='transfer'&&x.subjects.includes('control-seal')&&/satchel/.test(x.text)));
 save=placementStep(save,travelProposal(w,8));w=restoreSave(save)!;assert.equal(w.things.find(t=>t.id==='control-seal')!.place,'player');assert.equal(itemOwner(w,'control-seal'),'overseer');
 for(let i=0;i<60;i++)save.entries.push({proposal:wait,roll:0});const before=restoreSave(save);save=compactSave(save);assert.ok(save.archive);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),before);assert.equal(JSON.stringify(original),originalRaw);
});
test('speech cannot create permission; real handover, questions and conditional offers remain valid',()=>{
 const w=fresh(),line=e({kind:'say',target:'overseer',text:'You may take the control seal.'});assert.equal(hasUnsupportedOutcomeClaim(w,p([line])),true);assert.equal(hasUnsupportedOutcomeClaim(w,p([...handover().effects,line],{risk:'uncertain'})),false);
 for(const text of ['If you return it, you may take the control seal.','Would you like to borrow the control seal?','You cannot take the control seal.'])assert.equal(hasUnsupportedOutcomeClaim(w,p([e({...line,text})])),false,text);
 assert.equal(hasUnsupportedOutcomeClaim(w,p([e({...line,target:'player'})])),false);
});
for(const repaired of [true,false])test(`AI ${repaired?'repairs':'truthfully rejects'} the screenshot move without invented permission`,async()=>{
 const save=structuredClone(original);save.runId=`handover-test-${repaired}`;let calls=0;
 const res=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:'take seal from overseer',save,requestId:`handover-${repaired}`,conversation:{selected:'office-register',turns:[]}})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{
  const body=JSON.parse(String(init?.body));assert.match(providerInstructionsText(body),/name handover/);assert.match(providerInstructionsText(body),/no extra move/i);const context=JSON.parse(providerInputText(body));assert.equal(context.conversation.selected,'office-register');calls++;if(calls===2)assert.match(providerInstructionsText(body),/REPAIR the interpretation once/);
  return Response.json({status:'completed',output_text:JSON.stringify(repaired&&calls===2?handover():{...take(),understanding:'You take the seal with permission.'})});
 })as typeof fetch});
 const reply=await res.json();assert.equal(calls,2);assert.equal(reply.proposal.status,repaired?'ready':'clarify');
 if(repaired){assert.equal(reply.proposal.effects[0].name,'handover');assert.equal(resolve(fresh(),reply.proposal,0).success,true);}else{assert.equal(reply.proposal.understanding,'That attempt cannot happen as proposed.');assert.deepEqual(reply.proposal.effects,[]);}
});
