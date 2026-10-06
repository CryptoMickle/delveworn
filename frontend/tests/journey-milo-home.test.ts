import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import live from './fixtures/milo-home-live.json';
import assert from 'node:assert/strict';
import {aiContext,checkProposal,resolve,restoreSave,departureProposal,returnFromSurfaceProposal,continueDeeperSave,here,type World,type Save,type Proposal} from '../app/living-dungeon/journey/engine';
import {newDeeperSave,newHeartSave} from '../app/living-dungeon/journey/side-trip';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {homePassage} from '../app/living-dungeon/journey/milo-home';
import {canFollow,companyProposal} from '../app/living-dungeon/journey/milo-company';
import {canMiloFetch,canMiloHold,helperProposal} from '../app/living-dungeon/journey/milo-help';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {currentGoal} from '../app/living-dungeon/journey/presentation';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {miloHomeSave,sendMiloHome,homeThenWitness} from './fixtures/milo-home';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p} from './fixtures/journey';
const item=(w:World,id:string)=>w.things.find(t=>t.id===id)!;

test('Milo walks to the open surface exit before leaving, without completing or moving the player',()=>{
 const w=restoreSave(miloHomeSave())!,raw=JSON.stringify(w),player=roomLayout(w).pointFor('player');
 const r=resolve(w,sendMiloHome,99);assert.ok(r.success);assert.equal(r.world.turn,w.turn+1);assert.equal(r.world.room,3);assert.equal(r.world.won,false);assert.equal(item(r.world,'milo').room,4);
 assert.equal(JSON.stringify(w),raw);assert.deepEqual(roomLayout(r.world).pointFor('player'),player);assert.deepEqual(r.world.combat,w.combat);assert.deepEqual(r.world.agreements,w.agreements);
 const beats=stageRoomTurn(w,sendMiloHome,r).beats,exit=beats.findIndex(b=>b.kind==='approach'&&b.target==='milo'),gone=beats.findIndex(b=>b.frame?.miloHome);
 assert.ok(exit>=0&&gone>exit);assert.ok(here(beats[exit].frame!).some(t=>t.id==='milo'));assert.ok(!here(beats[gone].frame!).some(t=>t.id==='milo'));
 assert.ok(!stageRoomTurn(w,sendMiloHome,r).positions!.milo);assert.match(currentGoal(r.world),/safe at home/);
});
test('one request sends Milo home then returns alone, with exact reload, archive and truthful history',()=>{
 let save=miloHomeSave();const before=restoreSave(save)!,r=resolve(before,homeThenWitness,0);assert.equal(r.world.room,2);assert.equal(r.world.turn,before.turn+2);assert.ok(!here(r.world).some(t=>t.id==='milo'));
 const beats=stageRoomTurn(before,homeThenWitness,r).beats,home=beats.findIndex(b=>b.frame?.miloHome),arrival=beats.findIndex(b=>b.frame?.room===2);assert.ok(home>=0&&arrival>home);
 assert.ok(!beats.slice(home).some(b=>b.kind==='approach'&&b.target==='milo'));
 save=placementStep(save,homeThenWitness);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),restoreSave(save));
 const events=readJourney(save)!.memory.events;assert.ok(events.some(x=>x.key==='milo-home'));assert.match(events.filter(x=>x.kind==='travel').at(-1)!.text,/You entered alone/);
 for(let i=0;i<50;i++)save.entries.push({proposal:p([e({kind:'reflect',target:'player',text:'Milo is safely home.'})]),roll:0});
 const packed=compactSave(save);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(save));
});
test('closed exits, no surface route, fighting, fire, restraints and physical barriers are real blockers',()=>{
 const base=restoreSave(miloHomeSave())!;
 const check=(change:(w:World)=>void,reason:RegExp)=>{const w=structuredClone(base);change(w);const raw=JSON.stringify(w);const c=checkProposal(w,sendMiloHome);assert.equal(c.ok,false);assert.match(c.reason,reason);assert.equal(JSON.stringify(w),raw);};
 check(w=>item(w,'echo-door').tags=[],/Open Final gate/);
 check(w=>{w.room=2;delete w.actors;},/no direct way/);
 check(w=>item(w,'milo').tags.push('bound'),/restraints/);
 check(w=>item(w,'milo').tags.push('burning'),/flames/);
 check(w=>{item(w,'echo').tags=[];w.combat={health:{},disarmed:[],engaged:['echo'],surrendered:[],openingTurn:null};},/fight/);
 check(w=>{w.actors={...w.actors,milo:{left:50,top:50}};for(const [i,position]of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`block-${i}`,kind:'object',name:'Screen',description:'Tall screen.',room:3,place:'table',position,tags:['portable','barrier','wooden']});},/cannot reach/);
});
test('carried materials remain on the floor, before the departure animation, with ownership intact',()=>{
 const w=restoreSave(miloHomeSave())!,hammer=item(w,'hammer');hammer.place='milo';hammer.room='party';const spot=roomLayout(w).pointFor('milo');
 w.company={status:'following',room:3,started:w.turn,message:'Milo follows.'};
 const r=resolve(w,sendMiloHome,0),left=item(r.world,'hammer');assert.equal(left.room,3);assert.deepEqual(left.position,spot);assert.notEqual(left.place,'player');assert.notEqual(left.place,'milo');assert.equal(r.world.company!.status,'ended');assert.deepEqual(r.world.living?.debts,w.living?.debts);
 const beats=stageRoomTurn(w,sendMiloHome,r).beats;assert.ok(beats.findIndex(b=>b.kind==='transfer'&&b.target==='hammer')<beats.findIndex(b=>b.kind==='approach'&&b.target==='milo'));
 const moved=resolve(r.world,departureProposal(r.world,2),0).world;assert.equal(item(moved,'hammer').room,3);assert.ok(!here(moved).some(t=>t.id==='hammer'));
});
test('an unfinished fetch stops without claiming Milo kept the equipment he left behind',()=>{
 const w=restoreSave(miloHomeSave())!;item(w,'hammer').place='milo';w.helper={item:'hammer',room:3,phase:'returning',status:'working',started:w.turn,message:'Bringing the hammer.'};
 const r=resolve(w,sendMiloHome,0);assert.equal(r.world.helper!.status,'cancelled');assert.doesNotMatch(r.world.helper!.message,/keeps/);assert.notEqual(item(r.world,'hammer').place,'milo');assert.ok(r.world.miloHome);
});
test('absent Milo cannot be targeted, summoned, fetch, hold or follow; the player can finish alone',()=>{
 let w=resolve(restoreSave(miloHomeSave())!,sendMiloHome,0).world;assert.equal(canFollow(w),false);assert.equal(canMiloFetch(w,item(w,'bell')),false);assert.equal(canMiloHold(w,item(w,'rope')),false);
 for(const plan of [sendMiloHome,companyProposal('follow'),helperProposal('bring','bell'),p([e({kind:'say',target:'milo',text:'Come back.'})]),p([e({kind:'move',target:'milo',place:'entry'})]),p([e({kind:'move',target:'hammer',place:'milo'})])])assert.equal(checkProposal(w,plan).ok,false);
 assert.equal(aiContext(w).miloDeparture?.status,'safe-at-home');assert.ok(!aiContext(w).things.some(t=>t.id==='milo'));
 w=resolve(w,departureProposal(w,4),0).world;assert.equal(w.won,true);assert.match(currentGoal(w),/already safe at home/);
});
test('goodbye occurs before departure and opening can precede it in one request',()=>{
 const w=restoreSave(miloHomeSave())!;item(w,'echo-door').tags=[];item(w,'echo').tags=['friendly'];
 const plan=p([e({kind:'tag',target:'echo-door',tag:'open',enabled:true}),e({kind:'say',target:'milo',text:'I will head home. See you in daylight.'}),...sendMiloHome.effects]);
 const r=resolve(w,plan,0);assert.ok(r.success);assert.ok(r.world.miloHome);assert.equal(r.world.turn,w.turn+3);
 const beats=stageRoomTurn(w,plan,r).beats;assert.ok(beats.findIndex(b=>b.kind==='speech')<beats.findIndex(b=>b.frame?.miloHome));
});
test('Milo stays home through a deeper continuation and returning from a solo completed journey',()=>{
 let save=placementStep(miloHomeSave(),sendMiloHome);save=continueDeeperSave(save);const w=restoreSave(save)!;assert.ok(w.miloHome);assert.equal(item(w,'milo').room,4);
 save=placementStep(save,departureProposal(w,4));save=placementStep(save,returnFromSurfaceProposal());const back=restoreSave(save)!;assert.equal(back.won,false);assert.ok(!here(back).some(t=>t.id==='milo'));assert.ok(back.miloHome);
});
test('powered lift and actual emergency passages support independent departure; broken lift does not',()=>{
 const w=restoreSave(newDeeperSave())!;w.room=8;item(w,'milo').tags=[];item(w,'lift-exit').tags=['open'];assert.throws(()=>homePassage(w),/no power/);
 item(w,'lift-winch').tags=item(w,'lift-winch').tags.filter(t=>t!=='broken');assert.doesNotThrow(()=>homePassage(w));
 const heart=restoreSave(newHeartSave())!;heart.room=9;item(heart,'milo').tags=[];item(heart,'heart-manifold').tags.push('open');assert.doesNotThrow(()=>homePassage(heart));
});
test('AI receives the new departure rule and accepts the old rejected request without extra confirmation',async()=>{
 journeyAiInternals.clearCache();const save=miloHomeSave();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'tell milo to go home and return to witness',requestId:'milo-home-test',conversation:{selected:null,turns:[{attempt:'tell milo to go home and return to witness',question:'Milo cannot travel home alone. Should you both return to the Witness?',selected:null}]}})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{calls++;assert.match(providerInstructionsText(JSON.parse(String(init?.body))),/Milo can leave independently/);return Response.json({status:'completed',output_text:JSON.stringify(homeThenWitness)});})as typeof fetch});
 const result=await response.json();assert.equal(result.source,'ai');assert.deepEqual(result.proposal,homeThenWitness);assert.equal(calls,1);
});

test('captured real AI sends Milo home and backtracks alone with exact journal replay',()=>{
 const save=live.save as unknown as Save,plan=live.proposal as Proposal,w=restoreSave(save)!;assert.ok(checkProposal(w,plan).ok);
 const next=placementStep(save,plan),after=restoreSave(next)!;assert.ok(after.miloHome);assert.equal(after.room,2);assert.equal(after.won,false);assert.equal(after.turn,w.turn+2);
 assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))),after);assert.ok(!here(after).some(t=>t.id==='milo'));
});
