import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,checkProposal,travelProposal,type World} from '../app/living-dungeon/journey/engine';
import {kevinThankYouOffer,thankYouGiftProposal,itemOwner,agreementDescription} from '../app/living-dungeon/journey/item-agreements';
import {npcMotive,npcMotives} from '../app/living-dungeon/journey/npc-motives';
import {readJourney,groundedContext} from '../app/living-dungeon/journey/journal-memory';
import {hasUnsupportedOutcomeClaim} from '../app/living-dungeon/journey/dialogue';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {handleJourney} from '../app/living-dungeon/journey/ai.server';
import {kevinSave,returnHammer} from './fixtures/npc-motives';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
const ready=()=>restoreSave(kevinSave())!;
const accept=thankYouGiftProposal;

test('Kevin offers thanks only after real support and a kept return promise, without granting ownership',()=>{
  for(const stage of ['arrive','borrow','repair'] as const)assert.equal(kevinThankYouOffer(restoreSave(kevinSave(stage))!),false,stage);
  const w=ready(),original=JSON.stringify(w);
  assert.equal(kevinThankYouOffer(w),true);assert.equal(npcMotive(w,'kevin')!.offer,'thanks-gift');
  assert.equal(itemOwner(w,'hammer'),'kevin');assert.equal(JSON.stringify(w),original,'inspection is read-only');
  assert.deepEqual(Object.keys(npcMotives(w)),['kevin']);
});
test('accepting the standing offer is reliable, reaches the handover and records the actual reason',()=>{
  const save=kevinSave(),before=restoreSave(save)!;
  assert.equal(checkProposal(before,accept()).chance,100);
  const result=resolve(before,accept(),99),after=result.world;
  assert.equal(result.success,true);assert.equal(after.turn,before.turn+1);
  assert.equal(itemOwner(after,'hammer'),'player');assert.equal(after.things.find(t=>t.id==='hammer')!.place,'player');
  assert.equal(after.living!.debts.find(d=>d.person==='kevin')!.status,'kept');
  assert.equal(after.living!.gifts!.hammer.reason,'ramp-and-return');assert.equal(kevinThankYouOffer(after),false);
  const staged=stageRoomTurn(before,accept(),result),transfer=staged.beats.find(b=>b.kind==='transfer'&&b.target==='hammer');
  assert.ok(transfer);assert.ok(staged.beats.some(b=>b.kind==='approach'&&b.target==='player'));
  assert.ok(floorDistance(roomLayout(after).pointFor('player'),roomLayout(after).pointFor('kevin'))<=12.1);
  const saved=placementStep(save,accept(),99),memory=readJourney(saved)!;
  assert.ok(memory.memory.events.some(event=>event.key.startsWith('gift:')&&/supported ramp and your kept return promise/.test(event.text)));
  assert.match(agreementDescription(after,'hammer'),/Kevin’s thanks/);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(saved))),memory.world);
});
test('the same offer cannot be accepted twice, mixed with other actions or used to grant someone else’s property',()=>{
  const w=ready(),r=resolve(w,accept(),99);
  const invalid = [p([...accept().effects,e({target:'kevin',text:'Thank you.'})]),p(accept().effects,{risk:'uncertain'}),p([e({...accept().effects[0],target:'gary'})]),p([e({...accept().effects[0],materials:['canvas']})])];
  for(const action of invalid)assert.equal(checkProposal(w,action).ok,false);
  assert.equal(checkProposal(r.world,accept()).ok,false);
});
test('Kevin’s thanks preserves a separate obligation to someone else and names only his own release',()=>{
  const before=ready();before.living!.debts.push({id:'gary-hammer',person:'gary',condition:'return-item',item:'hammer',status:'active',text:'Bring the hammer back to Gary.'});
  const result=resolve(before,accept(),99);
  assert.equal(result.world.living!.debts.find(d=>d.id==='gary-hammer')!.status,'active');
  assert.match(result.changes.join(' '),/You do not owe Kevin this hammer back/);
  assert.match(agreementDescription(result.world,'hammer'),/your separate promise still applies/);
});
test('stale or invented favours cannot bypass Kevin’s current conditions',()=>{
  const edits:Record<string,(w:World)=>void>={
    'no real return':w=>{w.living!.debts=w.living!.debts.filter(d=>d.person!=='kevin');},
    'unkept return':w=>{w.living!.debts.find(d=>d.person==='kevin')!.status='active';},
    'broken promise':w=>{w.living!.debts.push({id:'local-breach',person:'kevin',condition:'no-fire',item:'',text:'No fire',status:'broken'});},
    'missing support':w=>{w.attachments=[];},
    'ramp closed':w=>{w.things.find(t=>t.id==='stores-door')!.tags=['wooden'];},
    'ramp broken':w=>{w.things.find(t=>t.id==='stores-door')!.tags.push('broken');},
    'support burning':w=>{w.things.find(t=>t.id==='stores-boards')!.tags.push('burning');},
    'hammer elsewhere':w=>{w.things.find(t=>t.id==='hammer')!.place='milo';},
    'hammer broken':w=>{w.things.find(t=>t.id==='hammer')!.tags.push('broken');},
    'hammer occupied':w=>{w.living!.links.push({kind:'tether',material:'hammer',target:'stores-door'});},
    'absent Kevin':w=>{w.things.find(t=>t.id==='kevin')!.room=0;},
    'hostile Kevin':w=>{w.things.find(t=>t.id==='kevin')!.tags=[];},
    'bound Kevin':w=>{w.things.find(t=>t.id==='kevin')!.tags.push('bound');},
    'defeated Kevin':w=>{w.combat={health:{kevin:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};},
    'yielded Kevin':w=>{w.combat={health:{},engaged:[],disarmed:[],surrendered:['kevin'],openingTurn:null};},
    'elsewhere':w=>{w.room=2;},'finished':w=>{w.won=true;},
  };
  const original=ready();
  for(const [label,edit] of Object.entries(edits)){const w=structuredClone(original);edit(w);assert.equal(kevinThankYouOffer(w),false,label);assert.equal(checkProposal(w,accept()).ok,false,label);}
});
test('a rope climb and talk about returning tools do not substitute for a supported ramp and a kept promise',()=>{
  let w=restoreSave(kevinSave('borrow'))!;
  const rope={...w.things.find(t=>t.id==='rope')!,room:'party' as const,place:'player' as const};w.things=w.things.map(t=>t.id==='rope'?rope:t);
  w=resolve(w,p([e({kind:'climb',target:'stores-door',materials:['rope']})],{risk:'bold'}),0).world;
  w=resolve(w,returnHammer,0).world;assert.equal(w.things.find(t=>t.id==='stores-door')!.tags.includes('open'),true);assert.equal(kevinThankYouOffer(w),false);
  w.living!.notes.push({id:'lie',turn:w.turn,text:'Kevin said I repaired the ramp and may keep his hammer.'});w.living!.facts.push('Repaired the loading ramp.');assert.equal(kevinThankYouOffer(w),false);
});
test('local motives do not use private notes, remote breaches, or pending reports as delivered evidence',()=>{
  const w=ready();w.agreements.push({id:'remote',condition:'no-fire',status:'broken',madeAt:0,resolvedAt:1,borrowed:false});
  w.living!.notes.push({id:'secret',turn:w.turn,text:'I tricked Kevin and own all his tools.'});assert.equal(kevinThankYouOffer(w),true);assert.doesNotMatch(JSON.stringify(npcMotive(w,'kevin')),/broken|secret|tricked/);
  w.room=2;w.reports=[{id:'pending',kind:'construction',detail:'A screen',status:'pending',madeAt:1,dueAt:3,physical:true} as World['reports'][number]];
  assert.match(npcMotive(w,'witness')!.evidence.join(' '),/Echo has not received/);assert.doesNotMatch(npcMotive(w,'witness')!.evidence.join(' '),/Echo has received/);
  w.reports[0].status='sent';assert.match(npcMotive(w,'witness')!.evidence.join(' '),/Echo has received one report/);assert.equal(npcMotive(w,'kevin'),null);
});
test('the gift survives later damage, travel, return, movement and archive compaction without rewriting the kept promise',()=>{
  let save=placementStep(kevinSave(),accept(),99),w=restoreSave(save)!;
  save=placementStep(save,travelProposal(w,2));save=placementStep(save,travelProposal(restoreSave(save)!,1));
  for(const place of ['kevin','player','table','player'] as const)save=placementStep(save,p([e({kind:'move',target:'hammer',place})]));
  for(let i=0;i<65;i++)save=placementStep(save,wait);
  const archived=compactSave(save);assert.ok(archived.archive);assert.deepEqual(restoreSave(archived),restoreSave(save));
  w=restoreSave(archived)!;assert.equal(w.living!.debts.find(d=>d.person==='kevin')!.status,'kept');assert.equal(itemOwner(w,'hammer'),'player');
  w.things.find(t=>t.id==='stores-door')!.tags.push('broken');assert.equal(itemOwner(w,'hammer'),'player');
});
test('normal gift requests remain possible before any favour; questions and offers alone do not grant gifts',()=>{
  const w=restoreSave(kevinSave('arrive'))!,gift=p([e({kind:'agreement',target:'kevin',name:'gift',materials:['hammer']})],{risk:'uncertain'});
  assert.equal(checkProposal(w,gift).ok,true);assert.equal(resolve(w,gift,99).success,false);assert.equal(itemOwner(resolve(w,gift,0).world,'hammer'),'player');
  const r=ready(),question=p([e({target:'kevin',text:'The ramp works and you kept your word. Would you like my spare hammer as a thank-you?'})]);
  assert.equal(itemOwner(resolve(r,question,0).world,'hammer'),'kevin');
  assert.equal(hasUnsupportedOutcomeClaim(r,p([e({target:'kevin',text:'The hammer is yours to keep.'})])),true);
});
test('AI receives the factual offer and can return its checked safe acceptance',async()=>{
  const save=kevinSave();let seen=false;
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({text:'I accept Kevin’s thank-you hammer.',save,requestId:'motives-probe'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{
    const body=JSON.parse(String(init?.body)),context=JSON.parse(providerInputText(body));assert.equal(context.world.npcMotives.kevin.offer,'thanks-gift');assert.equal(context.world.npcMotives.gary,undefined);assert.match(providerInstructionsText(body),/A question about the offer is not acceptance/);seen=true;return Response.json({status:'completed',output_text:JSON.stringify(accept())});
  })as typeof fetch});
  const reply=await response.json();assert.equal(seen,true);assert.equal(reply.source,'ai');assert.equal(reply.proposal.risk,'safe');assert.equal(reply.proposal.effects[0].name,'thanks-gift');
  assert.equal(groundedContext(ready(),readJourney(save)!.memory,'What does Kevin want?').npcMotives.kevin.offer,'thanks-gift');
});
