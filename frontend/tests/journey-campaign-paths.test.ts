import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import historical from './fixtures/journey-historical-worlds.json';
import { restoreSave, returnFromSurfaceProposal, type Save, type World } from '../app/living-dungeon/journey/engine';
import { roomConnections } from '../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, CAMPAIGN_PLAN, campaignReadProposal } from '../app/living-dungeon/journey/campaign-rules';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { escapeRoutesOpen, heartStopped, heatGuard, sealAuthority } from '../app/living-dungeon/journey/heart-rules';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { worksPowered, liftReady } from '../app/living-dungeon/journey/deep-rules';
import { campaignJourney as journey, campaignSceneSave, CAMPAIGN_SCENE_CHECKPOINTS } from './fixtures/campaign';
import { effect as e, proposal as p, open } from './fixtures/journey';

const thing = (w: World, id: string) => w.things.find(t => t.id === id)!;
const gift = (person: string, item: string) => p([e({ kind: 'agreement', target: person, name: 'gift', materials: [item] })], { risk: 'uncertain' });
const toll = (person: string, item: string, door: string) => p([e({ kind: 'agreement', target: person, name: 'gate-toll', materials: [item, door] })], { risk: 'uncertain' });
const thudHome = () => p([e({ kind: 'help', target: 'thud', name: 'home', place: 'player' })]);

test('a peaceful short escape is complete with Thud still below and no forced rescue promise', () => {
  const run = journey('archive-closed');
  run.read(CAMPAIGN_RECORD);
  run.step(toll('witness', 'cheese', 'archive-door')); run.go(3);
  run.step(toll('echo', 'hammer', 'echo-door')); run.go(4);
  const w = run.world();
  assert.ok(w.won);
  assert.ok(!w.visited.some(room => room >= 6));
  assert.ok(thing(w, 'thud').tags.includes('bound'));
  assert.equal(w.thudHome, undefined);
  assert.equal(escapeRoutesOpen(w), false);
  assert.equal(itemOwner(w, 'hammer'), 'echo');
  assert.equal(thing(w, 'key').place, 'gary');
  assert.equal(w.reports.some(report => report.status === 'sent'), false);
  const memory = run.replay().memory;
  assert.ok(!memory.events.some(event => event.kind === 'promise' && /Thud/i.test(event.text)));
  assert.equal(w.campaign!.events.filter(event => event.id === 'surface-reached').length, 1);
});

test('the repaired Lift takes free Thud home without taking his harness or reaching the Heart', () => {
  const run = journey('echo');
  run.step(toll('echo', 'hammer', 'echo-door')); run.go(7);
  run.step(p([e({ kind: 'move', target: 'pens-bar', place: 'player' })]));
  run.step(p([e({ kind: 'tag', target: 'thud', tag: 'bound', enabled: false })]));
  run.step(p([e({ kind: 'tag', target: 'thud', tag: 'friendly', enabled: true })], { risk: 'uncertain' }));
  run.step(open('pens-exit')); run.go(8);
  run.read(CAMPAIGN_PLAN);
  run.step(p([e({ kind: 'fit-repair', target: 'lift-winch', materials: ['lift-salvage', 'pens-bar'] })]));
  run.step(open('lift-exit')); run.go(7);
  run.step(thudHome());
  assert.equal(run.world().thudHome?.route, 'lift');
  assert.equal(thing(run.world(), 'pens-harness').room, 4);
  assert.equal(thing(run.world(), 'pens-harness').place, 'thud');
  assert.equal(itemOwner(run.world(), 'pens-harness'), 'thud');
  run.go(8); run.go(4);
  assert.ok(run.world().won);
  assert.ok(!run.world().visited.some(room => room >= 9));
  assert.equal(escapeRoutesOpen(run.world()), false);
  assert.equal(heartStopped(run.world()), false);
  run.replay();
});

test('Office authority opens actual emergency routes, permits a first escape and a later personal return', () => {
  const run = journey('lift-ready');
  run.read(CAMPAIGN_PLAN);
  run.go(10); run.step(gift('overseer', 'control-seal'));
  run.step(p([e({ kind: 'operate', target: 'office-exit', name: 'overseer', tag: 'open', enabled: true })], { risk: 'uncertain' }));
  run.go(11); run.step(open('heart-manifold'));
  assert.ok(escapeRoutesOpen(run.world()));
  assert.equal(heartStopped(run.world()), false, 'The manifold is not the governor.');
  assert.equal(run.world().thudHome, undefined, 'Opening an exit never teleports a person.');
  assert.equal(thing(run.world(), 'thud').room, 7);
  run.go(9);
  assert.ok(!thing(run.world(), 'foundry-exit').tags.includes('open'));
  assert.ok(roomConnections(run.world()).some(connection => connection.destination === 4 && connection.door === null));
  run.go(4);
  const escapedTurn = run.world().turn;
  run.step(returnFromSurfaceProposal());
  assert.equal(run.world().turn, escapedTurn);
  assert.equal(run.world().room, 9);
  assert.equal(run.world().won, false);
  run.go(8); run.go(7); run.step(thudHome());
  assert.equal(run.world().thudHome?.route, 'emergency');
  run.go(4);
  assert.ok(run.world().won);
  assert.equal(heartStopped(run.world()), false);
  assert.equal(run.world().campaign!.events.filter(event => event.id === 'surface-reached').length, 1);
  assert.equal(run.world().campaign!.events.filter(event => event.id === 'thud-met').length, 1);
  assert.equal(itemOwner(run.world(), 'hammer'), 'echo');
  assert.ok(run.world().attachments.some(link => link.material === 'pens-harness' && link.target === 'lift-winch'));
  run.replay();
});

test('Foundry ingenuity reaches the manifold without a seal, Office visit or governor shutdown', () => {
  const run = journey('lift-ready');
  run.go(9);
  run.step(p([e({ kind: 'move', target: 'foundry-tongs', place: 'player' })]));
  run.step(p([e({ kind: 'pour', target: 'foundry-basin', materials: ['foundry-water'] })]));
  run.step(p([e({ kind: 'fit-repair', target: 'foundry-forge', materials: ['foundry-patch', 'foundry-tongs'] })]));
  run.step(p([e({ kind: 'forge-guard', target: 'foundry-forge', materials: ['foundry-metal', 'foundry-cloth'], name: 'Return mitt', text: 'A wrapped iron grip for the hot valve.', traits: ['metal', 'cloth', 'portable', 'tool'], place: 'player' })]));
  assert.ok(heatGuard(run.world()));
  assert.ok(run.world().things.some(item => item.name === 'Return mitt'));
  assert.equal(thing(run.world(), 'foundry-tongs').place, 'player');
  run.step(open('foundry-exit')); run.go(11); run.step(open('heart-manifold')); run.go(4);
  assert.ok(run.world().won);
  assert.equal(run.world().visited.includes(10), false);
  assert.equal(sealAuthority(run.world()), false);
  assert.equal(heartStopped(run.world()), false);
  assert.equal(run.world().campaign!.events.filter(event => event.id === 'forged-tool').length, 1);
  run.replay();
});

test('Works water power opens the unrepaired Lift and cools the Foundry throughout a full escape', () => {
  const run = journey(campaignSceneSave('works-powered'));
  assert.ok(worksPowered(run.world()));
  run.step(open('works-exit')); run.go(8); run.read(CAMPAIGN_PLAN);
  assert.ok(liftReady(run.world()));
  assert.ok(thing(run.world(), 'lift-winch').tags.includes('broken'));
  assert.equal(run.world().attachments.some(link => link.target === 'lift-winch'), false);
  run.step(open('lift-exit')); run.go(9);
  const water = thing(run.world(), 'foundry-water').water;
  run.step(p([e({ kind: 'fit-repair', target: 'foundry-forge', materials: ['foundry-patch', 'pens-bar'] })]));
  run.step(p([e({ kind: 'forge-guard', target: 'foundry-forge', materials: ['foundry-metal', 'foundry-cloth'], name: 'Water-cooled grip', text: 'An iron hand guard padded with cloth.', traits: ['metal', 'cloth', 'portable', 'tool'], place: 'player' })]));
  assert.equal(thing(run.world(), 'foundry-water').water, water, 'Water power supplies cooling without spending the flask.');
  assert.equal(thing(run.world(), 'foundry-basin').tags.includes('wet'), false);
  run.step(open('foundry-exit')); run.go(11); run.step(open('heart-manifold')); run.go(4);
  assert.ok(run.world().won);
  assert.ok(worksPowered(run.world()));
  assert.equal(heartStopped(run.world()), false);
  assert.equal(run.world().campaign!.events.filter(event => event.id === 'water-power').length, 1);
  assert.equal(thing(run.world(), 'pens-harness').place, 'thud');
  assert.equal(itemOwner(run.world(), 'pens-harness'), 'thud');
  run.replay();
});

for (const readFirst of [false, true]) test(`consuming the ${readFirst ? 'read' : 'unread'} original record preserves only witnessed knowledge and never locks the short exit`, () => {
  const run = journey('archive-closed');
  if (readFirst) run.read(CAMPAIGN_RECORD);
  const previousKnowledge = structuredClone(run.world().campaign!.knowledge);
  run.step(p([e({ kind: 'craft', materials: [CAMPAIGN_RECORD], name: 'Folded record pad', text: 'An old cloth sheet folded into a soft pad.', traits: ['cloth', 'flexible', 'portable'], place: 'player' })]));
  assert.equal(run.world().things.some(item => item.id === CAMPAIGN_RECORD), false);
  assert.equal(campaignReadProposal(run.world(), CAMPAIGN_RECORD), null);
  assert.deepEqual(run.world().campaign!.knowledge, previousKnowledge);
  assert.equal(run.world().campaign!.knowledge.some(fact => fact.fact === 'thud-record'), readFirst);
  run.step(toll('witness', 'cheese', 'archive-door')); run.go(3);
  run.step(toll('echo', 'hammer', 'echo-door')); run.go(4);
  assert.ok(run.world().won);
  assert.ok(run.world().things.some(item => item.name === 'Folded record pad' && item.room === 'party'));
  run.replay();
});

test('all nine historical v1–v4 replay fingerprints remain exact and carry no campaign state', () => {
  for (const fixture of historical) {
    const world = restoreSave(fixture.save);
    assert.ok(world, fixture.name);
    assert.equal(createHash('sha256').update(JSON.stringify(world)).digest('hex'), fixture.worldHash, fixture.name);
    assert.equal(world.campaign, undefined);
    assert.ok(!world.things.some(item => item.id === CAMPAIGN_RECORD || item.id === CAMPAIGN_PLAN));
    assert.deepEqual(restoreSave(compactSave(fixture.save as Save)), world);
  }
});

test('contact-sheet fixtures cover all eleven rooms using restorable saved actions', () => {
  const rooms = new Set<number>();
  for (const checkpoint of CAMPAIGN_SCENE_CHECKPOINTS) {
    const save = campaignSceneSave(checkpoint), world = restoreSave(save)!;
    assert.ok(world, checkpoint);
    assert.equal(world.campaign?.version, 1);
    rooms.add(world.room);
    const mutatedCopy = campaignSceneSave(checkpoint);
    mutatedCopy.entries.length = 0;
    assert.deepEqual(campaignSceneSave(checkpoint), save, 'Callers cannot mutate cached fixtures.');
  }
  assert.deepEqual([...rooms].sort((a, b) => a - b), [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 11]);
  const powered = restoreSave(campaignSceneSave('works-powered'))!;
  assert.ok(powered.campaign!.events.some(event => event.id === 'water-power'));
  assert.ok(powered.attachments.some(link => link.target === 'works-pump' && link.material === 'works-timber'));
  assert.ok(powered.attachments.some(link => link.target === 'works-sluice' && link.material === 'works-spar'));
});
