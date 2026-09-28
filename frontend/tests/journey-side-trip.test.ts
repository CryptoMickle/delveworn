import test from 'node:test';
import assert from 'node:assert/strict';
import {newLivingSave,walkingSave,restoreSave,resolve,checkProposal,travelProposal,aiContext,upgradeLivingSave,type World} from '../app/living-dungeon/journey/engine';
import {newSideSave,roomConnections,SIDE_SCENARIO} from '../app/living-dungeon/journey/side-trip';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {helperProposal} from '../app/living-dungeon/journey/milo-help';
import {companyProposal} from '../app/living-dungeon/journey/milo-company';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {actionBinding} from '../app/living-dungeon/journey/conversation';
import {placementStep} from './fixtures/object-placement';
import {effect as e,proposal as p,wait} from './fixtures/journey';
const start=()=>restoreSave(newSideSave())!;
const tag=(target:string,tag:'open'|'broken'='open',enabled=true,risk:'safe'|'bold'='safe')=>p([e({kind:'tag',target,tag,enabled})],{risk});
const move=(target:string,place:'player'|'kevin'|'table'|'milo'='player')=>p([e({kind:'move',target,place})]);
const get=(w:World,id:string)=>w.things.find(t=>t.id===id)!;
function keyed(){return resolve(start(),move('supply-key'),0).world;}
function inside(){const w=resolve(keyed(),tag('supply-hatch'),0).world;return resolve(w,travelProposal(w,5),0).world;}

test('side practice starts separately, without fabricated rescue history or changing old saves',()=>{
 const s=newSideSave(),w=restoreSave(s)!;assert.equal(s.version,12);assert.equal(w.room,1);assert.deepEqual(w.visited,[1]);assert.equal(w.turn,0);assert.equal(get(w,'milo').tags.includes('bound'),false);assert.equal(w.agreements.length,0);assert.equal(w.living!.debts.length,0);
 const old=newLivingSave();assert.equal(old.version,11);assert.equal(restoreSave(old)!.things.some(t=>t.id==='supply-hatch'),false);assert.deepEqual(upgradeLivingSave(s),s);
 assert.equal(restoreSave({...s,scenario:'unknown'}),null);assert.equal(restoreSave({...s,version:11}),null);assert.equal(restoreSave({...s,scenario:undefined}),null);assert.equal(restoreSave({...s,spacingEntries:1,entries:[{proposal:wait,roll:0}]}),null);
 assert.notEqual(actionBinding(s),actionBinding({...s,scenario:undefined}));
});
test('the explicit graph preserves main escape and has no numeric shortcut out of the alcove',()=>{
 const w=start();assert.deepEqual(roomConnections(w).map(c=>c.destination),[2,0,5]);assert.equal(checkProposal(w,travelProposal(w,5)).ok,false);assert.equal(checkProposal(w,travelProposal(w,2)).ok,false);
 const a=inside();assert.equal(a.room,5);assert.deepEqual(roomConnections(a).map(c=>c.destination),[1]);assert.equal(checkProposal(a,travelProposal(a,1)).ok,true);
 for(const n of [0,2,3,4,6])assert.equal(checkProposal(a,travelProposal(a,n)).ok,false);
 const old=restoreSave(newLivingSave())!;old.room=3;get(old,'milo').tags=[];get(old,'echo').tags=['friendly'];get(old,'echo-door').tags.push('open');assert.equal(resolve(old,travelProposal(old,4),0).world.won,true);
 assert.equal(checkProposal(restoreSave(newLivingSave())!,travelProposal(w,5)).ok,false);
 assert.equal(aiContext(a).currentRoom.index,5);assert.equal((aiContext(a).connections as {next:number|null}).next,null);
});
test('opening needs this key, or a risky real tool; failed prying does not open the door',()=>{
 const w=start();assert.equal(checkProposal(w,tag('supply-hatch')).ok,false);
 get(w,'key').place='player';get(w,'key').room='party';assert.equal(checkProposal(w,tag('supply-hatch')).ok,false);
 const k=keyed();assert.equal(checkProposal(k,tag('supply-hatch')).chance,100);const opened=resolve(k,tag('supply-hatch'),99);assert.equal(opened.success,true);assert.equal(get(opened.world,'supply-key').place,'player');
 const tool=resolve(start(),move('hammer'),0).world;assert.equal(checkProposal(tool,tag('supply-hatch')).ok,false);const pry=tag('supply-hatch','open',true,'bold');assert.equal(checkProposal(tool,pry).ok,true);
 const fail=resolve(tool,pry,99);assert.equal(fail.success,false);assert.equal(fail.world.turn,tool.turn+1);assert.equal(get(fail.world,'supply-hatch').tags.includes('open'),false);
 assert.equal(resolve(tool,pry,0).world.things.find(t=>t.id==='alcove-return')!.tags.includes('open'),true);
 get(tool,'hammer').tags.push('broken');assert.equal(checkProposal(tool,pry).ok,false);
});
test('a real crafted lever is an alternative and occupied tools cannot pick the lock',()=>{
 let w=start();get(w,'hammer').place='player';get(w,'hammer').room='party';w.attachments.push({material:'hammer',target:'stores-door',mode:'brace'});assert.equal(checkProposal(w,tag('supply-hatch','open',true,'bold')).ok,false);
 w=start();w.things.push({id:'made-lever',name:'A real lever',kind:'object',room:'party',place:'player',tags:['wooden','tool','portable'],description:'An intact wooden lever.'});w.living!.functions['made-lever']=['lever'];assert.equal(checkProposal(w,tag('supply-hatch','open',true,'bold')).ok,true);
});
test('both faces open and close together; the inside latch prevents a lost-key trap',()=>{
 let w=inside();w=resolve(w,tag('alcove-return','open',false),0).world;assert.equal(get(w,'supply-hatch').tags.includes('open'),false);assert.equal(checkProposal(w,travelProposal(w,1)).ok,false);
 w=resolve(w,move('supply-key','table'),0).world;assert.equal(checkProposal(w,tag('alcove-return')).chance,100);w=resolve(w,tag('alcove-return'),99).world;assert.equal(get(w,'supply-hatch').tags.includes('open'),true);assert.equal(resolve(w,travelProposal(w,1),0).world.room,1);
});
test('breaking the hatch with a real tool leaves an open route that cannot be relocked',()=>{
 const w=resolve(start(),move('hammer'),0).world;const breakIt=tag('supply-hatch','broken',true,'bold');assert.equal(checkProposal(w,breakIt).ok,true);const result=resolve(w,breakIt,0).world;
 assert.equal(get(result,'alcove-return').tags.includes('broken'),true);assert.equal(get(result,'supply-hatch').tags.includes('open'),true);assert.equal(checkProposal(result,tag('supply-hatch','open',false)).ok,false);assert.equal(checkProposal(result,travelProposal(result,5)).ok,true);
});
test('the loan belongs to Kevin and remains owed across the detour until physically returned',()=>{
 let w=start();const borrow=p([e({kind:'promise',target:'kevin',name:'return-item',materials:['supply-key'],text:'I will bring back your key.'}),e({kind:'move',target:'supply-key',place:'player'})],{risk:'uncertain'});
 w=resolve(w,borrow,0).world;assert.equal(itemOwner(w,'supply-key'),'kevin');assert.equal(w.living!.debts[0].status,'active');w=resolve(w,tag('supply-hatch'),0).world;w=resolve(w,travelProposal(w,5),0).world;
 assert.equal(checkProposal(w,move('supply-key','kevin')).ok,false);w=resolve(w,travelProposal(w,1),0).world;w=resolve(w,move('supply-key','kevin'),0).world;assert.equal(w.living!.debts[0].status,'kept');
});
test('Milo can fetch supplies, follow through the hatch, or wait until explicitly recalled',()=>{
 let w=inside();w=resolve(w,companyProposal('stay'),0).world;assert.equal(checkProposal(w,travelProposal(w,1)).ok,false);w=resolve(w,companyProposal('follow'),0).world;
 w=resolve(w,travelProposal(w,1),0).world;assert.equal(w.company!.room,1);assert.equal(w.company!.status,'following');w=resolve(w,travelProposal(w,5),0).world;assert.equal(w.company!.room,5);assert.equal(w.company!.status,'following');
 w=resolve(w,helperProposal('bring','spare-cord'),0).world;for(let i=0;i<8&&get(w,'spare-cord').place!=='player';i++)w=resolve(w,wait,0).world;
 assert.equal(get(w,'spare-cord').place,'player');assert.equal(checkProposal(w,travelProposal(w,1)).ok,true);w=resolve(w,travelProposal(w,1),0).world;assert.equal(get(w,'spare-cord').room,'party');
 get(w,'kevin').tags=[];w.combat={health:{},engaged:['kevin'],disarmed:[],surrendered:[],openingTurn:null};assert.equal(checkProposal(w,travelProposal(w,5)).ok,false);
});
test('finite materials survive return visits, and consumed construction inputs never respawn',()=>{
 let w=inside();w=resolve(w,p([e({kind:'craft',materials:['spare-slats','spare-fabric'],name:'Spare screen',text:'A slatted screen wrapped in cloth.',traits:['wooden','cloth','barrier','portable'],place:'player'})]),0).world;
 assert.equal(w.things.some(t=>t.id==='spare-slats'),false);assert.ok(w.things.some(t=>t.id.startsWith('made-')));w=resolve(w,travelProposal(w,1),0).world;assert.equal(w.things.some(t=>t.id==='spare-cord'&&t.room===5),true);w=resolve(w,travelProposal(w,5),0).world;
 assert.equal(w.things.some(t=>t.id==='spare-slats'),false);assert.equal(w.things.filter(t=>t.id==='spare-cord').length,1);
 w=resolve(w,move('spare-cord'),0).world;w=resolve(w,travelProposal(w,1),0).world;w=resolve(w,move('spare-cord','table'),0).world;w=resolve(w,travelProposal(w,5),0).world;assert.equal(get(w,'spare-cord').room,1);
});
test('travel stages the actual side hatch; replay and compact export preserve the side world',()=>{
 let s=newSideSave();for(const p of [move('supply-key'),tag('supply-hatch')])s=placementStep(s,p);
 s=walkingSave(s,{left:70,top:80});
 const before=restoreSave(s)!,p=travelProposal(before,5),result=resolve(before,p,0);const staged=stageRoomTurn(before,p,result);assert.ok(staged.beats.some(b=>b.kind==='approach'&&b.target==='player'));
 assert.equal(roomLayout(before).pointFor('supply-hatch').left,12);s=placementStep(s,p);s=placementStep(s,move('spare-cord'));s=placementStep(s,travelProposal(restoreSave(s)!,1));
 const w=restoreSave(s)!;assert.equal(w.room,1);assert.equal(get(w,'spare-cord').place,'player');assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(s))),w);const long={...s,entries:[...s.entries,...Array.from({length:50},()=>({proposal:wait,roll:0}))]};const compact=compactSave(long);assert.ok(compact.archive);assert.deepEqual(restoreSave(compact),restoreSave(long));assert.ok(readJourney(s)!.memory.events.some(e=>e.text.includes('Supply Alcove')));assert.equal(w.scenario,SIDE_SCENARIO);
});

test('the main route works with or without visiting; alcove timber can support the real ramp',()=>{
 for(const visit of [false,true]){
  let w=visit?inside():start();if(visit){w=resolve(w,move('spare-slats'),0).world;w=resolve(w,travelProposal(w,1),0).world;}
  w=resolve(w,move('hammer'),0).world;const material=visit?'spare-slats':'stores-boards';
  w=resolve(w,p([e({kind:'repair',target:'stores-door',materials:[material]})]),0).world;
  assert.ok(w.attachments.some(a=>a.material===material&&a.target==='stores-door'));assert.equal(checkProposal(w,travelProposal(w,2)).ok,true);
  w=resolve(w,travelProposal(w,2),0).world;
  for(const [gate,destination] of [['archive-door',3],['echo-door',4]] as const){w=resolve(w,tag(gate,'open',true,'bold'),0).world;w=resolve(w,travelProposal(w,destination),0).world;}
  assert.equal(w.won,true);assert.equal(w.visited.includes(5),visit);
 }
});
