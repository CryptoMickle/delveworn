import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProposal, departureProposal, resolve, restoreSave, returnFromSurfaceProposal, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, roomConnections } from '../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { combatProposal, journeyLost, opponents } from '../app/living-dungeon/journey/combat';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { waitHereProposal } from '../app/living-dungeon/journey/milo-wait';
import { travelFeedback } from '../app/living-dungeon/journey/travel-feedback';
import { campaignSceneSave } from './fixtures/campaign';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';

const move = (target: string, place: 'player' | 'milo' | 'table' | 'entry' = 'player') => p([e({kind: 'move', target, place})]);
const tag = (target: string, name: 'open' | 'broken', enabled = true, risk: Proposal['risk'] = 'safe') => p([e({kind: 'tag', target, tag: name, enabled})], {risk});
const gift = (person: string, item: string) => p([e({kind: 'agreement', target: person, name: 'gift', materials: [item]})], {risk: 'uncertain'});
const toll = (person: string, item: string, door: string) => p([e({kind: 'agreement', target: person, name: 'gate-toll', materials: [item, door]})], {risk: 'uncertain'});

/** Every checkpoint is synthetic, checked play. Controlled rolls include both
 * successes and failures; no test edits a World, touches storage, or calls AI. */
function play(seed: Save) {
 let save = structuredClone(seed);
 let current = restoreSave(save);
 assert.ok(current, 'The complete action journal must replay.');
 const world = () => current!;
 const step = (proposal: Proposal, roll = 0, succeeds = true) => {
  const before = world(), original = JSON.stringify(before), checked = checkProposal(before, proposal);
  assert.ok(checked.ok, `${proposal.understanding}: ${checked.reason}`);
  assert.equal(JSON.stringify(before), original, 'Validation cannot change saved state.');
  const result = resolve(before, proposal, roll);
  assert.equal(result.success, succeeds, result.changes.join(' '));
  const scene = stageRoomTurn(before, proposal, result).positions;
  save = {...save, entries: [...save.entries, {proposal, roll, scene}]};
  current = {...result.world, actors: structuredClone(scene)};
  assert.deepEqual(restoreSave(save), current, 'Every escape attempt and failure must reload exactly.');
  assert.equal(journeyLost(world()), false, 'A blocked route is tested while the party is alive.');
  return result;
 };
 const go = (room: number) => step(departureProposal(world(), room));
 return {world, step, go, save: () => structuredClone(save)};
}

for (const room of [0, 1, 2, 3, 5]) test(`room ${room}: a local waiting companion does not trap an independent explorer`, () => {
 const checkpoints = {0: 'opening', 1: 'stores-repaired', 2: 'archive', 3: 'echo', 5: 'alcove'} as const;
 const run = play(campaignSceneSave(checkpoints[room as keyof typeof checkpoints]));
 if (room === 0) { run.step(loan); run.step(rescue); }
 run.step(move('cloth', 'milo'));
 run.step(waitHereProposal());
 const waiting = run.world(), first = room === 0 ? 1 : room === 5 ? 1 : room - 1;
 assert.equal(waiting.miloWaiting?.room, room);
 run.go(first);
 assert.equal(run.world().things.find(item => item.id === 'milo')!.room, room);
 assert.equal(run.world().things.find(item => item.id === 'cloth')!.room, room);
 assert.equal(checkProposal(run.world(), companyProposal('follow')).ok, false, 'A distant companion cannot be summoned through walls.');
 run.go(room);
 run.step(companyProposal('follow'));
 assert.equal(run.world().miloWaiting, undefined);
 assert.equal(run.world().things.find(item => item.id === 'cloth')!.room, 'party');
});

test('Watch Room: a failed attack can be retreated from and a peaceful rescue can still finish', () => {
 const run = play(newCampaignSave());
 run.step(combatProposal('strike', 'gary'), 99, false);
 assert.ok(opponents(run.world()).some(person => person.id === 'gary'));
 assert.equal(checkProposal(run.world(), departureProposal(run.world(), 12)).ok, false, 'An active fight has an actual obstacle.');
 run.step(combatProposal('retreat'));
 assert.equal(opponents(run.world()).length, 0);
 run.step(loan); run.step(rescue); run.go(1);
 assert.equal(run.world().room, 1);
});

test('Watch Room: a consumed iron key has a genuine crafted-tool rescue alternative', () => {
 const run = play(newCampaignSave());
 run.step(loan); run.step(p([e({kind: 'consume', target: 'key'})]));
 assert.equal(checkProposal(run.world(), rescue).ok, false);
 run.step(p([e({kind: 'craft', materials: ['planks', 'bell'], name: 'Iron-bell pry handle', text: 'The brass bell reinforces a wooden handle.', traits: ['metal', 'wooden', 'tool', 'portable'], place: 'player'})]));
 const lever = run.world().things.find(item => item.name === 'Iron-bell pry handle')!;
 run.step(p([e({kind: 'unshackle', target: 'milo', materials: [lever.id]})], {risk: 'bold'}));
 assert.equal(run.world().garyPermission, false, 'Destroying the borrowed key really breaks the promise.');
 run.step(p([e({kind: 'operate', target: 'door', name: 'gary', tag: 'open', enabled: true})], {risk: 'uncertain'}));
 run.go(1);
 assert.equal(run.world().things.find(item => item.id === 'milo')!.tags.includes('bound'), false);
});

test('Kevin’s Stores: consuming the original boards does not remove the real rope route', () => {
 const run = play(campaignSceneSave('stores'));
 run.go(0); run.step(move('rope')); run.go(1);
 run.step(p([e({kind: 'craft', materials: ['stores-boards', 'cloth'], name: 'Travel screen', text: 'The ramp boards carry an old cloth screen.', traits: ['wooden', 'cloth', 'barrier', 'portable'], place: 'player'})]));
 assert.equal(checkProposal(run.world(), p([e({kind: 'repair', target: 'stores-door', materials: ['stores-boards']})])).ok, false);
 run.step(p([e({kind: 'climb', target: 'stores-door', materials: ['rope']})], {risk: 'bold'}));
 run.go(2); run.go(1);
 assert.equal(run.world().room, 1);
 assert.ok(run.world().living!.links.some(link => link.material === 'rope' && link.target === 'stores-door'));
});

test('Kevin’s Stores: removing both a ramp support and its rope fallback allows backtracking for finite alcove material', () => {
 const run = play(campaignSceneSave('stores-repaired'));
 run.go(0); run.step(move('rope')); run.go(1);
 run.step(p([e({kind: 'detach', target: 'stores-boards'})]));
 run.step(p([e({kind: 'craft', materials: ['stores-boards', 'cloth'], name: 'Stored screen', text: 'A screen made from the removed ramp support.', traits: ['wooden', 'cloth', 'barrier', 'portable'], place: 'player'})]));
 run.step(p([e({kind: 'climb', target: 'stores-door', materials: ['rope']})], {risk: 'bold'}));
 run.step(p([e({kind: 'detach', target: 'rope'})]));
 run.step(p([e({kind: 'consume', target: 'rope'})]));
 assert.match(travelFeedback(run.world(), 2).blocked, /ramp|collapsed/i);
 run.step(gift('kevin', 'supply-key')); run.go(5); run.step(move('spare-slats')); run.go(1);
 run.step(p([e({kind: 'fit-repair', target: 'stores-door', materials: ['spare-slats', 'hammer']})]));
 run.go(2); assert.equal(run.world().room, 2);
});

test('Supply Alcove: the closed inside latch stays openable after its key and all spares are used', () => {
 const run = play(campaignSceneSave('alcove'));
 run.step(tag('alcove-return', 'open', false));
 for (const target of ['supply-key', 'spare-cord', 'spare-fabric', 'spare-slats']) run.step(p([e({kind: 'consume', target})]));
 assert.equal(run.world().things.some(item => item.id === 'supply-key'), false);
 assert.equal(checkProposal(run.world(), tag('alcove-return', 'open')).chance, 100);
 run.go(1); assert.equal(run.world().room, 1);
});

test('Supply Alcove: a tool-broken hatch stays traversable after the tool is consumed', () => {
 const run = play(campaignSceneSave('stores'));
 run.step(move('hammer')); run.step(tag('supply-hatch', 'broken', true, 'bold')); run.go(5);
 run.step(p([e({kind: 'consume', target: 'hammer'})]));
 assert.equal(checkProposal(run.world(), tag('alcove-return', 'open', false)).ok, false);
 run.go(1); assert.equal(run.world().room, 1);
});

for (const [room, person] of [[1, 'kevin'], [2, 'witness'], [3, 'echo']] as const) test(`room ${room}: failed ${person} combat can retreat through the actual unguarded back route`, () => {
 const run = play(campaignSceneSave(room === 1 ? 'stores-repaired' : room === 2 ? 'archive' : 'echo'));
 run.step(combatProposal('strike', person), 99, false);
 assert.equal(checkProposal(run.world(), departureProposal(run.world(), room - 1)).ok, false);
 run.step(combatProposal('retreat'));
 run.go(room - 1);
 assert.equal(run.world().room, room - 1);
});

for (const [room, person, gate, item] of [[2, 'witness', 'archive-door', 'cheese'], [3, 'echo', 'echo-door', 'hammer']] as const) test(`room ${room}: closing a negotiated gate does not block returning to earlier rooms`, () => {
 const run = play(campaignSceneSave(room === 2 ? 'archive' : 'echo'));
 run.step(toll(person, item, gate));
 run.step(tag(gate, 'open', false));
 assert.equal(checkProposal(run.world(), tag(gate, 'open')).ok, false, 'A prior one-time service is not permanent permission.');
 run.go(room - 1); run.go(room);
 run.step(tag(gate, 'open', true, 'bold'));
 run.go(room === 2 ? 3 : 4);
 assert.equal(room === 2 ? run.world().room : run.world().won, room === 2 ? 3 : true);
});

test('surface: an independent escape preserves waiting Milo and the exact return needed to collect him', () => {
 const run = play(campaignSceneSave('echo'));
 run.step(waitHereProposal());
 run.step(toll('echo', 'hammer', 'echo-door')); run.go(4);
 assert.equal(run.world().won, true);
 assert.equal(run.world().miloWaiting?.room, 3);
 const escapedTurn = run.world().turn;
 run.step(returnFromSurfaceProposal());
 assert.equal(run.world().turn, escapedTurn);
 assert.equal(run.world().room, 3);
 run.step(companyProposal('follow'));
 run.step(p([e({kind: 'operate', target: 'echo-door', name: 'echo', tag: 'open', enabled: true})], {risk: 'uncertain'}));
 run.go(4);
 assert.equal(run.world().won, true);
 assert.equal(run.world().miloWaiting, undefined);
});

test('early room graph always exposes an independent non-random back route once reached', () => {
 for (const [room, checkpoint] of [[1, 'stores-repaired'], [2, 'archive'], [3, 'echo'], [5, 'alcove']] as const) {
  const run = play(campaignSceneSave(checkpoint));
  const back = room === 5 ? 1 : room - 1;
  assert.ok(roomConnections(run.world()).some(route => route.destination === back));
  assert.equal(checkProposal(run.world(), departureProposal(run.world(), back)).chance, 100);
  run.step(wait); run.go(back);
 }
});

for (const [room, person, door] of [[0, 'gary', 'door'], [2, 'witness', 'archive-door'], [3, 'echo', 'echo-door']] as const) test(`room ${room}: a closed gate with actual watcher cooperation can open during the departure request`, () => {
 const run = play(campaignSceneSave(room === 0 ? 'opening' : room === 2 ? 'archive' : 'echo'));
 if (room === 0) { run.step(loan); run.step(rescue); run.step(tag(door, 'open', false)); }
 else run.step(p([e({kind: 'tag', target: person, tag: 'friendly', enabled: true})], {risk: 'uncertain'}));
 const next = room === 3 ? 4 : room + 1, departing = departureProposal(run.world(), next);
 assert.equal(departing.risk, 'safe');
 assert.equal(checkProposal(run.world(), departing).ok, true);
 run.go(next);
 assert.equal(room === 3 ? run.world().won : run.world().room, room === 3 ? true : next);
});

test('an Echo gate service really expires after a later action, but another reachable service and the back route remain available', () => {
 const run = play(campaignSceneSave('echo'));
 run.step(toll('echo', 'hammer', 'echo-door'));
 assert.ok(run.world().things.find(item => item.id === 'echo-door')!.tags.includes('open'));
 const waiting = run.step(waitHereProposal());
 assert.ok(waiting.changes.some(text => /shuts|close/i.test(text)));
 assert.equal(checkProposal(run.world(), departureProposal(run.world(), 4)).ok, false);
 assert.equal(checkProposal(run.world(), departureProposal(run.world(), 2)).ok, true);
 run.step(p([e({kind: 'operate', target: 'echo-door', name: 'echo', tag: 'open', enabled: true})], {risk: 'uncertain'}));
 run.go(4); assert.equal(run.world().won, true);
});
