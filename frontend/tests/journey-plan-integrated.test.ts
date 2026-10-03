import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {restoreSave,resolve,checkProposal,travelProposal,type Save,type World,type Proposal} from '../app/living-dungeon/journey/engine';
import {readJourney} from '../app/living-dungeon/journey/journal-memory';
import {compactSave} from '../app/living-dungeon/journey/save-archive';
import {itemOwner} from '../app/living-dungeon/journey/item-agreements';
import {heartStopped,escapeRoutesOpen} from '../app/living-dungeon/journey/heart-rules';
import {personalEnding} from '../app/living-dungeon/journey/heart-personal';
import {liftReady} from '../app/living-dungeon/journey/deep-rules';
import {floorDistance} from '../app/living-dungeon/journey/navigation';
import {roomLayout} from '../app/living-dungeon/journey/scene-layout';
import {stageRoomTurn} from '../app/living-dungeon/journey/interaction-staging';
import {planIntegratedSave} from './fixtures/plan-integrated';
import historical from './fixtures/milo-collaboration-live.json';
import {effect as e,proposal as p} from './fixtures/journey';
const item=(world:World,id:string)=>world.things.find(thing=>thing.id===id)!;
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('one new marked journey carries Milo cooperation, real ownership, two gate payments and a personal Heart rescue to the surface',()=>{
  const save=planIntegratedSave('finished'),world=restoreSave(save)!;
  assert.equal(save.version,16);assert.equal(save.echoReserveVersion,1);
  assert.equal(save.origin,undefined,'this is a continuous new opening, not a transplanted chapter fixture');
  assert.deepEqual(world.visited,[0,1,2,3,7,8,10,11]);
  assert.equal(world.won,true);assert.equal(world.room,7,'the player leaves through the actual pens emergency exit');
  assert.equal(item(world,'milo').tags.includes('bound'),false);
  assert.equal(world.company?.beforeInteraction,true);
  assert.equal(world.thudHome?.route,'emergency');assert.equal(item(world,'thud').room,4);
  assert.equal(item(world,'hammer').place,'echo');assert.equal(itemOwner(world,'hammer'),'echo');
  assert.equal(item(world,'cheese').place,'witness');assert.equal(itemOwner(world,'cheese'),'witness');
  assert.equal(item(world,'control-seal').place,'player');assert.equal(itemOwner(world,'control-seal'),'player');
  assert.equal(world.living!.debts.find(debt=>debt.item==='hammer')?.status,'kept');
  assert.equal(world.agreements.find(deal=>deal.condition==='return-key')?.status,'kept');
  assert.equal(world.agreements.some(deal=>deal.status==='broken'),false);
  for(const [part,machine] of [['stores-boards','stores-door'],['pens-harness','lift-winch']]){
    assert.equal(world.things.filter(thing=>thing.id===part).length,1);
    assert.equal(world.attachments.filter(a=>a.material===part&&a.target===machine).length,1);
    assert.notEqual(item(world,part).room,'party');
  }
  assert.equal(liftReady(world),true);assert.equal(heartStopped(world),true);assert.equal(escapeRoutesOpen(world),true);
  assert.equal(world.reports.some(report=>report.status==='sent'),false);
  assert.equal(world.echoReserve?.phase,'stored');assert.equal(item(world,'echo-water').water,1);
  assert.match(personalEnding(world).thud!,/safe at the surface.*Heart/);
  const memory=readJourney(save)!.memory;
  assert.ok(memory.events.some(event=>event.key==='thud-home'&&event.kind==='rescue'&&/you stayed in the dungeon/.test(event.text)));
  assert.ok(memory.events.some(event=>event.subjects.includes('milo')&&/Milo steadied the part/.test(event.text)));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))),world);
});

test('the same journey shows actual cooperation and nearby Milo before later travel, without spending Echo’s unseen water',()=>{
  const stores=restoreSave(planIntegratedSave('stores-repaired'))!;
  assert.equal(item(stores,'stores-door').tags.includes('broken'),false);
  assert.equal(itemOwner(stores,'hammer'),'player');
  assert.equal(stores.living!.debts.find(debt=>debt.item==='hammer')?.status,'kept');
  assert.ok(stores.memories.some(line=>/Milo steadies/.test(line)));
  const archive=restoreSave(planIntegratedSave('archive-closed'))!,layout=roomLayout(archive);
  assert.equal(archive.company?.beforeInteraction,true);
  assert.equal(item(archive,'conduit').tags.includes('open'),false);
  assert.ok(floorDistance(layout.pointFor('player'),layout.pointFor('milo'))<=12.1);
  const echo=restoreSave(planIntegratedSave('echo'))!;
  assert.equal(echo.echoReserve?.phase,'stored');assert.equal(echo.echoReserve?.sourceReportId,undefined);
  assert.equal(item(echo,'echo-water').water,1);
  const before=restoreSave(planIntegratedSave('heart-open'))!;
  assert.equal(item(before,'thud').room,7,'opening routes and stopping the governor do not rescue Thud remotely');
  assert.equal(before.thudHome,undefined);
  assert.equal(checkProposal(before,p([e({kind:'help',target:'thud',name:'home',place:'player'})])).ok,false,'he must actually be invited in his room');
});

test('the integrated result and its grounded history survive lossless archive packing and JSON reload',()=>{
  const source=planIntegratedSave('finished');
  // Free advice before the first action crosses the archive threshold without
  // adding fabricated turns, physics or later exceptions to an ended journey.
  const advice=p([e({kind:'reflect',target:'player',text:'Inspect the room and choose your own approach.'})]);
  const save:Save={...source,entries:[...Array.from({length:16},()=>({proposal:advice,roll:0})),...source.entries]};
  const before=restoreSave(save)!;assert.ok(before);assert.equal(before.turn,restoreSave(source)!.turn);
  const memory=readJourney(save)!.memory,packed=compactSave(save);
  assert.ok(packed.archive);assert.equal(packed.entries.length,24);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(packed))),before);
  assert.deepEqual(readJourney(packed)!.memory,memory);
  assert.equal(packed.echoReserveVersion,1);
  assert.equal(restoreSave(packed)!.thudHome?.route,'emergency');
});

test('the captured historical repair remains its original unmarked solo result',()=>{
  const capture=historical[0];
  const save=capture.request.save as unknown as Save;
  const before=restoreSave(save)!;
  assert.equal(save.echoReserveVersion,undefined);assert.equal(before.echoReserve,undefined);
  assert.equal(before.thudHome,undefined);
  assert.equal(hash(before),'b94e6fd19a44d1a87649efa828cb7c6e3c12cc3f6f9cfd5bf554a16fbb7acb7d');
  const result=resolve(before,capture.proposal as Proposal,capture.roll);
  assert.equal(result.world.company?.beforeInteraction,undefined);
});


test('the same actual repaired lift lets Thud leave without requiring a Heart visit',()=>{
  const lift=planIntegratedSave('lift-ready'),before=restoreSave(lift)!;
  assert.equal(before.visited.includes(11),false);assert.equal(escapeRoutesOpen(before),false);
  const travel=travelProposal(before,7),arrived=resolve(before,travel,0);
  assert.equal(arrived.success,true);
  const save:Save={...lift,entries:[...lift.entries,{proposal:travel,roll:0,scene:stageRoomTurn(before,travel,arrived).positions}]};
  const pens=restoreSave(save)!;
  const invitation=p([e({kind:'help',target:'thud',name:'home',place:'player'})]);
  assert.equal(checkProposal(pens,invitation).ok,true);
  const departed=resolve(pens,invitation,0);
  assert.equal(departed.world.thudHome?.route,'lift');assert.equal(departed.world.thudHome?.liftPower,'manual');
  assert.equal(departed.world.visited.includes(11),false);assert.equal(departed.world.won,false);
  assert.equal(departed.world.attachments.filter(a=>a.material==='pens-harness'&&a.target==='lift-winch').length,1);
  assert.equal(itemOwner(departed.world,'pens-harness'),'player');
  const saved={...save,entries:[...save.entries,{proposal:invitation,roll:0,scene:stageRoomTurn(pens,invitation,departed).positions}]};
  assert.equal(restoreSave(saved)!.thudHome?.liftPower,'manual');
});
