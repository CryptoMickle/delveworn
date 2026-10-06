import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreSave, newSave, resolve, checkProposal, validProposal, travelProposal, returnFromSurfaceProposal, type World, type Save, type Proposal } from '../app/living-dungeon/journey/engine';
import { newHeartSave } from '../app/living-dungeon/journey/side-trip';
import { swordCustodyContext, swordCustodyItem, swordHeldByPlayer, finishSwordCustodyTurn, swordPassageConsent } from '../app/living-dungeon/journey/sword-custody';
import { equippedSwordAvailable } from '../app/living-dungeon/journey/unshackle';
import { combatProposal } from '../app/living-dungeon/journey/combat';
import { personalEnding, thudHomeContext } from '../app/living-dungeon/journey/heart-personal';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { effect as e, proposal as p } from './fixtures/journey';
import live from './fixtures/social-passage-live.json';
import {planIntegratedSave} from './fixtures/plan-integrated';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {floorDistance,validPoint} from '../app/living-dungeon/journey/navigation';
const captured = live[1], base = captured.request.save as unknown as Save;
const thing = (w:World,id:string)=>w.things.find(t=>t.id===id)!;
const world = ()=>restoreSave(base)!;
const sword = (name:string,target=name.startsWith('pledge')||name==='reclaim'?'echo':'player'):Proposal => p([e({kind:'sword',target,name,materials:name.startsWith('pledge')?['equipped-sword','echo-door']:['equipped-sword']})],{risk:name.startsWith('pledge')||name==='give'?'uncertain':'safe'});
function execute(w:World, plan:Proposal, roll=0) { const checked=checkProposal(w,plan); assert.equal(checked.ok,true,JSON.stringify(checked)); return resolve(w,plan,roll); }
function returnFromBelow(w:World) { const down=execute(w,travelProposal(w,7)).world; return execute(down,travelProposal(down,3)).world; }

test('absent custody preserves old equipment and does not seed any loose sword on read',()=>{
 const w=world(), raw=JSON.stringify(w); assert.equal(w.swordCustody,undefined); assert.equal(swordHeldByPlayer(w),true); assert.equal(equippedSwordAvailable(w),true); assert.equal(swordCustodyItem(w),undefined);
 swordCustodyContext(w); assert.equal(JSON.stringify(w),raw); assert.equal(w.things.filter(t=>t.id==='equipped-sword').length,0);
 assert.equal(restoreSave(newHeartSave())!.swordCustody,undefined);
});
test('pledge and optional words are one negotiated exchange; refusal preserves sword, gate and hammer',()=>{
 const w=world(), raw=JSON.stringify(w), plan={...sword('pledge'),effects:[e({kind:'say',target:'player',text:'Hold my sword until I return from below.'}),...sword('pledge').effects,e({kind:'say',target:'echo',text:'I will hold it until your return.'})]};
 assert.ok(validProposal(plan)); const yes=execute(w,plan),no=execute(w,plan,99);
 assert.equal(yes.world.turn,w.turn+1); assert.equal(yes.segments?.length,1); assert.equal(yes.world.swordCustody?.holder,'echo');assert.equal(yes.world.swordCustody?.owner,'player');assert.equal(yes.world.swordCustody?.pledge?.requiresThud,false);
 assert.equal(itemOwner(yes.world,'equipped-sword'),'player'); assert.ok(thing(yes.world,'echo-door').tags.includes('open')); assert.equal(swordHeldByPlayer(yes.world),false);assert.equal(equippedSwordAvailable(yes.world),false);
 assert.equal(no.success,false);assert.equal(no.world.swordCustody,undefined);assert.deepEqual(thing(no.world,'echo-door'),thing(w,'echo-door'));assert.deepEqual(thing(yes.world,'hammer'),thing(w,'hammer'));assert.deepEqual(thing(no.world,'hammer'),thing(w,'hammer'));
 assert.equal(JSON.stringify(w),raw); assert.deepEqual(thing(yes.world,'echo').tags,thing(w,'echo').tags);
});
test('the standing passage stays open and an actual below-and-back return retrieves exactly the same sword once',()=>{
 const w=execute(world(),sword('pledge')).world;
 assert.equal(checkProposal(w,sword('reclaim')).ok,false);
 const later=execute(w,p([e({kind:'wait',target:''})])).world;
 assert.ok(thing(later,'echo-door').tags.includes('open'));assert.ok(swordPassageConsent(later,'echo'));
 const returned=returnFromBelow(later); assert.equal(returned.swordCustody?.pledge?.wentBelow,true);
 const reclaim=execute(returned,sword('reclaim'),99); assert.equal(reclaim.success,true);assert.equal(reclaim.world.swordCustody?.holder,'player');assert.equal(reclaim.world.swordCustody?.pledge?.status,'returned');assert.equal(reclaim.world.swordCustody?.owner,'player');
 assert.equal(checkProposal(reclaim.world,sword('reclaim')).ok,false);assert.equal(checkProposal(reclaim.world,combatProposal('strike','echo')).ok,true);assert.equal(reclaim.world.things.filter(t=>t.id==='equipped-sword').length,0);
});
test('pledge-thud requires present accompaniment, not remote freed state or an invented story',()=>{
 const pledged=execute(world(),sword('pledge-thud')).world;
 let w=execute(pledged,travelProposal(pledged,7)).world;
 w=execute(w,p([e({kind:'move',target:'pens-bar',place:'player'})])).world;
 w=execute(w,p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})])).world;
 const remote=execute(w,travelProposal(w,3)).world;assert.equal(checkProposal(remote,sword('reclaim')).ok,false);
 const accompany=p([e({kind:'help',target:'thud',name:'accompany'})]);
 w=execute(w,accompany).world;assert.equal(thing(w,'thud').room,'party');assert.equal(w.swordCustody?.escort?.following,true);
 w=execute(w,travelProposal(w,3)).world;assert.equal(w.swordCustody?.escort?.room,3);assert.equal(thing(w,'thud').room,'party');
 w=execute(w,sword('reclaim'),99).world;assert.equal(w.swordCustody?.holder,'player');assert.equal(w.swordCustody?.pledge?.status,'returned');
});
test('Thud waits physically and blocked/absent/defeated Thud cannot satisfy a pledge or teleport with travel',()=>{
 const pledged=execute(world(),sword('pledge-thud')).world;let w=execute(pledged,travelProposal(pledged,7)).world;
 const accompany=p([e({kind:'help',target:'thud',name:'accompany'})]);assert.equal(checkProposal(w,accompany).ok,false);
 thing(w,'thud').tags=[];w=execute(w,accompany).world;
 const burned=structuredClone(w);burned.combat={health:{},disarmed:[],engaged:[],surrendered:[],openingTurn:null,burns:{thud:{litAt:burned.turn}}};assert.equal(checkProposal(burned,travelProposal(burned,3)).ok,false);
 w=execute(w,p([e({kind:'help',target:'thud',name:'wait'})])).world; assert.equal(thing(w,'thud').room,7);
 w=execute(w,travelProposal(w,3)).world;assert.equal(thing(w,'thud').room,7);assert.equal(checkProposal(w,sword('reclaim')).ok,false);assert.equal(checkProposal(w,accompany).ok,false);
});
test('no sword attack, parry, stance or chain-forcing while held elsewhere; improvised weapons still work',()=>{
 const w=execute(world(),sword('pledge')).world;
 for (const plan of [combatProposal('strike','echo'),combatProposal('disarm','echo'),p([e({kind:'sword',target:'player',name:'draw'})]),p([e({kind:'unshackle',target:'milo',materials:['equipped-sword']})],{risk:'bold'})]) assert.equal(checkProposal(w,plan).ok,false);
 const fighting=structuredClone(w);fighting.combat={health:{},disarmed:[],engaged:['echo'],surrendered:[],openingTurn:null};assert.equal(checkProposal(fighting,combatProposal('defend')).ok,false);assert.equal(checkProposal(fighting,combatProposal('retreat')).ok,true);
 const improvised={...combatProposal('strike','echo'),effects:[e({kind:'strike',target:'echo',materials:['hammer']})]}; assert.equal(checkProposal(w,improvised).ok,true);
});
test('drop and collection preserve one identity; no remote recovery and no sword use from the floor',()=>{
 const w=world(), dropped=execute(w,sword('drop')).world;assert.equal(dropped.swordCustody?.holder,'floor');assert.ok(dropped.swordCustody?.position);assert.equal(checkProposal(dropped,combatProposal('strike','echo')).ok,false);
 const absent=structuredClone(dropped);absent.room=2;assert.equal(checkProposal(absent,sword('collect')).ok,false);
 const taken=execute(dropped,sword('collect')).world;assert.equal(taken.swordCustody?.holder,'player');assert.equal(checkProposal(taken,sword('collect')).ok,false);assert.equal(taken.things.filter(t=>t.id==='equipped-sword').length,0);
});
test('permanent gift changes owner and cannot be redeemed as a pledge, even if dropped by the recipient',()=>{
 const w=execute(world(),sword('give','echo')).world;assert.equal(w.swordCustody?.owner,'echo');assert.equal(w.swordCustody?.pledge,undefined);assert.equal(checkProposal(w,sword('reclaim')).ok,false);assert.equal(thing(w,'echo-door').tags.includes('open'),false);
 const before=structuredClone(w);w.combat={health:{echo:0},disarmed:[],engaged:[],surrendered:[],openingTurn:null};finishSwordCustodyTurn(before,w,[]);
 assert.equal(w.swordCustody?.holder,'floor');assert.equal(w.swordCustody?.owner,'echo');assert.equal(checkProposal(w,sword('collect')).ok,false);
});
test('incapacitated pledge holder drops actual player-owned sword rather than softlocking it',()=>{
 const w=execute(world(),sword('pledge')).world;const before=structuredClone(w);w.combat={health:{echo:0},disarmed:[],engaged:[],surrendered:[],openingTurn:null};const changes:string[]=[];finishSwordCustodyTurn(before,w,changes);
 assert.equal(w.swordCustody?.holder,'floor');assert.equal(w.swordCustody?.owner,'player');assert.match(changes.join(' '),/can no longer hold/);
 const restored=execute(w,sword('collect')).world;assert.equal(restored.swordCustody?.holder,'player');assert.equal(restored.swordCustody?.pledge?.status,'recovered');
});
test('atomic custody validates actor, gate, reachable contact, chosen sword and availability before commit',()=>{
 const bads:((w:World,p:Proposal)=>void)[]=[(w)=>{thing(w,'echo').tags.push('bound');},w=>{thing(w,'player').tags.push('bound');},w=>{thing(w,'echo-door').tags.push('burning');},(w,p)=>{p.effects[0].materials[0]='hammer';},(w,p)=>{p.risk='safe';},w=>{w.swordCustody={version:1,holder:'floor',owner:'player',room:1};},w=>{thing(w,'echo').room=2;}];
 for(const bad of bads){const w=world(),plan=sword('pledge');bad(w,plan);const raw=JSON.stringify(w);assert.equal(checkProposal(w,plan).ok,false,bad.toString());assert.equal(JSON.stringify(w),raw);}
 for(const actor of ['echo','player']){const w=world();w.actors={...w.actors,[actor]:{left:50,top:50}};for(const [i,position] of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`block-${i}`,name:'Screen',description:'Tall screen',kind:'object',room:3,place:'table',position,tags:['portable','barrier','wooden']});assert.equal(checkProposal(w,sword('pledge')).ok,false,actor);}
});
test('contact walks precede actual unarmed transfer and gate; refusal never presents a handover',()=>{
 const w=world(),plan=sword('pledge'),out=execute(w,plan),turn=stageRoomTurn(w,plan,out);
 const transfer=turn.beats.findIndex(b=>b.kind==='transfer'&&b.target==='equipped-sword');assert.ok(transfer>=0);
 for(const b of turn.beats.filter(b=>b.kind==='approach'))assert.equal(swordHeldByPlayer(b.frame!),true);
 assert.equal(swordHeldByPlayer(turn.beats[transfer].frame!),false);assert.equal(turn.beats[transfer].item?.place,'echo');assert.ok(turn.beats.slice(0,transfer).some(b=>b.kind==='approach'&&b.target==='player'));
 const no=stageRoomTurn(w,plan,execute(w,plan,99));assert.equal(no.beats.some(b=>['transfer','open','approach','speech'].includes(b.kind)),false);
});
test('new custody survives reload, journal compaction and branching without rewriting old entries or duplicating sword',()=>{
 const plan=sword('pledge'),save:Save={...structuredClone(base),entries:[...base.entries,{proposal:plan,roll:0}]},w=restoreSave(save)!;
 assert.equal(w.swordCustody?.holder,'echo');assert.deepEqual(save.entries.slice(0,-1),base.entries);assert.equal(restoreSave(base)!.swordCustody,undefined);
 const packed=compactSave({...save,entries:[...save.entries,...Array.from({length:50},()=>({proposal:p([e({kind:'reflect',target:'player',text:'Remember my sword pledge.'})]),roll:0}))]});
 const journal=readJourney(packed)!;assert.equal(journal.world.swordCustody?.holder,'echo');assert.ok(journal.memory.events.some(e=>e.key.startsWith('sword-custody:')&&e.text.includes('still belongs to you')));assert.equal(journal.world.things.some(t=>t.id==='equipped-sword'),false);
 assert.equal(checkProposal(w,plan).ok,false);const branch=structuredClone(save);assert.deepEqual(restoreSave(branch),w);
});
test('actual interpreter schema can return explicit custody without a paid call or unsupported model swap',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({...captured.request,text:'Hold my sword as security while I go below; return it when I come back. Keep my hammer with me.',requestId:'sword-custody-test'})}),{env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:async(_url,init)=>{calls++;const body=JSON.parse(String(init?.body));assert.match(providerInstructionsText(body),/pledge-thud/);assert.match(providerInstructionsText(body),/standing agreement/);return Response.json({status:'completed',output_text:JSON.stringify(sword('pledge'))});}});
 const reply=await response.json();assert.equal(calls,1);assert.equal(reply.source,'ai');assert.equal(reply.proposal.effects[0].name,'pledge');
});

test('a passage pledge gives no permission or ownership over other belongings',()=>{
 const w=execute(world(),sword('pledge')).world;
 w.things.push({id:'echo-keepsake',name:'Chairman’s keepsake',kind:'object',room:3,place:'echo',tags:['metal','portable'],description:'His possession.'});
 const take=p([e({kind:'move',target:'echo-keepsake',place:'player'})]);
 assert.equal(checkProposal(w,take).ok,false);
 assert.equal(checkProposal(w,{...take,risk:'bold'}).ok,true);
 const gate=thing(w,'echo-door');gate.tags=gate.tags.filter(t=>t!=='open');
 const opening=p([e({kind:'operate',target:'echo-door',name:'echo',tag:'open',enabled:true})]);
 assert.equal(checkProposal(w,opening).ok,true);
 const close={...opening,effects:opening.effects.map(e=>({...e,enabled:false}))};gate.tags.push('open');
 assert.equal(checkProposal(w,close).ok,false);
});

test('unknown sword actions and borrowed material substitutes remain invalid rather than silently succeeding',()=>{
 const w=world();assert.equal(checkProposal(w,sword('invent-weapon')).ok,false);
 const plan=sword('pledge');plan.effects[0].materials[0]='hammer';assert.equal(checkProposal(w,plan).ok,false);
 assert.equal(checkProposal(w,p([e({kind:'move',target:'equipped-sword',place:'echo'})])).ok,false);
});

test('accompanying Thud can reach the surface and remains safely outside on player return',()=>{
 let w=execute(world(),sword('pledge-thud')).world;
 w=execute(w,travelProposal(w,7)).world;
 w=execute(w,p([e({kind:'move',target:'pens-bar',place:'player'})])).world;
 w=execute(w,p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})])).world;
 w=execute(w,p([e({kind:'help',target:'thud',name:'accompany'})])).world;
 w=execute(w,travelProposal(w,3)).world;w=execute(w,sword('reclaim')).world;
 w=execute(w,travelProposal(w,4)).world;
 assert.equal(w.won,true);assert.equal(w.swordCustody?.escort?.reachedSurface,true);assert.equal(thing(w,'thud').room,4);assert.equal(thing(w,'pens-harness').room,4);
 assert.match(personalEnding(w).thud!,/reached the surface with you/);assert.equal(thudHomeContext(w)?.status,'safe-at-surface');
 w=execute(w,returnFromSurfaceProposal()).world;assert.equal(w.won,false);assert.equal(thing(w,'thud').room,4);assert.equal(thing(w,'pens-harness').room,4);assert.equal(w.swordCustody?.escort?.following,false);
});
test('a newly incapacitated accompanying Thud stays physically here without trapping the player in an impossible wait request',()=>{
 const pledged=execute(world(),sword('pledge-thud')).world;let w=execute(pledged,travelProposal(pledged,7)).world;
 thing(w,'thud').tags=[];w=execute(w,p([e({kind:'help',target:'thud',name:'accompany'})])).world;
 const before=structuredClone(w);w.combat={health:{thud:0},disarmed:[],engaged:[],surrendered:[],openingTurn:null};finishSwordCustodyTurn(before,w,[]);
 assert.equal(w.swordCustody?.escort?.following,false);assert.equal(thing(w,'thud').room,7);assert.equal(thing(w,'pens-harness').room,7);assert.equal(checkProposal(w,travelProposal(w,3)).ok,true);assert.match(personalEnding(w).thud!,/defeated/);
});

test('handover of a sheathed sword does not fabricate a sword-drawing event in the journal',()=>{
 const sheath=p([e({kind:'sword',target:'player',name:'sheathe'})]);
 const save:Save={...structuredClone(base),entries:[...base.entries,{proposal:sheath,roll:0},{proposal:sword('pledge'),roll:0}]};
 const journal=readJourney(save)!;assert.ok(journal);assert.equal(journal.world.swordCustody?.holder,'echo');
 assert.equal(journal.memory.events.some(e=>e.turn===journal.world.turn&&e.text==='You drew your sword.'),false);
});


test('new explicit custody works in the original journey while old no-custody equipment stays exact',()=>{
 const save=newSave(), original=restoreSave(save)!, raw=JSON.stringify(original);
 assert.equal(equippedSwordAvailable(original),false);
 assert.equal(checkProposal(original,combatProposal('strike','gary')).ok,true);
 const dropped=execute(original,sword('drop')).world;
 assert.equal(dropped.swordCustody?.holder,'floor');assert.equal(checkProposal(dropped,combatProposal('strike','gary')).ok,false);
 const collected=execute(dropped,sword('collect')).world;
 assert.equal(equippedSwordAvailable(collected),true);assert.equal(checkProposal(collected,combatProposal('strike','gary')).ok,true);
 const sheathed=execute(collected,p([e({kind:'sword',target:'player',name:'sheathe'})])).world;assert.equal(sheathed.swordSheathed,true);assert.equal(checkProposal(sheathed,combatProposal('strike','gary')).ok,true);
 const gift=execute(collected,sword('give','gary')).world;assert.equal(gift.swordCustody?.owner,'gary');assert.equal(equippedSwordAvailable(gift),false);
 assert.equal(JSON.stringify(original),raw);assert.equal(JSON.stringify(restoreSave(save)),raw);
 assert.equal(swordCustodyContext(original).actions.includes('pledge'),false);
 const shortThreshold={...original,room:3};assert.equal(checkProposal(shortThreshold,sword('pledge')).ok,false);
});
test('custody handover uses a reachable visible front-side stop without changing the old contact geometry',()=>{
 let w=execute(world(),sword('pledge')).world;w=returnFromBelow(w);
 w.actors={...w.actors,echo:{left:80,top:86},player:{left:20,top:82}};
 const out=execute(w,sword('reclaim')),layout=roomLayout(out.world),player=layout.pointFor('player'),keeper=layout.pointFor('echo');
 assert.ok(validPoint(player));assert.ok(player.top>keeper.top);assert.ok(floorDistance(player,keeper)<=12.1);
 assert.ok(stageRoomTurn(w,sword('reclaim'),out).beats.some(beat=>beat.kind==='approach' && beat.target==='player'));
});
test('continuous Watch to Kevin to Archive to Chairman to Thud and back preserves actual sword, hammer and obligations',()=>{
 let save=planIntegratedSave('echo'),w=restoreSave(save)!;const prefix=JSON.stringify(save.entries),hammer=structuredClone(thing(w,'hammer')),agreements=structuredClone(w.agreements);
 const act=(plan:Proposal)=>{const before=w,out=execute(before,plan),stage=stageRoomTurn(before,plan,out);save={...save,entries:[...save.entries,{proposal:plan,roll:0,scene:stage.positions}]};w=restoreSave(save)!;assert.deepEqual(w,{...out.world,actors:stage.positions});};
 act(p([e({kind:'promise',target:'echo',name:'no-fire'})],{risk:'uncertain'}));const promises=structuredClone(w.living?.debts);assert.ok(promises?.some(debt=>debt.status==='active'&&debt.person==='echo'));
 act(sword('pledge-thud'));act(travelProposal(w,7));act(p([e({kind:'move',target:'pens-bar',place:'player'})]));act(p([e({kind:'tag',target:'thud',tag:'bound',enabled:false})]));act(p([e({kind:'help',target:'thud',name:'accompany'})]));act(travelProposal(w,3));act(sword('reclaim'));
 assert.equal(w.swordCustody?.holder,'player');assert.equal(w.swordCustody?.owner,'player');assert.equal(w.swordCustody?.pledge?.status,'returned');assert.equal(thing(w,'thud').room,'party');assert.deepEqual(thing(w,'hammer'),hammer);assert.equal(itemOwner(w,'hammer'),'player');assert.deepEqual(w.agreements,agreements);assert.deepEqual(w.living?.debts,promises);assert.equal(JSON.stringify(save.entries.slice(0,-8)),prefix);
 const restored=readJourney(compactSave(save));assert.ok(restored);assert.equal(restored.world.swordCustody?.holder,'player');assert.equal(restored.world.things.some(t=>t.id==='equipped-sword'),false);
});
