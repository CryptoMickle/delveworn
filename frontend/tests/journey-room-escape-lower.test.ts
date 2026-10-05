import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  checkProposal, resolve, restoreSave, departureProposal,
  returnFromSurfaceProposal, here, upgradeLivingSave, walkingSave, type Proposal, type Save, type World,
} from '../app/living-dungeon/journey/engine';
import { roomConnections } from '../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { waitHereProposal } from '../app/living-dungeon/journey/milo-wait';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { liftReady, worksPowered, worksPassable } from '../app/living-dungeon/journey/deep-rules';
import { forgeReady, sealAuthority, heartStopped } from '../app/living-dungeon/journey/heart-rules';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { thudHomeContext } from '../app/living-dungeon/journey/heart-personal';
import { combatProposal, opponents } from '../app/living-dungeon/journey/combat';
import { campaignSceneSave, type CampaignSceneCheckpoint } from './fixtures/campaign';
import { effect as e, proposal as p, open, wait } from './fixtures/journey';

const item = (w: World, id: string) => {
  const found = w.things.find(t => t.id === id);
  assert.ok(found, `Actual ${id} must exist.`);
  return found;
};
const take = (target: string, place: 'player' | 'milo' = 'player') => p([e({kind:'move',target,place})]);
const detach = (target: string) => p([e({kind:'detach',target})]);
const repair = (target: string, material: string, risk: Proposal['risk'] = 'safe') =>
  p([e({kind:'repair',target,materials:[material]})], {risk});
const damage = (target: string, tag: 'broken' | 'burning' = 'broken') =>
  p([e({kind:'tag',target,tag,enabled:true})], {risk:'bold'});

function play(checkpoint: CampaignSceneCheckpoint | Save) {
  let save: Save = structuredClone(typeof checkpoint === 'string' ? campaignSceneSave(checkpoint) : checkpoint);
  let current = restoreSave(save)!;
  assert.ok(current);
  const step = (action: Proposal, roll = 0) => {
    const before = current, checked = checkProposal(before, action);
    assert.ok(checked.ok, `${action.effects.map(x => x.kind + ':' + x.target).join(', ')}: ${checked.reason}`);
    const result = resolve(before, action, roll);
    const scene = stageRoomTurn(before, action, result).positions;
    save = {...save,entries:[...save.entries,{proposal:action,roll,scene}]};
    current = {...result.world,actors:structuredClone(scene)};
    return result;
  };
  const go = (room: number) => step(departureProposal(current, room));
  const reload = () => {
    const restored = restoreSave(JSON.parse(JSON.stringify(compactSave(save))) as Save)!;
    assert.deepEqual(restored, current, 'The actual outcome and every inventory/location change reload exactly.');
    current = restored;
  };
  return { world: () => current, step, go, reload, save: () => structuredClone(save) };
}

const backtracks: {checkpoint:CampaignSceneCheckpoint;room:number;back:number;open?:string}[] = [
  {checkpoint:'alcove',room:5,back:1,open:'alcove-return'},
  {checkpoint:'works',room:6,back:3},
  {checkpoint:'pens',room:7,back:3},
  {checkpoint:'lift-ready',room:8,back:7},
  {checkpoint:'foundry',room:9,back:8},
  {checkpoint:'office',room:10,back:8},
  {checkpoint:'heart',room:11,back:10},
];

for (const spec of backtracks) test(`room ${spec.room}: an actual local return remains reachable with Milo waiting; return and reunite`, () => {
  const run = play(spec.checkpoint), raw = JSON.stringify(campaignSceneSave(spec.checkpoint));
  assert.equal(run.world().room, spec.room);
  if (spec.open && !item(run.world(),spec.open).tags.includes('open')) run.step(open(spec.open));
  // A room's inventory must not magically travel when Milo stays behind.
  if (here(run.world()).some(t => t.id === 'pens-bar' && t.place === 'player')) run.step(take('pens-bar','milo'));
  const miloBelongings = run.world().things.filter(t => t.place === 'milo').map(t => t.id);
  run.step(waitHereProposal());
  run.go(spec.back);
  assert.equal(run.world().room,spec.back);
  assert.equal(run.world().miloWaiting?.room,spec.room);
  assert.ok(!here(run.world()).some(t => t.id === 'milo'));
  for (const id of miloBelongings) assert.equal(item(run.world(),id).room,spec.room);
  assert.equal(checkProposal(run.world(), companyProposal('follow')).ok, false, 'Absent Milo cannot be summoned remotely.');
  run.reload();
  const connection = roomConnections(run.world()).find(route => route.destination === spec.room);
  assert.ok(connection, 'The actual graph contains the path back.');
  if (connection.door && !item(run.world(),connection.door).tags.includes('open')) {
    if (connection.door === 'lift-exit') assert.ok(liftReady(run.world()));
    run.step(open(connection.door));
  }
  run.go(spec.room);
  assert.ok(here(run.world()).some(t => t.id === 'milo'));
  run.step(companyProposal('follow'));
  assert.equal(run.world().miloWaiting,undefined);
  for (const id of miloBelongings) assert.equal(item(run.world(),id).room,'party');
  run.reload();
  assert.equal(JSON.stringify(campaignSceneSave(spec.checkpoint)),raw, 'Synthetic source checkpoints remain untouched.');
});

test('alcove: every spare can be consumed and the inside latch still returns without Kevin’s key', () => {
  const run = play('alcove');
  for (const id of ['spare-cord','spare-fabric','spare-slats']) run.step(p([e({kind:'consume',target:id})]));
  run.step(take('supply-key','milo'));
  run.step(waitHereProposal());
  run.step(p([e({kind:'tag',target:'alcove-return',tag:'open',enabled:false})]));
  run.step(open('alcove-return'));
  run.go(1);
  assert.equal(item(run.world(),'supply-key').room,5);
  assert.equal(checkProposal(run.world(),departureProposal(run.world(),5)).ok,true);
  run.go(5);
  run.step(companyProposal('follow'));
  run.go(1);
  run.reload();
});

test('works: a failed repair retains the real materials and a retry can drain/power the lift', () => {
  const run = play('pens');
  run.step(take('pens-bar')); run.go(3); run.go(6);
  const before = run.world().turn;
  const failure = run.step(repair('works-pump','works-timber','uncertain'),99);
  assert.equal(failure.success,false);
  assert.equal(run.world().turn,before+1);
  assert.ok(item(run.world(),'works-pump').tags.includes('broken'));
  assert.ok(item(run.world(),'works-timber').tags.includes('portable'));
  run.step(repair('works-pump','works-timber'));
  run.step(open('works-sluice'));
  run.step(p([e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
  assert.ok(worksPowered(run.world()));
  run.step(open('works-exit')); run.go(8);
  assert.ok(liftReady(run.world()));
  run.step(open('lift-exit')); run.go(4);
  assert.ok(run.world().won);
  run.reload();
});

test('works: an unsupported sluice can close after departure without trapping the player at the lift', () => {
  const run = play('works');
  run.step(open('works-sluice'));
  run.step(p([e({kind:'brace',target:'works-sluice',materials:['works-spar']})]));
  run.step(open('works-exit'));
  run.step(detach('works-spar'));
  run.step(open('works-sluice'));
  assert.ok(worksPassable(run.world()));
  run.go(8);
  assert.equal(worksPassable(run.world()),false);
  assert.equal(liftReady(run.world()),false);
  assert.equal(checkProposal(run.world(),open('lift-exit')).ok,false);
  assert.ok(checkProposal(run.world(),departureProposal(run.world(),6)).ok);
  run.go(6); run.go(3); run.go(4);
  assert.ok(run.world().won, 'The original Echo surface path remains a real fallback.');
  run.reload();
});

test('works: destroying the anchored safety line blocks the onward flood crossing but leaves the return to Echo', () => {
  const run = play('pens');
  run.step(take('pens-bar')); run.go(3); run.go(2); run.go(1);
  run.step(p([e({kind:'agreement',target:'kevin',name:'handover',materials:['supply-key']})],{risk:'uncertain'}));
  run.step(open('supply-hatch')); run.go(5);
  run.step(take('spare-cord')); run.go(1); run.go(2); run.go(3); run.go(6);
  run.step(p([e({kind:'climb',target:'works-exit',materials:['spare-cord']})],{risk:'bold'}));
  run.step(damage('spare-cord'));
  assert.equal(run.world().attachments.some(a => a.material === 'spare-cord'),false);
  assert.equal(checkProposal(run.world(),departureProposal(run.world(),8)).ok,false);
  run.go(3); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('works: destroying the fitted timber stops the pump, and an unused spar remains a real repair alternative', () => {
  const run = play('pens');
  run.step(take('pens-bar')); run.go(3); run.go(6);
  run.step(repair('works-pump','works-timber'));
  run.step(damage('works-timber'));
  assert.equal(run.world().attachments.some(a => a.material === 'works-timber'),false);
  assert.ok(item(run.world(),'works-pump').tags.includes('broken'), 'A pump cannot retain a vanished fitted repair part.');
  run.step(repair('works-pump','works-spar'));
  run.go(3); run.go(4);
  run.reload();
});

test('lift: destroying the fitted harness stops the winch, but the actual local metal salvage repairs it', () => {
  const run = play('lift-ready');
  run.step(damage('pens-harness'));
  assert.equal(run.world().attachments.some(a => a.material === 'pens-harness'),false);
  assert.equal(liftReady(run.world()),false, 'A winch without its fitted harness cannot raise the lift.');
  assert.equal(checkProposal(run.world(),departureProposal(run.world(),4)).ok,false);
  run.step(repair('lift-winch','lift-salvage'));
  assert.ok(liftReady(run.world()));
  run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('lift: deliberately consuming all local salvage before a failure still permits retreat to both lower branches', () => {
  const run = play('lift');
  run.step(p([e({kind:'consume',target:'lift-salvage'})]));
  run.step(p([e({kind:'consume',target:'pens-harness'})]));
  assert.equal(liftReady(run.world()),false);
  assert.ok(checkProposal(run.world(),departureProposal(run.world(),6)).ok);
  assert.ok(checkProposal(run.world(),departureProposal(run.world(),7)).ok);
  run.go(7); run.go(3); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('pens: release alone does not teleport Thud home, and an explored working lift supplies his real route', () => {
  const run = play('pens');
  run.step(take('pens-bar'));
  run.step(p([e({kind:'unshackle',target:'thud',materials:['pens-bar']})],{risk:'bold'}));
  assert.equal(item(run.world(),'thud').room,7);
  assert.equal(item(run.world(),'thud').tags.includes('bound'),false);
  assert.equal(thudHomeContext(run.world())?.canGoHome,false);
  run.step(open('pens-exit')); run.go(8);
  run.step(repair('lift-winch','lift-salvage'));
  run.step(open('lift-exit')); run.go(7);
  assert.equal(thudHomeContext(run.world())?.canGoHome,true);
  run.step(p([e({kind:'help',target:'thud',name:'home',place:'player'})]));
  assert.equal(item(run.world(),'thud').room,4);
  assert.equal(item(run.world(),'pens-harness').place,'thud');
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('office: refusal and combat after a failed seal theft permit actual retreat, then return via the lift', () => {
  const run = play('office');
  const failed = run.step(p([e({kind:'move',target:'control-seal',place:'player'})],{risk:'bold'}),99);
  assert.equal(failed.success,false);
  assert.equal(item(run.world(),'control-seal').place,'overseer');
  assert.ok(opponents(run.world()).some(t => t.id === 'overseer'));
  assert.equal(checkProposal(run.world(),departureProposal(run.world(),8)).ok,false);
  run.step(combatProposal('retreat'));
  assert.equal(opponents(run.world()).length,0);
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('office: a broken wired register does not eat the actual seal or strand the player', () => {
  const run = play('office-authorized');
  run.step(p([e({kind:'brace',target:'office-register',materials:['control-seal']})]));
  assert.ok(sealAuthority(run.world()));
  run.step(damage('office-register'));
  assert.equal(sealAuthority(run.world()),false);
  run.step(detach('control-seal'));
  assert.equal(item(run.world(),'control-seal').place,'player');
  assert.ok(sealAuthority(run.world()));
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('foundry: a failed forge repair preserves patch and water cooling; retry is valid', () => {
  const run = play('foundry');
  run.step(take('foundry-tongs'));
  run.step(p([e({kind:'pour',target:'foundry-basin',materials:['foundry-water']})]));
  const failure = run.step(repair('foundry-forge','foundry-patch','uncertain'),99);
  assert.equal(failure.success,false);
  assert.equal(item(run.world(),'foundry-water').water,0);
  assert.ok(item(run.world(),'foundry-basin').tags.includes('wet'));
  assert.ok(item(run.world(),'foundry-patch').tags.includes('portable'));
  run.step(repair('foundry-forge','foundry-patch'));
  assert.ok(forgeReady(run.world()));
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.reload();
});

test('foundry: damaging a fitted patch breaks the forge while the branch retains both exits', () => {
  const run = play('foundry-ready');
  run.step(damage('foundry-patch'));
  assert.equal(run.world().attachments.some(a => a.material === 'foundry-patch'),false);
  assert.equal(forgeReady(run.world()),false, 'A forge cannot stay patched after its patch is destroyed.');
  assert.ok(checkProposal(run.world(),departureProposal(run.world(),8)).ok);
  run.step(open('foundry-exit')); run.go(11); run.go(4);
  assert.ok(run.world().won);
  run.reload();
});

test('heart: changing machinery does not close the physical surface exit; returning keeps every outcome', () => {
  const run = play('heart');
  run.step(open('heart-manifold'));
  run.step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:false})]));
  assert.ok(heartStopped(run.world()));
  run.step(p([e({kind:'tag',target:'heart-governor',tag:'open',enabled:true})]));
  assert.equal(heartStopped(run.world()),false);
  run.step(p([e({kind:'tag',target:'heart-manifold',tag:'open',enabled:false})]));
  assert.ok(checkProposal(run.world(),departureProposal(run.world(),4)).ok);
  run.go(4); assert.ok(run.world().won);
  run.step(returnFromSurfaceProposal());
  assert.equal(run.world().won,false); assert.equal(run.world().room,11);
  assert.equal(heartStopped(run.world()),false);
  run.go(10); run.go(8); run.go(7); run.go(3); run.go(4);
  run.reload();
});

test('heart: waiting Milo can remain below while the player returns from the surface to collect him', () => {
  const run = play('heart');
  run.step(waitHereProposal()); run.go(4);
  assert.ok(run.world().won); assert.equal(run.world().miloWaiting?.room,11);
  run.step(returnFromSurfaceProposal());
  assert.equal(run.world().room,11); assert.ok(here(run.world()).some(t => t.id === 'milo'));
  run.step(companyProposal('follow')); run.go(4);
  assert.ok(run.world().won); assert.equal(run.world().miloWaiting,undefined);
  run.reload();
});


const fittedCases = [
  {checkpoint:'works-powered',material:'works-timber',machine:'works-pump',worldHash:'15af8f494fff9de1c4048317697840b56d7406caa5f02c214dffb1f8fa9c18a6',saveHash:'ce39cfe87393e86791ca910855f40ada07341eb94977dc42bd48d587636277e8'},
  {checkpoint:'lift-ready',material:'pens-harness',machine:'lift-winch',worldHash:'aa48902a8f48fbe498b7ae8d947f8a82f2e9a8b263c3bcb6765e03a70862e328',saveHash:'9d0c5d98268d6784732ee59ea7d5c9a0696807566f337c03bbf6097342fcdd78'},
  {checkpoint:'foundry-ready',material:'foundry-patch',machine:'foundry-forge',worldHash:'5e09fbfd1ebc49210e495e9a5f9de05c13a055d6ceba274c135f9c96e5a9ecbc',saveHash:'bb42615af3135b53baa9535b7ae648941e100726fc8ca54f7c23a2e14221f47d'},
] as const;
const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

for (const spec of fittedCases) test(`fitted repair boundary: historical ${spec.material} damage and its journal keep exact pre-fix hashes`, () => {
  const source = campaignSceneSave(spec.checkpoint);
  delete source.repairSupportEntries;
  const run = play(source);
  run.step(damage(spec.material));
  const historical = run.save(), original = JSON.stringify(historical), before = restoreSave(historical)!;
  assert.equal(hash(historical),spec.saveHash);
  assert.equal(hash(before),spec.worldHash);
  assert.equal(item(before,spec.machine).tags.includes('broken'),false, 'Historical damage retains its originally recorded machine outcome.');
  const history = readJourney(historical)!.memory;
  const continued = upgradeLivingSave(historical), after = restoreSave(continued)!;
  assert.equal(continued.repairSupportEntries,historical.entries.length);
  assert.equal(after.repairSupportRules,1);
  const withoutMarker = {...after}; delete withoutMarker.repairSupportRules;
  assert.deepEqual(withoutMarker,before, 'The upgrade activates future rules without repairing or revising the existing world.');
  assert.deepEqual(readJourney(continued)!.memory,history, 'No old outcome or wording is rewritten.');
  assert.deepEqual(continued.entries,historical.entries);
  assert.equal(JSON.stringify(historical),original);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(continued)))),after);
});

for (const spec of fittedCases) test(`fitted repair boundary: a future damaged ${spec.material} stops its actual machine after upgrade`, () => {
  const source = campaignSceneSave(spec.checkpoint);
  delete source.repairSupportEntries;
  const original = JSON.stringify(source), before = restoreSave(source)!;
  const upgraded = upgradeLivingSave(source);
  assert.equal(upgraded.repairSupportEntries,source.entries.length);
  const run = play(upgraded);
  assert.equal(run.world().turn,before.turn);
  const result = run.step(damage(spec.material));
  assert.ok(item(run.world(),spec.machine).tags.includes('broken'));
  assert.equal(run.world().attachments.some(a => a.material === spec.material),false);
  assert.match(result.changes.join(' '),/stops working when its fitted repair part is lost/);
  assert.equal(JSON.stringify(source),original);
  assert.deepEqual(run.save().entries.slice(0,source.entries.length),source.entries);
  run.reload();
});

for (const spec of fittedCases.filter(c => c.material !== 'foundry-patch')) test(`fitted repair boundary: burning ${spec.material} immediately invalidates its machine, without undoing the fire`, () => {
  const run = play(spec.checkpoint), before = run.world().turn;
  run.step(damage(spec.material,'burning'));
  assert.equal(run.world().turn,before+1);
  assert.ok(item(run.world(),spec.material).tags.includes('burning'));
  assert.ok(item(run.world(),spec.machine).tags.includes('broken'));
  assert.equal(run.world().attachments.some(a => a.material === spec.material),false);
  run.step(wait); run.step(wait);
  assert.ok(item(run.world(),spec.material).tags.includes('broken'));
  assert.equal(item(run.world(),spec.material).tags.includes('burning'),false);
  run.reload();
});

test('fitted repair boundary: malformed marker is rejected; walk coalescence cannot erase its historical boundary', () => {
  const source = campaignSceneSave('lift-ready');
  delete source.repairSupportEntries;
  for (const marker of [-1,0.5,source.entries.length+1,null,undefined,'0']) assert.equal(restoreSave({...source,repairSupportEntries:marker}),null);
  const moved = walkingSave(source,{left:20,top:80});
  const upgraded = upgradeLivingSave(moved), historicalCount = moved.entries.length+(moved.archive?.events.length ?? 0);
  assert.equal(upgraded.repairSupportEntries,historicalCount);
  const second = walkingSave(upgraded,{left:25,top:80});
  const third = walkingSave(second,{left:30,top:80});
  assert.ok(restoreSave(third));
  assert.equal(third.repairSupportEntries,historicalCount);
  assert.deepEqual(third.entries.slice(0,moved.entries.length),moved.entries,'Only post-boundary walking entries can be coalesced.');
});


test('fitted repair boundary: one v16 upgrade also adopts an old Milo stay order instead of blocking room travel', () => {
  const source = campaignSceneSave('lift-ready');
  delete source.repairSupportEntries;
  const old = play(source);
  old.step(companyProposal('stay'));
  const raw = JSON.stringify(old.save()), before = old.world();
  assert.equal(before.miloWaiting,undefined);
  assert.equal(checkProposal(before,departureProposal(before,7)).ok,false);
  const upgraded = upgradeLivingSave(old.save()), after = restoreSave(upgraded)!;
  assert.equal(upgraded.repairSupportEntries,old.save().entries.length);
  assert.equal(upgraded.miloWaitEntries,old.save().entries.length);
  assert.equal(after.repairSupportRules,1);
  assert.equal(after.miloWaiting?.room,8);
  assert.equal(after.turn,before.turn);
  assert.ok(checkProposal(after,departureProposal(after,7)).ok);
  assert.deepEqual(readJourney(upgraded)!.memory,readJourney(old.save())!.memory);
  assert.equal(JSON.stringify(old.save()),raw);
  const resumed = play(upgraded);
  resumed.go(7); resumed.go(8); resumed.step(companyProposal('follow')); resumed.go(4);
  assert.ok(resumed.world().won);
  resumed.reload();
});

test('fitted repair boundary: packed journal entries count toward the marker and stay unchanged', () => {
  const source = campaignSceneSave('lift-ready');
  delete source.repairSupportEntries;
  const history = play(source);
  for (let n=0;n<35;n++) history.step(p([e({kind:'reflect',target:'player',text:'The repaired lift is ready; I can still return below.'})]));
  const packed = compactSave(history.save());
  assert.ok(packed.archive);
  const original = JSON.stringify(packed), before = restoreSave(packed)!;
  const next = upgradeLivingSave(packed);
  assert.equal(next.repairSupportEntries,packed.entries.length+packed.archive.events.length);
  assert.deepEqual(next.archive,packed.archive);
  assert.deepEqual(next.entries,packed.entries);
  const after = restoreSave(next)!; delete after.repairSupportRules;
  assert.deepEqual(after,before);
  assert.deepEqual(readJourney(next)!.memory,readJourney(packed)!.memory);
  assert.equal(JSON.stringify(packed),original);
});


test('pens and lift: a borrowed harness stays Thud’s, can be detached and actually returned without trapping the player', () => {
  const run = play('pens');
  run.step(take('pens-bar'));
  run.step(p([e({kind:'unshackle',target:'thud',materials:['pens-bar']})],{risk:'bold'}));
  run.step(p([e({kind:'promise',target:'thud',name:'return-item',materials:['pens-harness'],text:'I will return your harness intact.'}),e({kind:'agreement',target:'thud',name:'handover',materials:['pens-harness']})],{risk:'uncertain'}));
  assert.equal(itemOwner(run.world(),'pens-harness'),'thud');
  assert.equal(item(run.world(),'pens-harness').place,'player');
  run.step(open('pens-exit')); run.go(8);
  run.step(repair('lift-winch','pens-harness'));
  assert.ok(liftReady(run.world()));
  assert.equal(itemOwner(run.world(),'pens-harness'),'thud');
  run.step(detach('pens-harness'));
  assert.equal(liftReady(run.world()),false);
  run.go(7); run.step(p([e({kind:'move',target:'pens-harness',place:'thud'})]));
  assert.equal(item(run.world(),'pens-harness').place,'thud');
  assert.equal(itemOwner(run.world(),'pens-harness'),'thud');
  assert.equal(run.world().living?.debts.find(d => d.item === 'pens-harness')?.status,'kept');
  run.go(3); run.go(4); assert.ok(run.world().won);
  run.reload();
});
