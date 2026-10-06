import { providerInstructionsText } from "./helpers/provider-request";
import assert from 'node:assert/strict';
import test from 'node:test';
import {newLivingSave,newSave,restoreSave,resolve,checkProposal,roomConditions,counterPenalty, type Save, type Proposal, type World} from '../app/living-dungeon/journey/engine';
import {vitality,combatProposal,opponents} from '../app/living-dungeon/journey/combat';
import {burningPerson} from '../app/living-dungeon/journey/projectiles';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {isMountedTorch} from '../app/living-dungeon/journey/rooms';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {effect as e,proposal as p,wait} from './fixtures/journey';
const thrown=(target='gary',item='torch')=>p([e({kind:'throw',target,materials:[item]})],{risk:'uncertain',understanding:`Throw ${item} at ${target}.`});
const world=()=>restoreSave(newLivingSave())!;
function step(save:Save,action:Proposal,roll=0){const before=restoreSave(save)!;const checked=checkProposal(before,action);assert.ok(checked.ok,checked.reason);const result=resolve(before,action,roll);save.entries.push({proposal:action,roll});assert.deepEqual(restoreSave(save),result.world);return result;}
const movedTo=(w:World,room:number)=>{w.room=room;w.things.find(t=>t.id==='player')!.place='entry';w.things.find(t=>t.id==='milo')!.tags=[];return w;};

test('a throw gathers the wall torch, hits, ignites and drops a single real object; preview is pure',()=>{
 const w=world(),original=JSON.stringify(w),a=thrown(),preview=checkProposal(w,a);assert.ok(preview.ok,preview.reason);assert.equal(JSON.stringify(w),original);
 const r=resolve(w,a,0),torch=r.world.things.find(t=>t.id==='torch')!;
 assert.equal(vitality(r.world,'gary').health,8);assert.ok(burningPerson(r.world,'gary'));assert.equal(vitality(r.world,'player').health,21);
 assert.equal(isMountedTorch(torch),false);assert.equal(torch.room,0);assert.ok(torch.position);assert.equal(r.world.things.filter(t=>t.id==='torch').length,1);
 assert.deepEqual(roomLayout(r.world).pointFor('torch'),torch.position);assert.ok(roomLayout(r.world).floor.some(t=>t.id==='torch'));assert.ok(roomConditions(r.world).smoke);
 assert.deepEqual(r.changes,preview.changes);assert.ok(r.segments![0].result.preparations?.some(s=>s.kind==='gather'));
});
test('a miss still releases the projectile, starts a fight and survives reload without duplication',()=>{
 const save=newLivingSave(),r=step(save,thrown(),99);assert.equal(r.success,false);assert.equal(vitality(r.world,'gary').health,12);assert.equal(burningPerson(r.world,'gary'),false);
 assert.ok(r.world.things.find(t=>t.id==='torch')!.position);assert.equal(opponents(r.world)[0]?.id,'gary');assert.match(r.changes.join(' '),/misses Gary and lands/);
});
test('burns tick twice on committed actions, never on free reflection; burnt torch cannot be reused',()=>{
 const save=newLivingSave();step(save,thrown());step(save,p([e({kind:'reflect',target:'player',text:'Gary is burning.'})]));assert.equal(restoreSave(save)!.turn,1);
 let r=step(save,wait);assert.equal(vitality(r.world,'gary').health,6);assert.ok(burningPerson(r.world,'gary'));
 r=step(save,wait);assert.equal(vitality(r.world,'gary').health,4);assert.equal(burningPerson(r.world,'gary'),false);assert.ok(r.world.things.find(t=>t.id==='torch')!.tags.includes('broken'));assert.equal(checkProposal(r.world,thrown()).ok,false);
 r=step(save,wait);assert.equal(vitality(r.world,'gary').health,4);
});
test('water extinguishes a burning person before the next tick, without healing or replenishing water',()=>{
 const save=newLivingSave();step(save,p([e({kind:'move',target:'water-jug',place:'player'})]));step(save,thrown());const w=restoreSave(save)!,water=w.things.find(t=>t.water)!;
 const r=step(save,p([e({kind:'pour',target:'gary',materials:[water.id]})],{risk:'uncertain'}));assert.equal(vitality(r.world,'gary').health,8);assert.equal(burningPerson(r.world,'gary'),false);assert.equal(r.world.things.find(t=>t.id===water.id)!.water,water.water!-1);
});
test('wet targets suffer impact only; the projectile flame actually goes out',()=>{
 const w=world();w.things.find(t=>t.id==='gary')!.tags.push('wet');const r=resolve(w,thrown(),0);assert.equal(vitality(r.world,'gary').health,8);assert.equal(burningPerson(r.world,'gary'),false);assert.ok(!r.world.things.find(t=>t.id==='torch')!.tags.includes('burning'));assert.ok(roomConditions(r.world).dark);
});
test('a thrown loose hammer works without inventing fire or consuming the tool',()=>{
 const w=movedTo(world(),1),hammer=w.things.find(t=>t.id==='hammer')!;hammer.place='player';hammer.room='party';const r=resolve(w,thrown('kevin','hammer'),0);assert.equal(vitality(r.world,'kevin').health,16);assert.equal(burningPerson(r.world,'kevin'),false);assert.ok(r.world.things.find(t=>t.id==='hammer')!.position);
});
test('only a delivered fire report protects Echo against ignition and changes throw odds',()=>{
 const w=movedTo(world(),3),a=thrown('echo','echo-torch');for(const status of ['pending','stopped','sent'] as const){w.reports=[{id:'fire-test',kind:'fire',detail:'A torch was thrown.',madeAt:0,dueAt:2,status}];assert.equal(counterPenalty(w,a),status==='sent'?15:0);const r=resolve(w,a,0);assert.equal(vitality(r.world,'echo').health,20);assert.equal(burningPerson(r.world,'echo'),status!=='sent');}
});
test('visible flame throws produce fire and violence reports even on a miss',()=>{
 const w=movedTo(world(),2),r=resolve(w,thrown('witness','archive-torch'),99);assert.ok(r.world.reports.some(t=>t.kind==='fire'));assert.ok(r.world.reports.some(t=>t.kind==='violence'));assert.ok(r.world.reports.every(t=>t.status!=='sent'));
});
test('throwing breaks spare and no-fire promises on misses as well as hits, including wet targets',()=>{
 for(const roll of [0,99]){const w=world();w.garyPermission=true;w.things.find(t=>t.id==='gary')!.tags.push('wet');w.agreements=[{id:'no-fire',condition:'no-fire',status:'active',madeAt:0,resolvedAt:null,borrowed:false}];w.living!.debts=[{id:'spare',person:'gary',condition:'spare',item:'',status:'active',text:'Spare Gary.'},{id:'fire',person:'gary',condition:'no-fire',item:'',status:'active',text:'No new fires.'}];const r=resolve(w,thrown(),roll);assert.equal(r.world.agreements[0].status,'broken');assert.ok(r.world.living!.debts.every(d=>d.status==='broken'));assert.equal(r.world.garyPermission,false);}
});
test('invalid targets, occupied materials, safe throws and mixed attacks do not mutate state',()=>{
 for(const change of [(w:World)=>w.things.find(t=>t.id==='player')!.tags.push('bound'),(w:World)=>w.attachments.push({material:'torch',target:'bell',mode:'muffle'}),(w:World)=>w.things.find(t=>t.id==='torch')!.place='gary']){const w=world();change(w);const before=JSON.stringify(w);assert.equal(checkProposal(w,thrown()).ok,false);assert.equal(JSON.stringify(w),before);}
 for(const a of [thrown('echo'),thrown('door'),thrown('player'),thrown('gary','door'),{...thrown(),risk:'safe' as const},{...thrown(),effects:[...thrown().effects,e({kind:'tag',target:'gary',tag:'friendly',enabled:true})]}])assert.equal(checkProposal(world(),a).ok,false);
 assert.equal(checkProposal(restoreSave(newSave())!,thrown()).ok,false);
});
test('staging removes the mounted torch before flight and reveals hit/fire afterwards',()=>{
 const w=world(),a=thrown(),r=resolve(w,a,0),staged=stageRoomTurn(w,a,r),flight=staged.beats.findIndex(b=>b.kind==='throw');assert.ok(flight>0);const beat=staged.beats[flight];assert.ok(beat.from);assert.ok(!isMountedTorch(beat.frame!.things.find(t=>t.id==='torch')!));assert.equal(beat.frame!.things.find(t=>t.id==='torch')!.place,'player');assert.equal(burningPerson(beat.frame!,'gary'),false);assert.ok(staged.beats.slice(flight+1).some(b=>b.kind==='fire'&&b.target==='gary'));assert.ok(staged.beats.findIndex(b=>b.kind==='damage'&&b.target==='gary')>flight);
});
test('old mounted fire and ordinary sword outcomes acquire no new fields or damage',()=>{
 const w=world(),r=resolve(w,wait,0);assert.equal(r.world.combat,undefined);assert.ok(isMountedTorch(r.world.things.find(t=>t.id==='torch')!));const hit=resolve(w,combatProposal('strike','gary'),0);assert.equal(vitality(hit.world,'gary').health,7);assert.equal(hit.world.combat!.burns,undefined);
});
test('AI schema and context permit the exact torch request with no extra pickup step',async()=>{
 const save=newLivingSave();journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Grab the wall torch and throw it at Gary to set him ablaze.',requestId:'projectile-test'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=> 'allowed',fetchImpl:(async(_url,init)=>{calls++;const input=JSON.parse(String(init?.body));assert.ok(input.text.format.schema.properties.effects.items.properties.kind.enum.includes('throw'));assert.match(providerInstructionsText(input),/throw\(target present person/);return Response.json({status:'completed',output_text:JSON.stringify(thrown())});}) as typeof fetch});const reply=await response.json();assert.equal(reply.source,'ai');assert.equal(reply.proposal.effects[0].kind,'throw');assert.equal(calls,1);
});

test('journal records a missed torch on the floor and a real ignition followed by water',()=>{
 const missed=newLivingSave();step(missed,thrown(),99);let memory=readJourney(missed)!.memory;
 assert.match(memory.events.find(x=>x.key.startsWith('throw:'))!.text,/missed.*landed on the floor/);assert.ok(!memory.events.some(x=>/Collected materials remain with you/.test(x.text)));
 const save=newLivingSave();step(save,p([e({kind:'move',target:'water-jug',place:'player'})]));step(save,thrown());step(save,p([e({kind:'pour',target:'gary',materials:['water-jug']})],{risk:'uncertain'}));memory=readJourney(save)!.memory;
 assert.ok(memory.events.some(x=>x.text.includes('Gary caught fire')));assert.ok(memory.events.some(x=>x.text.includes('flames on Gary went out')));
});
