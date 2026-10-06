import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {restoreSave,resolve,checkProposal,travelProposal,aiContext,preparation,counterPenalty,upgradeLivingSave,walkingSave,type World,type Save} from '../app/living-dungeon/journey/engine';
import {newOpeningSave} from '../app/living-dungeon/journey/side-trip';
import {echoReserveView,reserveInReach,ECHO_WATER_ID} from '../app/living-dungeon/journey/echo-reserve';
import {openingWarning} from '../app/living-dungeon/journey/opening-rules';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {burningPerson} from '../app/living-dungeon/journey/projectiles';
import {vitality} from '../app/living-dungeon/journey/combat';
import {readJourney,memoryObserver,type JourneyMemory} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {handleJourney,journeyAiInternals,scenarioInstructions} from '../app/living-dungeon/journey/ai.server';
import {echoReserveSave} from './fixtures/echo-reserve';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
import {torchThrow} from './fixtures/projectiles';
import captured from './fixtures/social-passage-live.json';
const item=(w:World,id=ECHO_WATER_ID)=>w.things.find(t=>t.id===id)!;
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
let entryCache:Save|undefined,readyCache:Save|undefined;
function entered(){return structuredClone(entryCache??=placementStep(echoReserveSave(),travelProposal(restoreSave(echoReserveSave())!,3)));}
function prepared(){return structuredClone(readyCache??=placementStep(entered(),wait));}
const ready=()=>restoreSave(prepared())!;
const note=p([e({kind:'reflect',target:'player',text:'Observe without changing the room.'})]);

test('new opening alone opts in; malformed and older-world markers are rejected; binding and archive preserve it',()=>{
 const save=newOpeningSave();assert.equal(save.echoReserveVersion,1);const w=restoreSave(save)!;assert.equal(item(w).water,1);assert.equal(itemOwner(w,ECHO_WATER_ID),'echo');
 const old={...save};delete old.echoReserveVersion;assert.equal(restoreSave(old)!.echoReserve,undefined);assert.ok(!restoreSave(old)!.things.some(t=>t.id===ECHO_WATER_ID));assert.notEqual(actionBinding(save),actionBinding(old));assert.equal(upgradeLivingSave(old).echoReserveVersion,undefined);
 for(const value of [undefined,null,0,2,'1',true])assert.equal(restoreSave({...save,echoReserveVersion:value}),null);
 for(const version of [1,11,13,14,15])assert.equal(restoreSave({...save,version}),null);
 assert.equal(restoreSave({...save,echoReserveVersion:1,extraReserve:true}),null);
 const many={...prepared(),entries:[...prepared().entries,...Array.from({length:52},()=>({proposal:note,roll:0}))]},packed=compactSave(many);assert.ok(packed.archive);assert.equal(packed.echoReserveVersion,1);assert.equal(actionBinding(packed),actionBinding(many));assert.deepEqual(readJourney(packed),readJourney(many));
});

test('unmarked v16 world and memory fingerprints remain exact and receive no reserve through replay',()=>{
 const expected=[['82656810908ab2a89878de63cc5a68bb4863dc60c330ac99d6bf06e6bc45f6f2','96f90ee3f8089e970930ccfe0939838c3f70e91955ceae4a3e056d3411583b0b'],['af128d77ce93334a9fef2cfcf1881f695f3df61567cfce2a57047098ff73c4d9','3157351cafc8458dd491ae274e9d7db222db0353f45603b1a3f8b3b777a81cbe']];
 captured.forEach((record,i)=>{const result=readJourney(record.request.save)!;assert.equal(hash(result.world),expected[i][0]);assert.equal(hash(result.memory),expected[i][1]);assert.equal(result.world.echoReserve,undefined);});
 const w=restoreSave(captured[1].request.save)!;w.reports=[{id:'ld12-old-fire-sent',kind:'fire',detail:'A torch was thrown.',madeAt:0,dueAt:2,status:'sent'}];
 assert.equal(counterPenalty(w,torchThrow),15);const r=resolve(w,torchThrow,0);assert.equal(burningPerson(r.world,'echo'),false);assert.equal(r.world.echoReserve,undefined);assert.equal(vitality(r.world,'echo').health,20);
});

test('delivered report has a real source; offroom waits do not move Echo or his original jug',()=>{
 const saved=echoReserveSave(),w=restoreSave(saved)!,source=w.reports.find(r=>r.kind==='fire'&&r.status==='sent')!;assert.ok(source.physical);assert.equal(w.echoReserve!.sourceReportId,source.id);assert.equal(w.echoReserve!.phase,'stored');
 let next=w;for(let i=0;i<3;i++)next=resolve(next,wait,0).world;
 assert.deepEqual(item(next),item(w));assert.equal(next.echoReserve!.phase,'stored');assert.equal(next.echoReserve!.preparedAt,undefined);assert.deepEqual(item(next,'echo'),item(w,'echo'));
 assert.ok(!readJourney(saved)!.memory.events.some(event=>/reserve|one-measure|echo-water/i.test(event.text)));
 for(const mode of ['stopped','none'] as const){let world=restoreSave(echoReserveSave(mode))!;world=resolve(world,travelProposal(world,3),0).world;world=resolve(world,wait,0).world;assert.equal(world.echoReserve!.sourceReportId,undefined);assert.equal(world.echoReserve!.phase,'stored');assert.equal(item(world).water,1);assert.doesNotMatch(echoReserveView(world)!.detail,/prompted this preparation/);}
});

test('arrival warns and pauses the queue; next completed in-room request visibly prepares the same finite jug',()=>{
 const initial=restoreSave(echoReserveSave())!,p=travelProposal(initial,3),arrival=resolve(initial,p,0),w=arrival.world;
 assert.match(openingWarning(arrival)!,/^Echo warns:/);assert.equal(w.echoReserve!.phase,'warned');assert.deepEqual(item(w),item(initial));assert.ok(!stageRoomTurn(initial,p,arrival).beats.some(b=>b.target===ECHO_WATER_ID&&b.kind==='transfer'));
 const r=resolve(w,wait,0),staged=stageRoomTurn(w,wait,r);assert.equal(r.world.turn,w.turn+1);assert.equal(r.world.echoReserve!.phase,'ready');assert.equal(item(r.world).water,1);assert.equal(itemOwner(r.world,ECHO_WATER_ID),'echo');assert.ok(reserveInReach(r.world));
 const kinds=staged.beats.filter(b=>b.target==='echo'||b.target===ECHO_WATER_ID).map(b=>b.kind);assert.deepEqual(kinds,['approach','transfer','approach','transfer']);
 const pickup=staged.beats.find(b=>b.kind==='transfer')!;assert.equal(item(pickup.frame!).place,'echo');assert.equal(echoReserveView(pickup.frame!)!.label,'Echo carries his reserve');assert.equal(reserveInReach(pickup.frame!),false);assert.notDeepEqual(item(r.world).position,item(w).position);assert.deepEqual(staged.positions!.echo,roomLayout(r.world).pointFor('echo'));
 const source=r.world.echoReserve!.sourceReportId;const repeated=structuredClone(r.world);repeated.reports.push({...repeated.reports[0],id:'another-actual-fire-report'});const later=resolve(repeated,wait,0).world;assert.equal(later.echoReserve!.sourceReportId,source);assert.equal(later.things.filter(t=>t.id===ECHO_WATER_ID).length,1);assert.equal(item(later).water,1);assert.deepEqual(item(later).position,item(r.world).position);
});

test('preview, notes, walking and reload do not consume the promised response window',()=>{
 const save=entered(),w=restoreSave(save)!,raw=JSON.stringify(w);assert.ok(checkProposal(w,wait).ok);assert.equal(JSON.stringify(w),raw);
 const remembered=resolve(w,p([e({kind:'remember',text:'Watch Echo’s jug.'})]),0).world;
 for(const [before,action] of [[w,note],[w,p([e({kind:'remember',text:'Watch Echo’s jug.'})])],[remembered,p([e({kind:'forget',target:remembered.living!.notes.at(-1)!.id})])]] as const){const r=resolve(before,action,0);assert.equal(r.world.turn,w.turn);assert.deepEqual(r.world.echoReserve,w.echoReserve);assert.deepEqual(item(r.world),item(w));}
 const walked=restoreSave(walkingSave(save,{left:15,top:85}))!;assert.equal(walked.turn,w.turn);assert.deepEqual(walked.echoReserve,w.echoReserve);assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),w);
 const compound=p([e({kind:'say',target:'player',text:'I see your jug.'}),e({kind:'wait'}),e({kind:'say',target:'echo',text:'One measure is all I have.'})]);
 const r=resolve(w,compound,0);assert.equal(r.world.echoReserve!.preparedAt,r.world.turn);assert.ok(r.reserveBeats?.length);assert.ok(r.segments!.every(s=>s.result.world.echoReserve!.phase==='warned'));
});

test('unavailable or incapable Echo cannot announce or perform preparation; a blocked path never teleports',()=>{
 for(const mutate of [(w:World)=>{item(w,'echo').room=2;},(w:World)=>item(w,'echo').tags.push('bound'),(w:World)=>item(w,'echo').tags.push('distracted'),(w:World)=>{w.combat={health:{echo:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};}]){
  const before=restoreSave(echoReserveSave())!;mutate(before);const r=resolve(before,travelProposal(before,3),0);assert.equal(r.world.echoReserve!.phase,'stored');assert.equal(openingWarning(r),null);assert.ok(!stageRoomTurn(before,travelProposal(before,3),r).beats.some(b=>b.kind==='speech'&&b.target==='echo'));
 }
 const empty=restoreSave(echoReserveSave())!;item(empty).water=0;const arrival=travelProposal(empty,3),warning=resolve(empty,arrival,0),memory:JourneyMemory={events:[],words:[]};memoryObserver(memory)(0,empty,arrival,warning);assert.match(warning.world.echoReserve!.message,/If I can recover it/);assert.equal(memory.events.find(x=>x.key.startsWith('echo-reserve-warning:'))!.text,warning.world.echoReserve!.message);
 const w=restoreSave(entered())!;w.actors={...w.actors,echo:{left:50,top:78}};
 for(const [i,position]of [{left:44,top:78},{left:56,top:78},{left:50,top:69},{left:50,top:87}].entries())w.things.push({id:`block-${i}`,name:'Screen',description:'Tall screen',kind:'object',room:3,place:'table',position,tags:['wooden','portable','barrier']});
 const r=resolve(w,wait,0);assert.equal(r.world.echoReserve!.phase,'warned');assert.deepEqual(item(r.world),item(w));assert.deepEqual(roomLayout(r.world).pointFor('echo'),roomLayout(w).pointFor('echo'));assert.ok(!stageRoomTurn(w,wait,r).beats.some(b=>b.kind==='approach'&&b.target==='echo'));
});

test('successful flame visibly ignites then spends one measure, keeps impact and never grants permanent wet immunity',()=>{
 const w=ready(),r=resolve(w,torchThrow,0),staged=stageRoomTurn(w,torchThrow,r);assert.equal(vitality(w,'echo').health-vitality(r.world,'echo').health,4);assert.equal(item(r.world).water,0);assert.equal(r.world.echoReserve!.phase,'spent');assert.ok(!item(r.world,'echo').tags.includes('wet'));assert.equal(burningPerson(r.world,'echo'),false);
 const flame=staged.beats.findIndex(b=>b.kind==='fire'&&b.target==='echo'),quench=staged.beats.findIndex(b=>b.kind==='wet'&&b.target==='echo');assert.ok(flame>staged.beats.findIndex(b=>b.kind==='damage'&&b.target==='echo'));assert.ok(quench>flame);assert.equal(item(staged.beats[flame].frame!).water,1);assert.ok(burningPerson(staged.beats[flame].frame!,'echo'));assert.equal(item(staged.beats[quench].frame!).water,0);assert.equal(burningPerson(staged.beats[quench].frame!,'echo'),false);
 const again=resolve(r.world,torchThrow,0);assert.ok(burningPerson(again.world,'echo'));assert.equal(item(again.world).water,0);assert.equal(vitality(r.world,'echo').health-vitality(again.world,'echo').health,4);
 const miss=resolve(w,torchThrow,99);assert.equal(item(miss.world).water,1);assert.equal(miss.world.echoReserve!.phase,'ready');assert.ok(!stageRoomTurn(w,torchThrow,miss).beats.some(b=>b.kind==='wet'&&b.target==='echo'));
 const hammer=p([e({kind:'throw',target:'echo',materials:['hammer']})],{risk:'uncertain'});assert.equal(item(resolve(w,hammer,0).world).water,1);
});

test('missing, empty, broken, occupied, inaccessible or given-away reserve cannot protect a burning hit',()=>{
 const variants:((w:World)=>void)[]=[w=>{w.things=w.things.filter(t=>t.id!==ECHO_WATER_ID);},w=>{item(w).water=0;},w=>item(w).tags.push('broken'),w=>{item(w).place='player';item(w).room='party';},w=>{item(w).position={left:8,top:85};},w=>{w.attachments.push({material:ECHO_WATER_ID,target:'echo-door',mode:'brace'});},w=>{w.living!.gifts![ECHO_WATER_ID]={from:'echo',to:'player',turn:w.turn,previousLoans:[]};},w=>item(w,'echo').tags.push('bound'),w=>item(w,'echo').tags.push('distracted')];
 for(const mutate of variants){const w=ready();mutate(w);const water=item(w)?.water;const r=resolve(w,torchThrow,0);assert.ok(burningPerson(r.world,'echo'),mutate.toString());assert.equal(item(r.world)?.water,water);assert.notEqual(r.world.echoReserve!.phase,'spent');}
});

test('ordinary take and pour disable preparation without gifting ownership; empty metal remains craftable',()=>{
 const w=restoreSave(entered())!,take=p([e({kind:'move',target:ECHO_WATER_ID,place:'player'})]),taken=resolve(w,take,0);assert.equal(taken.world.turn,w.turn+1);assert.equal(item(taken.world).place,'player');assert.equal(itemOwner(taken.world,ECHO_WATER_ID),'echo');assert.equal(taken.world.echoReserve!.phase,'warned');assert.ok(stageRoomTurn(w,take,taken).beats.some(b=>b.kind==='approach'&&b.target==='player'));
 const poured=resolve(taken.world,p([e({kind:'pour',target:'milo',materials:[ECHO_WATER_ID]})]),0);assert.equal(item(poured.world).water,0);assert.ok(item(poured.world,'milo').tags.includes('wet'));assert.notEqual(poured.world.echoReserve!.phase,'ready');
 const crafted=resolve(poured.world,p([e({kind:'craft',materials:[ECHO_WATER_ID],name:'Metal clapper',text:'The empty metal jug becomes a portable noise maker.',traits:['metal','portable'],place:'player'})]),0);assert.ok(crafted.success);assert.ok(!crafted.world.things.some(t=>t.id===ECHO_WATER_ID));assert.match(echoReserveView(crafted.world)!.detail,/will not reappear/);
});

test('ordinary gift/trade can change the reserve owner and a real sound diversion leaves it behind',()=>{
 const w=ready(),gift=p([e({kind:'agreement',target:'echo',name:'gift',materials:[ECHO_WATER_ID]})],{risk:'uncertain'}),given=resolve(w,gift,0);assert.equal(itemOwner(given.world,ECHO_WATER_ID),'player');assert.equal(item(given.world).place,'player');assert.equal(reserveInReach(given.world),false);
 const trade=p([e({kind:'agreement',target:'echo',name:'trade',materials:['cheese',ECHO_WATER_ID]})],{risk:'uncertain'});const traded=resolve(w,trade,0);assert.equal(itemOwner(traded.world,ECHO_WATER_ID),'player');assert.equal(itemOwner(traded.world,'cheese'),'echo');
 const sound=p([e({kind:'sound',target:'hammer'})],{risk:'uncertain'}),r=resolve(w,sound,0);assert.ok(item(r.world,'echo').tags.includes('distracted'));assert.deepEqual(item(r.world),item(w));assert.equal(reserveInReach(r.world),false);assert.ok(burningPerson(resolve(r.world,torchThrow,0).world,'echo'));
});

test('new report knowledge keeps smoke and fire hit odds while independent violence still matters',()=>{
 const w=ready();assert.equal(counterPenalty(w,torchThrow),0);w.things.push({id:'test-smoke',name:'Burning scraps',kind:'object',room:3,place:'entry',tags:['cloth','burning'],litAt:w.turn,description:'Smoke.'});
 for(const phase of ['stored','warned','ready','spent'] as const){const state=structuredClone(w);state.echoReserve!.phase=phase;assert.doesNotMatch(aiContext(state).livingRules!.advice.join(' '),/laid out counters to fire|Try a different method/);}
 const opening=p([e({kind:'tag',target:'echo-door',tag:'open',enabled:true})],{risk:'bold'});assert.equal(preparation(w,opening).bonus,20);
 w.reports.push({id:'separate-violence',kind:'violence',detail:'A witnessed attack.',madeAt:0,dueAt:2,status:'sent'});assert.equal(counterPenalty(w,torchThrow),15);assert.equal(preparation(w,opening).bonus,20);
 const noKnowledge=ready();noKnowledge.reports=noKnowledge.reports.map(r=>({...r,status:'stopped'}));assert.equal(reserveInReach(noKnowledge),true);assert.ok(burningPerson(resolve(noKnowledge,torchThrow,0).world,'echo'));assert.equal(item(resolve(noKnowledge,torchThrow,0).world).water,1);
});

test('saved source, preparation and consumption survive reload/compaction with no refill or future-room leak',()=>{
 const before=echoReserveSave(),w=restoreSave(before)!,hidden=aiContext(w);assert.equal(hidden.echoReserve,undefined);assert.equal(hidden.echoReserveRules,undefined);assert.doesNotMatch(JSON.stringify(hidden),/echo-water|reserve water jug/);
 const arrived=entered(),visible=aiContext(restoreSave(arrived)!);assert.ok(visible.echoReserve);assert.match(visible.echoReserveRules!.detail,/delivered fire report/);
 const spent=placementStep(prepared(),torchThrow),after=readJourney(spent)!;assert.equal(item(after.world).water,0);assert.ok(after.memory.events.some(x=>x.key.startsWith('echo-reserve-prepared:')&&x.subjects.includes(after.world.echoReserve!.sourceReportId!)));assert.ok(after.memory.events.some(x=>x.key.startsWith('echo-reserve-spent:')));
 assert.deepEqual(readJourney(JSON.parse(JSON.stringify(spent))),after);
 const many={...spent,entries:[...spent.entries,...Array.from({length:52},()=>({proposal:note,roll:0}))]};assert.deepEqual(readJourney(compactSave(many)),readJourney(many));assert.equal(item(restoreSave(compactSave(many))!).water,0);
 const back=restoreSave(prepared())!;back.room=2;assert.ok(aiContext(back).echoReserveRules,'A previously observed reserve remains known.');
});

test('AI sees no unseen jug and receives no contradictory legacy immunity instructions',async()=>{
 for(const save of [newOpeningSave(),echoReserveSave(),prepared()]){
  journeyAiInternals.clearCache();let calls=0;const w=restoreSave(save)!;
  const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({save,text:'Tilly, describe what I can observe here.',requestId:`reserve-context-${w.room}`})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{calls++;const request=JSON.parse(String(init?.body));assert.doesNotMatch(providerInstructionsText(request),/Echo with a SENT fire report avoids ignition|Echo ignores smoke bonus after a SENT fire report/);if(w.room===3)assert.match(providerInstructionsText(request),/echo-water/);else {assert.doesNotMatch(providerInstructionsText(request),/echo-water|one-measure echo-water/);assert.doesNotMatch(providerInputText(request),/echo-water|reserve water jug/);}return Response.json({status:'completed',output_text:JSON.stringify(note)});})as typeof fetch});
  assert.equal((await response.json()).source,'ai');assert.equal(calls,1);
 }
 assert.match(scenarioInstructions(restoreSave(captured[1].request.save)!),/Echo ignores smoke bonus after a SENT fire report/);
});
