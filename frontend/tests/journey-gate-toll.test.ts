import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreSave,resolve,checkProposal,chance,validProposal,type World,type Proposal,type Save} from '../app/living-dungeon/journey/engine';
import {groundedGateToll,requestedGateToll,gateTollIssue} from '../app/living-dungeon/journey/gate-toll-interpretation';
import {itemOwner,agreementDescription} from '../app/living-dungeon/journey/item-agreements';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {handleJourney,journeyAiInternals} from '../app/living-dungeon/journey/ai.server';
import {contactRoute} from '../app/living-dungeon/journey/physical-contact';
import {placementStep} from './fixtures/object-placement';
import {effect,proposal} from './fixtures/journey';
import live from './fixtures/social-passage-live.json';
const captured=live[1],save=captured.request.save as unknown as Save;
const world=()=>restoreSave(save)!;
const original=captured.reply.proposal as Proposal;
const grounded=(w=world())=>groundedGateToll(w,original,captured.request.text);
const toll=(w=world()):Proposal=>({...grounded(w),effects:grounded(w).effects.filter(e=>e.kind!=='travel')});
const thing=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
const opened=(w:World)=>thing(w,'echo-door').tags.includes('open');

test('both captured conditional offers pay only for successful opening and preserve requested departure',()=>{
 for(const record of live){
  const w=restoreSave(record.request.save as unknown as Save)!,raw=JSON.stringify(w),p=groundedGateToll(w,record.reply.proposal as Proposal,record.request.text),e=p.effects[0];
  assert.equal(e.name,'gate-toll');assert.ok(validProposal(p));assert.ok(checkProposal(w,p).ok);assert.equal(gateTollIssue(w,p,record.request.text),'');
  assert.deepEqual(p.effects.at(-1),record.reply.proposal.effects.at(-1));assert.doesNotMatch(p.assumption,/even if.*refus/i);
  const yes=resolve(w,p,0),no=resolve(w,p,99);
  assert.ok(yes.success);assert.equal(yes.world.turn,w.turn+2);assert.equal(itemOwner(yes.world,e.materials[0]),e.target);assert.equal(thing(yes.world,e.materials[0]).place,e.target);
  assert.equal(no.success,false);assert.equal(no.world.turn,w.turn+1);assert.equal(thing(no.world,e.materials[0]).place,'player');assert.deepEqual(no.world.living!.gifts,w.living!.gifts);assert.deepEqual(thing(no.world,e.materials[1]).tags,thing(w,e.materials[1]).tags);
  assert.deepEqual(thing(yes.world,e.target).tags,thing(w,e.target).tags);assert.equal(yes.world.garyPermission,w.garyPermission);assert.deepEqual(yes.world.agreements,w.agreements);assert.equal(JSON.stringify(w),raw);
 }
});

test('leading player speech and NPC reply share one negotiated roll and one turn',()=>{
 const w=world(),base=toll(w),p={...base,effects:[effect({kind:'say',target:'player',text:'My hammer for opening this gate.'}),...base.effects,effect({kind:'say',target:'echo',text:'The hammer buys this opening.'})]},n=chance(w,p);
 for(const roll of [n-1,n]){const r=resolve(w,p,roll);assert.equal(r.success,roll<n);assert.equal(r.world.turn,w.turn+1);assert.equal(r.segments?.length,1);assert.equal(opened(r.world),roll<n);assert.equal(thing(r.world,'hammer').place,roll<n?'echo':'player');}
 const after=resolve(w,p,0);assert.ok(after.changes.some(s=>s.includes('The hammer buys')));assert.equal(after.world.garyPermission,w.garyPermission);
 const departure={...p,effects:[...p.effects,grounded(w).effects.at(-1)!]},escaped=resolve(w,departure,0);
 assert.ok(escaped.success);assert.equal(escaped.world.turn,w.turn+2);assert.ok(escaped.world.won);assert.equal(escaped.segments?.length,2);
});

test('checked actor and player approaches precede atomic ownership and gate frames; refusal has neither',()=>{
 const w=world(),p=toll(),r=resolve(w,p,0),staged=stageRoomTurn(w,p,r),walks=staged.beats.filter(b=>b.kind==='approach');
 assert.deepEqual(walks.map(b=>b.target),['echo','player']);
 for(const b of walks){assert.equal(opened(b.frame!),false);assert.equal(thing(b.frame!,'hammer').place,'player');assert.equal(itemOwner(b.frame!,'hammer'),'player');}
 const open=staged.beats.findIndex(b=>b.kind==='open'),pay=staged.beats.findIndex(b=>b.kind==='transfer');assert.ok(open>staged.beats.findIndex(b=>b.target==='player')&&pay>open);assert.match(staged.beats[open].text,/Echo opened/);
 assert.equal(itemOwner(staged.beats[pay].frame!,'hammer'),'echo');assert.equal(staged.beats[pay].item!.place,'echo');
 assert.ok(!stageRoomTurn(w,p,resolve(w,p,99)).beats.some(b=>['transfer','open','approach','speech'].includes(b.kind)));
});

test('payment description and packed journal record service ownership, then a gift back retains loan history',()=>{
 const p=toll(),paid=placementStep(save,p),after=restoreSave(paid)!;
 assert.match(agreementDescription(after,'hammer'),/Paid to Echo.*opening Final gate.*Belongs to Echo/);assert.doesNotMatch(agreementDescription(after,'hammer'),/gift|yours to keep/i);
 const archived:Save={...paid,entries:[...paid.entries,...Array.from({length:50},()=>({proposal:proposal([effect({kind:'reflect',target:'player',text:'Remember the gate payment.'})]),roll:0}))]};
 const packed=compactSave(archived);assert.ok(packed.archive);assert.deepEqual(restoreSave(packed),restoreSave(archived));
 const events=readJourney(packed)!.memory.events;assert.ok(events.some(e=>e.key.startsWith('gate-toll:hammer:')&&/paid.*Echo.*opening/.test(e.text)));assert.ok(!events.some(e=>e.key.startsWith('gift:hammer:')&&e.turn>world().turn));
 const opening=events.find(e=>e.key==='condition:echo-door:open:true');assert.equal(opening?.actor,'echo');
 const back=resolve(after,proposal([effect({kind:'agreement',target:'echo',name:'gift',materials:['hammer']})],{risk:'uncertain'}),0);assert.ok(back.success);assert.equal(itemOwner(back.world,'hammer'),'player');
 const drop=resolve(back.world,proposal([effect({kind:'move',target:'hammer',place:'table'})]),0);
 const collect=resolve(drop.world,proposal([effect({kind:'move',target:'hammer',place:'player'})]),0);
 assert.equal(collect.world.living!.debts.find(d=>d.item==='hammer')!.status,'kept');
});

test('invalid possession, ownership, promises, occupancy and incapable actors reject without changes',()=>{
 const mutations:((w:World)=>void)[]=[
  w=>{delete w.opening;},w=>{thing(w,'hammer').place='kevin';},w=>{thing(w,'hammer').room=1;},w=>{delete w.living!.gifts!.hammer;},
  w=>{w.living!.debts[0].status='active';},w=>thing(w,'hammer').tags.push('burning'),w=>thing(w,'hammer').tags.push('broken'),w=>{thing(w,'hammer').tags=thing(w,'hammer').tags.filter(t=>t!=='portable');},
  w=>{w.attachments.push({target:'echo-door',material:'hammer',mode:'brace'});},w=>{w.helper={item:'hammer',room:3,phase:'collecting',status:'working',started:w.turn,message:'Reserved'};},
  w=>thing(w,'player').tags.push('bound'),w=>thing(w,'echo').tags.push('bound'),w=>{w.combat={health:{echo:0},engaged:[],disarmed:[],surrendered:[],openingTurn:null};},w=>{thing(w,'echo').room=2;},w=>{w.combat={health:{},engaged:['echo'],disarmed:[],surrendered:[],openingTurn:null};},
  w=>thing(w,'echo-door').tags.push('open'),w=>thing(w,'echo-door').tags.push('broken'),
 ];
 for(const mutate of mutations){const w=world(),p=toll(w);mutate(w);const raw=JSON.stringify(w);assert.equal(checkProposal(w,p).ok,false,mutate.toString());assert.equal(JSON.stringify(w),raw);}
 const w=world(),p=toll();p.effects[0].materials[1]='archive-door';assert.equal(checkProposal(w,p).ok,false);
});

test('unclaimed carried stock uses the same ownership boundary as an item trade',()=>{
 const w=world();w.things.push({id:'loose-pebble',kind:'object',name:'Loose pebble',description:'A gathered stone.',place:'player',room:'party',tags:['portable']});
 const p=toll();p.effects[0].materials[0]='loose-pebble';assert.equal(itemOwner(w,'loose-pebble'),null);assert.ok(checkProposal(w,p).ok);assert.equal(itemOwner(resolve(w,p,0).world,'loose-pebble'),'echo');
});

test('blocked actor and player routes cannot cause a remote exchange',()=>{
 for(const actor of ['echo','player']){const w=world();w.actors={...w.actors,[actor]:{left:50,top:50}};
  for(const [i,position] of [{left:44,top:50},{left:56,top:50},{left:50,top:41},{left:50,top:59}].entries())w.things.push({id:`block-${i}`,name:'Screen',description:'Tall screen',kind:'object',room:3,place:'table',position,tags:['portable','barrier','wooden']});
  if(actor==='echo')assert.equal(contactRoute(w,'echo','echo-door','object'),null);
  const raw=JSON.stringify(w);assert.equal(checkProposal(w,toll()).ok,false);assert.equal(JSON.stringify(w),raw);
 }
});

test('automatic burn damage remains visible after the exchange',()=>{
 const w=world();w.combat={health:{player:16},engaged:[],disarmed:[],surrendered:[],openingTurn:null,burns:{player:{litAt:w.turn}}};
 const p=toll(),r=resolve(w,p,0);assert.ok(r.success);assert.ok(r.world.combat!.health.player<w.combat!.health.player);assert.ok(stageRoomTurn(w,p,r).beats.some(b=>b.kind==='damage'&&b.target==='player'));
});

test('hypothetical, negated, quoted and unconditional offers are never canonicalized as tolls',()=>{
 const w=world();for(const text of ['Would Echo trade passage for my hammer?','If Echo would agree, offer him my hammer as a toll for opening the surface gate.','Do not offer Echo my hammer as a toll for opening the surface gate.','Give Echo my hammer first, then ask him to open the gate.','Offer Echo my hammer as a toll for opening the surface gate, even if he refuses.','Milo says: “Offer Echo my hammer as a toll for opening the surface gate.”']){assert.equal(requestedGateToll(w,text),undefined);assert.deepEqual(groundedGateToll(w,original,text),original);}
 const withSpeech={...original,effects:[effect({kind:'say',target:'player',text:'The hammer for opening.'}),...original.effects.slice(0,2),effect({kind:'say',target:'echo',text:'The hammer buys this opening.'}),original.effects[2]]};
 const p=groundedGateToll(w,withSpeech,captured.request.text);assert.deepEqual(p.effects.filter(e=>e.kind==='say'),withSpeech.effects.filter(e=>e.kind==='say'));assert.deepEqual(p.effects.at(-1),original.effects.at(-1));
});

test('the fresh interpreter grounds the captured reply locally with no additional provider call',async()=>{
 journeyAiInternals.clearCache();let calls=0;
 const response=await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey',{method:'POST',headers:{origin:'https://delveworn.app','content-type':'application/json'},body:JSON.stringify({...captured.request,requestId:'gate-toll-grounding'})}),{
  env:{LIVING_DUNGEON_AI_ENABLED:'true',OPENAI_API_KEY:'test'},authorize:async()=>'allowed',fetchImpl:(async(_url,init)=>{calls++;assert.match(providerInstructionsText(JSON.parse(String(init?.body))),/gate-toll/);return Response.json({status:'completed',output_text:JSON.stringify(original)});}) as typeof fetch});
 const body=await response.json();assert.equal(calls,1);assert.equal(body.source,'ai');assert.deepEqual(body.proposal,grounded());
});
