import { providerInputText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { aiContext, checkProposal, departureProposal, here, resolve, restoreSave, type Save } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, roomConnections } from '../app/living-dungeon/journey/side-trip';
import { adoptDiscoverySave, discoveryActionProposal, discoveryReadProposal, discoveryContext, discoveryKnowledge } from '../app/living-dungeon/journey/discovery-rules';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { vitality } from '../app/living-dungeon/journey/combat';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { floorDistance, walkRoute } from '../app/living-dungeon/journey/navigation';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { wireFields, expandProviderProposal } from '../app/living-dungeon/journey/provider-wire';
import { effect as e, proposal as p } from './fixtures/journey';
import { discoveryJourney, discoverySceneSave, type DiscoveryCheckpoint } from './fixtures/discovery';

const thing = (world: NonNullable<ReturnType<typeof restoreSave>>, id: string) => world.things.find(item => item.id === id)!;
const legacy: Save = { version: 16, scenario: 'journey-heart-v1', legacyEntries: 0, contactEntries: 0, materialEntries: 0, helperEntries: 0, reportEntries: 0, soundEntries: 0, spacingEntries: 0, runId: 'discovery-legacy-baseline', entries: [], echoReserveVersion: 1, campaignVersion: 1 };

// These are controlled scenario checks, not real player enjoyment evidence.
// Provider tests below inject fake credentials and a local fetch implementation.
test('new campaigns can discover optional routes while every old unmarked world restores exactly', () => {
  const old = restoreSave(legacy)!;
  assert.equal(createHash('sha256').update(JSON.stringify(old)).digest('hex'), '292c89480a98acd5dd7d6249c8d9b5e084399a0b31ce9f5453862cdd912ab588');
  assert.equal(old.things.length, 71); assert.deepEqual(roomConnections(old).map(route => route.destination), [1]);
  assert.equal(old.discovery, undefined);
  const save = newCampaignSave(), fresh = restoreSave(save)!;
  assert.equal(save.discoveryVersion, 1); assert.equal(save.discoveryEntries ?? 0, 0); assert.ok(fresh.discovery);
  assert.ok(roomConnections(fresh).some(route => route.destination === 12));
  assert.equal(checkProposal(old, departureProposal(old, 12)).ok, false);
  assert.equal(restoreSave({ ...legacy, discoveryVersion: 2, discoveryEntries: 0 }), null);
  assert.equal(restoreSave({ ...legacy, discoveryVersion: 1, discoveryEntries: -1 }), null);
  assert.equal(restoreSave({ ...legacy, discoveryVersion: 1, discoveryEntries: 1 }), null);
  assert.equal(restoreSave({ ...legacy, discoveryEntries: 0 }), null);
});

test('explicit discovery adoption is a replay boundary and does not edit earlier turns or inventory', () => {
  const historical: Save = { ...legacy, entries: [{ proposal: p([e({ kind: 'reflect', target: 'player', text: 'I have not explored the stairs yet.' })]), roll: 0 }] };
  const before = JSON.stringify(historical), old = restoreSave(historical)!;
  const adopted = adoptDiscoverySave(historical), after = restoreSave(adopted)!;
  assert.equal(JSON.stringify(historical), before); assert.ok(after.discovery);
  assert.equal(adopted.discoveryEntries, historical.entries.length);
  for (const key of ['turn', 'room', 'won', 'agreements', 'combat', 'opening', 'campaign'] as const) assert.deepEqual(after[key], old[key], key);
  for (const item of old.things) assert.deepEqual(thing(after, item.id), item, item.id);
  assert.deepEqual(restoreSave(JSON.parse(before)), old);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(adopted))), after);
});

test('stairs do not silently free or teleport Milo; returning can reunite the party after a real rescue', () => {
  const run = discoveryJourney(), initial = run.world(), originalGate = [...thing(initial, 'door').tags];
  run.go(12);
  assert.equal(run.world().room, 12); assert.equal(thing(run.world(), 'milo').room, 0);
  assert.ok(thing(run.world(), 'milo').tags.includes('bound')); assert.equal(run.world().miloWaiting?.room, 0);
  assert.ok(!here(run.world()).some(item => item.id === 'milo'));
  assert.equal(checkProposal(run.world(), p([e({ kind: 'say', target: 'milo', text: 'Come here.' })])).ok, false);
  assert.deepEqual(thing(run.world(), 'door').tags, originalGate);
  run.read('password-plaque'); run.act('password-chest', 'password', 'dawn'); run.take('undercroft-hammer'); run.go(0);
  assert.ok(here(run.world()).some(item => item.id === 'milo')); assert.ok(thing(run.world(), 'milo').tags.includes('bound'));
  run.step(p([e({ kind: 'unshackle', target: 'milo', materials: ['undercroft-hammer'] })], { risk: 'bold' }));
  run.step(companyProposal('follow')); run.go(12);
  assert.equal(thing(run.world(), 'milo').room, 'party'); assert.ok(!run.world().miloWaiting);
  assert.ok(here(run.world()).some(item => item.id === 'milo'));
});

test('a freed Milo and the real item he carries wait in the Undercroft while the player explores alone', () => {
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.go(0);
  run.step(p([e({ kind: 'unshackle', target: 'milo', materials: ['undercroft-hammer'] })], { risk: 'bold' }));
  run.step(companyProposal('follow')); run.go(12);
  run.step(p([e({ kind: 'move', target: 'undercroft-hammer', place: 'milo' })]));
  run.step(p([e({ kind: 'help', target: 'milo', name: 'wait-here' })]));
  run.go(0);
  assert.equal(run.world().miloWaiting?.room, 12);
  assert.equal(thing(run.world(), 'milo').room, 12); assert.equal(thing(run.world(), 'undercroft-hammer').room, 12);
  assert.ok(!here(run.world()).some(item => item.id === 'milo' || item.id === 'undercroft-hammer'));
  assert.equal(checkProposal(run.world(), p([e({ kind: 'move', target: 'undercroft-hammer', place: 'player' })])).ok, false);
  run.go(12); run.step(companyProposal('follow'));
  assert.equal(run.world().miloWaiting, undefined);
  assert.equal(thing(run.world(), 'milo').room, 'party'); assert.equal(thing(run.world(), 'undercroft-hammer').room, 'party');
  assert.equal(thing(run.world(), 'undercroft-hammer').place, 'milo');
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('actual correct guesses work, wrong passwords and fake open tags cannot create treasure', () => {
  const run = discoveryJourney(discoverySceneSave('undercroft')), before = run.world(), raw = JSON.stringify(before);
  const guessed = discoveryActionProposal(before, 'password-chest', 'password', 'dawn');
  assert.equal(checkProposal(before, guessed).ok, true, 'A player who independently guesses the actual answer may try it.');
  assert.ok(thing(resolve(before, guessed, 0).world, 'password-chest').tags.includes('open'));
  assert.ok(!before.discovery?.known.includes('password-plaque'), 'A correct guess is not a fabricated reading event.');
  assert.equal(checkProposal(before, p([e({ kind: 'tag', target: 'password-chest', tag: 'open', enabled: true })])).ok, false);
  assert.ok(!before.things.some(item => item.id === 'dawn-medallion'));
  assert.equal(JSON.stringify(before), raw, 'Validation must be read only.');
  run.read('password-plaque');
  const wrong = discoveryActionProposal(run.world(), 'password-chest', 'password', 'midnight');
  const failed = resolve(run.world(), wrong, 0).world;
  assert.ok(!thing(failed, 'password-chest').tags.includes('open'));
  assert.ok(!failed.things.some(item => item.id === 'dawn-medallion'));
  run.act('password-chest', 'password', 'dawn');
  assert.ok(thing(run.world(), 'password-chest').tags.includes('open'));
  for (const id of ['undercroft-hammer', 'undercroft-line', 'dawn-medallion']) assert.equal(run.world().things.filter(item => item.id === id).length, 1, id);
  const opened = JSON.stringify(run.world());
  const repeated = discoveryActionProposal(run.world(), 'password-chest', 'password', 'dawn');
  assert.equal(checkProposal(run.world(), repeated).ok, false);
  assert.throws(() => resolve(run.world(), repeated, 0), /already open/);
  assert.equal(run.world().things.filter(item => ['undercroft-hammer', 'undercroft-line', 'dawn-medallion'].includes(item.id)).length, 3);
  assert.equal(JSON.stringify(run.world()), opened);
});

test('wall escape needs an actual carried tool and descent; missing tools or a distant room cannot bypass it', () => {
  const fresh = restoreSave(newCampaignSave())!;
  assert.equal(checkProposal(fresh, discoveryActionProposal(fresh, 'discovery-wall', 'break', '', ['hammer'])).ok, false, 'Kevin still holds his hammer in another room.');
  assert.equal(checkProposal(fresh, departureProposal(fresh, 13)).ok, false);
  assert.equal(checkProposal(fresh, departureProposal(fresh, 15)).ok, false);
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  const plan = discoveryActionProposal(run.world(), 'discovery-wall', 'break', '', ['undercroft-hammer']);
  const failed = resolve(run.world(), plan, 99).world;
  assert.ok(!thing(failed, 'discovery-wall').tags.includes('broken'));
  run.act('discovery-wall', 'break', '', ['undercroft-hammer']);
  assert.equal(checkProposal(run.world(), departureProposal(run.world(), 13)).ok, false, 'An opening is not a safe descent by itself.');
  run.act('discovery-wall', 'descend', '', ['undercroft-line']); run.go(13);
  assert.equal(run.world().room, 13); assert.equal(run.world().discovery?.riverSide, 'ledge');
  assert.equal(thing(run.world(), 'undercroft-hammer').place, 'player');
  assert.equal(thing(run.world(), 'undercroft-line').room, 0);
  assert.ok(run.world().attachments.some(link => link.material === 'undercroft-line' && link.target === 'discovery-wall'));
  assert.equal(checkProposal(run.world(), p([e({ kind: 'move', target: 'undercroft-line', place: 'player' })])).ok, false, 'An anchored line in another room cannot be fetched remotely.');
});

test('a wall break, anchored descent and departure resolve in order and stop after a failed first step', () => {
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
  const before = run.world();
  const sequence = p([
    ...discoveryActionProposal(before, 'discovery-wall', 'break', '', ['undercroft-hammer']).effects,
    ...discoveryActionProposal(before, 'discovery-wall', 'descend', '', ['undercroft-line']).effects,
    e({ kind: 'travel', target: '13', place: 'entry' }),
  ], { risk: 'bold', understanding: 'Break the weak wall, secure my actual line and descend to the river.' });
  assert.ok(checkProposal(before, sequence).ok);
  const failed = resolve(before, sequence, 99);
  assert.equal(failed.success, false); assert.equal(failed.world.room, 0);
  assert.ok(!thing(failed.world, 'discovery-wall').tags.includes('broken'));
  assert.ok(!failed.world.attachments.some(link => link.material === 'undercroft-line'));
  run.step(sequence);
  assert.equal(run.world().room, 13); assert.equal(run.world().turn, before.turn + 3);
  assert.ok(run.world().attachments.some(link => link.material === 'undercroft-line' && link.target === 'discovery-wall'));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('river crossings have several grounded approaches and edible bait is finite', () => {
  for (const material of ['safari-rope', 'safari-boards']) {
    const run = discoveryJourney(discoverySceneSave('safari-ledge'));
    assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'safari-wildebeest', 'ride')).ok, false, 'The animal is on the far dry bank and has not agreed to carry the player.');
    run.take(material); run.act('safari-river', 'cross', '', [material]);
    assert.equal(run.world().discovery?.riverSide, 'bank');
    assert.ok(run.world().attachments.some(link => link.material === material && link.target === 'safari-river'), 'A real support stays secured at the crossing.');
    assert.equal(thing(run.world(), material).room, 13);
    assert.equal(checkProposal(run.world(), p([e({ kind: 'move', target: material, place: 'player' })])).ok, false, 'An attached crossing support cannot also be used as a loose item.');
    assert.equal(checkProposal(run.world(), departureProposal(run.world(), 0)).ok, false, 'The return ledge is across the actual river.');
    run.act('safari-river', 'return'); run.go(0);
    assert.equal(run.world().room, 0);
  }
  const baited = discoveryJourney(discoverySceneSave('safari-ledge'));
  baited.take('safari-bait'); baited.act('safari-crocodile', 'distract', '', ['safari-bait']);
  assert.equal(baited.world().discovery?.crocodilesDistracted, true);
  baited.act('safari-river', 'cross');
  assert.equal(baited.world().discovery?.riverSide, 'bank');
  assert.equal(checkProposal(baited.world(), discoveryActionProposal(baited.world(), 'safari-wildebeest', 'settle', '', ['safari-bait'])).ok, false, 'The bait already fed to crocodiles cannot feed the wildebeest again.');
});

test('detaching a real descent or mouth line closes both directions until an actual new approach restores it', () => {
  for (const mouth of [false, true]) {
    const run = discoveryJourney(discoverySceneSave('chest-open'));
    run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0);
    const target = mouth ? 'discovery-face' : 'discovery-wall', destination = mouth ? 14 : 13, returnFixture = mouth ? 'face-return' : 'safari-return';
    if (mouth) run.read(target); else run.act(target, 'break', '', ['undercroft-hammer']);
    run.act(target, mouth ? 'climb' : 'descend', '', ['undercroft-line']); run.go(destination); run.go(0);
    run.step(p([e({ kind: 'detach', target: 'undercroft-line' })]));
    assert.equal(thing(run.world(), 'undercroft-line').place, 'player');
    assert.ok(!thing(run.world(), target).tags.includes('open')); assert.ok(!thing(run.world(), returnFixture).tags.includes('open'));
    assert.equal(checkProposal(run.world(), departureProposal(run.world(), destination)).ok, false);
    run.act(target, mouth ? 'climb' : 'descend', '', ['undercroft-line']); run.go(destination); run.go(0);
    run.step(p([e({ kind: 'detach', target: 'undercroft-line' })]));
    run.act(target, mouth ? 'open' : 'drop', '', mouth ? ['undercroft-hammer'] : []);
    run.go(destination); run.go(0);
    assert.ok(!run.world().attachments.some(link => link.material === 'undercroft-line'));
    assert.equal(mouth ? run.world().discovery?.mouthNeedsLine : run.world().discovery?.wallNeedsLine, false);
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
  }
});

test('a loose line is gathered before climbing and the player actually finishes beside the stone mouth', () => {
  const run = discoveryJourney(); run.read('discovery-face');
  const before = run.world(), source = roomLayout(before).pointFor('rope'), mouth = roomLayout(before).pointFor('discovery-face');
  assert.notEqual(thing(before, 'rope').place, 'player');
  const out = run.act('discovery-face', 'climb', '', ['rope']);
  const motions = out.approaches ?? out.segments?.flatMap(segment => segment.result.approaches ?? []) ?? [];
  assert.ok(motions.some(motion => floorDistance(motion.focus, source) < .1), 'The real loose line is approached first.');
  assert.ok(floorDistance(motions.at(-1)!.focus, mouth) < .1);
  assert.ok(floorDistance(roomLayout(run.world()).pointFor('player'), mouth) <= 11.1);
  assert.ok(run.world().attachments.some(link => link.material === 'rope' && link.target === 'discovery-face'));
  assert.equal(thing(run.world(), 'rope').room, 0); assert.notEqual(thing(run.world(), 'rope').place, 'player');
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('a lost top-side anchor cannot silently pass the party but a real carried spare line restores a climb from below', () => {
  for (const mouth of [false, true]) {
    const run = discoveryJourney(discoverySceneSave('chest-open'));
    run.take('undercroft-hammer'); run.take('undercroft-line'); run.go(0); run.take('rope');
    const target = mouth ? 'discovery-face' : 'discovery-wall', destination = mouth ? 14 : 13, bottom = mouth ? 'face-return' : 'safari-return';
    if (mouth) run.read(target); else run.act(target, 'break', '', ['undercroft-hammer']);
    run.act(target, mouth ? 'climb' : 'descend', '', ['undercroft-line']); run.go(destination);
    // Explicit environmental fault injection tests recovery without claiming a invented saved event.
    const lostAnchor = structuredClone(run.world()); thing(lostAnchor, 'undercroft-line').tags.push('broken');
    const noticed = resolve(lostAnchor, p([e({ kind: 'say', target: 'player', text: 'The safety line has failed; I need another way back.' })]), 0).world;
    assert.equal(checkProposal(noticed, departureProposal(noticed, 0)).ok, false);
    const unsupportedClimb = discoveryActionProposal(noticed, bottom, 'climb');
    assert.equal(checkProposal(noticed, unsupportedClimb).ok, !mouth, 'Only the authored short river ledge permits a genuine no-line scramble.');
    if (!mouth) {
      assert.equal(unsupportedClimb.risk, 'bold');
      assert.equal(checkProposal(noticed, { ...unsupportedClimb, risk: 'safe' }).ok, false);
      assert.ok(checkProposal(noticed, unsupportedClimb).chance < 100);
    }
    const climb = discoveryActionProposal(noticed, bottom, 'climb', '', ['rope']); assert.ok(checkProposal(noticed, climb).ok);
    const restored = resolve(noticed, climb, 0).world;
    assert.ok(restored.attachments.some(link => link.material === 'rope' && link.target === bottom));
    assert.equal(thing(restored, 'rope').room, destination); assert.notEqual(thing(restored, 'rope').place, 'player');
    assert.ok(checkProposal(restored, departureProposal(restored, 0)).ok);
    assert.equal(resolve(restored, departureProposal(restored, 0), 0).world.room, 0);
    assert.deepEqual(resolve(JSON.parse(JSON.stringify(noticed)), climb, 0).world, restored);
  }
});

test('a detached crossing line can be recovered on either real bank and reused without inventing a crossing', () => {
  for (const side of ['bank', 'ledge'] as const) {
    const run = discoveryJourney(discoverySceneSave('safari-bank'));
    if (side === 'ledge') run.act('safari-river', 'return');
    run.step(p([e({ kind: 'detach', target: 'safari-rope' })]));
    assert.equal(run.world().discovery?.riverSide, side);
    assert.equal(thing(run.world(), 'safari-rope').room, 'party'); assert.equal(thing(run.world(), 'safari-rope').place, 'player');
    assert.equal(run.world().attachments.filter(link => link.target === 'safari-river').length, 0);
    const feet = roomLayout(run.world()).pointFor('player'); assert.ok(side === 'bank' ? feet.left >= 69 : feet.left <= 39);
    if (side === 'bank') run.act('safari-river', 'return');
    assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'safari-river', 'cross')).ok, false);
    run.act('safari-river', 'cross', '', ['safari-rope']);
    assert.equal(run.world().discovery?.riverSide, 'bank');
    assert.equal(run.world().attachments.filter(link => link.target === 'safari-river').length, 1);
    assert.equal(run.world().things.filter(item => item.id === 'safari-rope').length, 1);
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
  }
});

test('a real projectile can strike crocodiles across water, and a miss releases the same finite object', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge')), before = run.world();
  const attack = p([e({ kind: 'throw', target: 'safari-crocodile', materials: ['undercroft-hammer'] })], { risk: 'uncertain' });
  assert.ok(checkProposal(before, attack).ok, 'The river blocks walking, but does not erase a clear throwing line.');
  const health = vitality(before, 'safari-crocodile').health;
  const missed = resolve(before, attack, 99);
  assert.equal(missed.success, false); assert.equal(vitality(missed.world, 'safari-crocodile').health, health);
  assert.equal(thing(missed.world, 'undercroft-hammer').room, 13);
  assert.notEqual(thing(missed.world, 'undercroft-hammer').place, 'player');
  assert.ok(thing(missed.world, 'undercroft-hammer').position);
  run.step(attack);
  assert.equal(vitality(run.world(), 'safari-crocodile').health, health - 4);
  assert.notEqual(thing(run.world(), 'undercroft-hammer').place, 'player');
  assert.equal(run.world().things.filter(item => item.id === 'undercroft-hammer').length, 1);
  assert.equal(run.world().discovery?.riverSide, 'ledge');
  assert.equal(run.world().discovery?.crown, null); assert.equal(run.world().won, false);
  assert.equal(checkProposal(run.world(), attack).ok, false, 'The hammer in the water is no longer a remotely reusable satchel projectile.');
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('a secured river crossing is reusable on a later visit without respawning or spending its material again', () => {
  for (const material of ['safari-rope', 'safari-boards']) {
    const run = discoveryJourney(discoverySceneSave('safari-ledge'));
    run.take(material); run.act('safari-river', 'cross', '', [material]);
    const secured = structuredClone(thing(run.world(), material));
    const links = structuredClone(run.world().attachments.filter(link => link.target === 'safari-river'));
    run.act('safari-river', 'return'); run.go(0); run.go(13);
    const revisit = run.world(), cross = discoveryActionProposal(revisit, 'safari-river', 'cross');
    assert.equal(cross.risk, 'safe'); assert.ok(checkProposal(revisit, cross).ok);
    run.step(cross); assert.equal(run.world().discovery?.riverSide, 'bank');
    run.act('safari-river', 'return');
    assert.deepEqual(thing(run.world(), material), secured);
    assert.deepEqual(run.world().attachments.filter(link => link.target === 'safari-river'), links);
    assert.equal(run.world().things.filter(item => item.id === material).length, 1);
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
    // Deliberate fault injection: a stale attachment must not invent usable support.
    for (const fault of ['missing', 'broken', 'burning'] as const) {
      const unavailable = structuredClone(run.world());
      if (fault === 'missing') unavailable.things = unavailable.things.filter(item => item.id !== material);
      else thing(unavailable, material).tags.push(fault);
      assert.equal(checkProposal(unavailable, discoveryActionProposal(unavailable, 'safari-river', 'cross')).ok, false);
      unavailable.discovery!.riverSide = 'bank';
      const returnAttempt = discoveryActionProposal(unavailable, 'safari-river', 'return');
      assert.equal(returnAttempt.risk, 'uncertain');
      assert.ok(checkProposal(unavailable, returnAttempt).ok, 'A risky return remains possible without pretending the broken support is safe.');
    }
  }
});

test('riding moves both real actors together, then dismounting and remounting preserve the actual dry-bank route', () => {
  const run = discoveryJourney(discoverySceneSave('safari-ledge'));
  run.take('safari-rope'); run.take('safari-bait'); run.act('safari-river', 'cross', '', ['safari-rope']);
  run.act('safari-wildebeest', 'settle', '', ['safari-bait']);
  const start = roomLayout(run.world()), ridden = run.act('safari-wildebeest', 'ride');
  const approaches = ridden.approaches ?? ridden.segments?.flatMap(segment => segment.result.approaches ?? []) ?? [];
  const animalMotion = approaches.findIndex(motion => motion.actor === 'safari-wildebeest');
  assert.ok(animalMotion >= 0);
  const animal = approaches[animalMotion], rider = approaches[animalMotion + 1];
  assert.equal(rider.actor, 'player'); assert.deepEqual(rider.route, animal.route); assert.deepEqual(rider.focus, animal.focus);
  assert.ok(animal.route.length >= 2); assert.ok(animal.route.every(point => point.left >= 69));
  const mounted = roomLayout(run.world());
  assert.notDeepEqual(mounted.pointFor('safari-wildebeest'), start.pointFor('safari-wildebeest'));
  assert.notDeepEqual(mounted.pointFor('player'), start.pointFor('player'));
  assert.deepEqual(mounted.pointFor('player'), mounted.pointFor('safari-wildebeest'));
  assert.equal(walkRoute(run.world(), { left: 88, top: 80 }), null);
  const end = structuredClone(mounted.pointFor('safari-wildebeest'));
  run.act('safari-wildebeest', 'dismount');
  assert.equal(run.world().discovery?.riding, false);
  assert.deepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'), end);
  assert.notDeepEqual(roomLayout(run.world()).pointFor('player'), end);
  assert.ok(walkRoute(run.world(), { left: 88, top: 80 }));
  run.act('safari-wildebeest', 'ride');
  assert.notDeepEqual(roomLayout(run.world()).pointFor('safari-wildebeest'), end);
  assert.deepEqual(roomLayout(run.world()).pointFor('player'), roomLayout(run.world()).pointFor('safari-wildebeest'));
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('the face passage, hidden door and court have real return paths and a crown needs consent', () => {
  const run = discoveryJourney(discoverySceneSave('face-passage'));
  assert.equal(checkProposal(run.world(), departureProposal(run.world(), 15)).ok, false);
  assert.equal(checkProposal(run.world(), p([e({ kind: 'tag', target: 'hidden-court-door', tag: 'open', enabled: true })])).ok, false);
  run.read('face-inscription'); run.act('hidden-court-door', 'open'); run.go(15);
  assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'court-crown', 'claim', 'queen')).ok, false);
  assert.equal(checkProposal(run.world(), p([e({ kind: 'move', target: 'court-crown', place: 'player' })])).ok, false, 'A direct satchel transfer cannot invent permission.');
  run.read('court-charter');
  assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'court-crown', 'claim', 'queen')).ok, false, 'Reading the conditions is not royal consent.');
  run.act('court-charter', 'pledge', 'I will protect the guests and welcome travellers.'); run.act('court-crown', 'claim', 'queen');
  assert.equal(run.world().discovery?.crown, 'queen'); assert.equal(thing(run.world(), 'court-crown').place, 'player');
  run.go(14); run.go(0);
  assert.equal(run.world().room, 0); assert.equal(run.world().discovery?.crown, 'queen'); assert.equal(run.world().won, false);
  assert.ok(thing(run.world(), 'milo').tags.includes('bound'));
});

test('taking the actual crown can succeed or fail but possession alone never grants a royal title', () => {
  const run = discoveryJourney(discoverySceneSave('court')), before = run.world();
  const take = discoveryActionProposal(before, 'court-crown', 'take');
  assert.equal(take.risk, 'bold'); assert.ok(checkProposal(before, take).ok);
  const missed = resolve(before, take, 99);
  assert.equal(missed.success, false); assert.equal(thing(missed.world, 'court-crown').room, 15);
  assert.notEqual(thing(missed.world, 'court-crown').place, 'player'); assert.equal(missed.world.discovery?.crown, null);
  assert.ok(missed.world.combat?.engaged.some(id => ['court-king', 'court-queen'].includes(id)), 'A detected taking can provoke actual resistance even when it fails.');
  run.step(take);
  assert.equal(thing(run.world(), 'court-crown').place, 'player'); assert.equal(thing(run.world(), 'court-crown').room, 'party');
  assert.equal(run.world().discovery?.crown, null); assert.equal(run.world().discovery?.royalConsent, false); assert.equal(run.world().won, false);
  assert.ok(run.world().combat?.engaged.some(id => ['court-king', 'court-queen'].includes(id)));
  assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'court-crown', 'claim', 'queen')).ok, false);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('new human characters can receive an actual carried item rather than only describe a gift', () => {
  const cases = [{ holder: 'rune-keeper', checkpoint: 'chest-open' }, { holder: 'court-king', checkpoint: 'court' }, { holder: 'court-queen', checkpoint: 'court' }] as const;
  for (const { holder, checkpoint } of cases) {
    const run = discoveryJourney(discoverySceneSave(checkpoint));
    if (thing(run.world(), 'undercroft-hammer').place !== 'player') run.take('undercroft-hammer');
    const turn = run.world().turn;
    run.step(p([e({ kind: 'move', target: 'undercroft-hammer', place: holder })]));
    assert.equal(thing(run.world(), 'undercroft-hammer').place, holder);
    assert.equal(thing(run.world(), 'undercroft-hammer').room, run.world().room);
    assert.equal(run.world().turn, turn + 1);
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
  }
});

test('the Keeper can hand over and genuinely give his own hammer, while other rulers cannot invent ownership', () => {
  const run = discoveryJourney(discoverySceneSave('chest-open'));
  assert.equal(itemOwner(run.world(), 'undercroft-hammer'), 'rune-keeper');
  run.take('undercroft-hammer'); assert.equal(itemOwner(run.world(), 'undercroft-hammer'), 'rune-keeper', 'Possession alone is not a gift.');
  run.step(p([e({ kind: 'move', target: 'undercroft-hammer', place: 'rune-keeper' })]));
  const handover = p([e({ kind: 'agreement', target: 'rune-keeper', name: 'handover', materials: ['undercroft-hammer'] })], { risk: 'uncertain' });
  const refusal = resolve(run.world(), handover, 99);
  assert.equal(refusal.success, false); assert.equal(thing(refusal.world, 'undercroft-hammer').place, 'rune-keeper');
  assert.equal(itemOwner(refusal.world, 'undercroft-hammer'), 'rune-keeper');
  run.step(handover); assert.equal(thing(run.world(), 'undercroft-hammer').place, 'player');
  assert.equal(itemOwner(run.world(), 'undercroft-hammer'), 'rune-keeper');
  const gift = p([e({ kind: 'agreement', target: 'rune-keeper', name: 'gift', materials: ['undercroft-hammer'] })], { risk: 'uncertain' });
  const missedGift = resolve(run.world(), gift, 99);
  assert.equal(missedGift.success, false); assert.equal(itemOwner(missedGift.world, 'undercroft-hammer'), 'rune-keeper');
  run.step(gift); assert.equal(itemOwner(run.world(), 'undercroft-hammer'), 'player');
  assert.equal(run.world().living?.gifts?.['undercroft-hammer'].from, 'rune-keeper');
  assert.equal(checkProposal(run.world(), gift).ok, false, 'A real deed cannot be gifted from the old owner twice.');
  run.go(0); run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']); run.go(14);
  run.read('face-inscription'); run.act('hidden-court-door', 'open'); run.go(15);
  assert.equal(checkProposal(run.world(), p([e({ kind: 'agreement', target: 'court-king', name: 'gift', materials: ['undercroft-hammer'] })], { risk: 'uncertain' })).ok, false);
  run.step(p([e({ kind: 'promise', target: 'court-queen', name: 'no-fire' })], { risk: 'uncertain' }));
  const debt = run.world().living!.debts.find(debt => debt.person === 'court-queen' && debt.status === 'active')!;
  assert.ok(debt);
  run.step(p([e({ kind: 'agreement', target: 'court-queen', name: 'release', text: debt.id })], { risk: 'uncertain' }));
  assert.equal(run.world().living!.debts.find(record => record.id === debt.id)?.status, 'released');
  assert.equal(itemOwner(run.world(), 'undercroft-hammer'), 'player');
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(run.save()))), run.world());
});

test('all authored discovery checkpoints JSON replay and archive without duplicating finite rewards', () => {
  const checkpoints: DiscoveryCheckpoint[] = ['opening', 'undercroft', 'chest-open', 'safari-ledge', 'safari-bank', 'safari-riding', 'face-passage', 'court', 'queen'];
  for (const checkpoint of checkpoints) {
    let save = discoverySceneSave(checkpoint);
    const before = restoreSave(save)!;
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(save))), before, checkpoint);
    const reflection = p([e({ kind: 'reflect', target: 'player', text: 'Keep the places I actually found in mind.' })]);
    assert.ok(checkProposal(before, reflection).ok);
    save = { ...save, entries: [...save.entries, ...Array.from({ length: 50 }, () => ({ proposal: reflection, roll: 0 }))] };
    const full = restoreSave(save)!; assert.ok(full, checkpoint);
    assert.deepEqual(full.things, before.things); assert.deepEqual(full.discovery, before.discovery);
    const packed = compactSave(save);
    assert.ok(packed.archive, checkpoint); assert.deepEqual(restoreSave(packed), full, checkpoint);
    assert.equal(new Set(full.things.map(item => item.id)).size, full.things.length, checkpoint);
  }
});

test('AI context gives current connected possibilities without granting password knowledge through dialogue', () => {
  const run = discoveryJourney(discoverySceneSave('undercroft'));
  const before = aiContext(run.world());
  assert.ok(!run.world().discovery?.known.includes('password-plaque'));
  run.step(p([e({ kind: 'say', target: 'player', text: 'The password must be dawn.' })]));
  assert.ok(!run.world().discovery?.known.includes('password-plaque'));
  assert.equal(aiContext(run.world()).discoveryRules?.password, undefined);
  assert.ok(!thing(run.world(), 'password-chest').tags.includes('open'));
  assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'password-chest', 'password', 'dawn')).ok, true, 'The actual answer can still be attempted independently.');
  assert.deepEqual(aiContext(run.world()).connections, before.connections);
  const plan = discoveryReadProposal(run.world(), 'password-plaque'); assert.ok(plan);
  run.step(plan); assert.ok(run.world().discovery?.known.includes('password-plaque'));
  assert.equal(checkProposal(run.world(), discoveryActionProposal(run.world(), 'password-chest', 'password', 'dawn')).ok, true);
});


test('only genuinely read source texts enter AI memory, and all five stay known after travel and archive replay', () => {
  const run = discoveryJourney(), initial = discoveryContext(run.world())!;
  assert.deepEqual(initial.knowledge, []);
  run.go(12); run.read('password-plaque'); run.act('password-chest', 'password', 'dawn'); run.take('undercroft-hammer'); run.go(0);
  run.read('discovery-wall'); run.read('discovery-face'); run.act('discovery-face', 'open', '', ['undercroft-hammer']); run.go(14);
  run.read('face-inscription'); run.act('hidden-court-door', 'open'); run.go(15); run.read('court-charter');
  const known = discoveryContext(run.world())!.knowledge;
  assert.equal(known.length, 5);
  for (const fact of known) {
    assert.deepEqual(discoveryKnowledge(run.world(), fact.source), [fact.text]);
    assert.ok(!JSON.stringify(initial).includes(fact.text), 'An unread clue must not enter the model through literal source contents.');
  }
  run.go(14); run.go(0); run.go(12);
  assert.deepEqual(discoveryContext(run.world())!.knowledge, known);
  const save = run.save(), reflection = p([e({ kind: 'reflect', target: 'player', text: 'Remember only sources I really read.' })]);
  save.entries.push(...Array.from({ length: 50 }, () => ({ proposal: reflection, roll: 0 })));
  const archived = compactSave(save); assert.ok(archived.archive);
  assert.deepEqual(discoveryContext(restoreSave(JSON.parse(JSON.stringify(archived)))!)!.knowledge, known);
});

test('compact AI transport preserves a real password instead of dropping its meaningful words', async () => {
  const run = discoveryJourney(discoverySceneSave('undercroft')); run.read('password-plaque');
  const save = run.save(), expected = discoveryActionProposal(run.world(), 'password-chest', 'password', 'dawn');
  const compact = { ...expected, firstAction: 'Say dawn to the password chest and open it.', queuedActions: [], effects: expected.effects.map(effect => Object.fromEntries(['kind', ...wireFields[effect.kind]].map(field => [field, effect[field as keyof typeof effect]]))) };
  assert.equal(compact.effects[0].text, 'dawn', 'The compact schema must carry the actual entered password.');
  let calls = 0; journeyAiInternals.clearCache();
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', {
    method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' },
    body: JSON.stringify({ save, text: 'Say dawn to the password chest and open it.', requestId: 'discovery-compact-password', sequenceContinuation: false }),
  }), {
    env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only' }, authorize: async () => 'allowed',
    fetchImpl: async (_url, init) => {
      calls++; const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
      assert.ok(input.world.discoveryRules, 'The actual provider must receive discovery rules and current known facts.');
      return Response.json({ status: 'completed', output_text: JSON.stringify(compact) });
    },
  });
  const reply = await response.json();
  assert.equal(reply.source, 'ai', JSON.stringify(reply)); assert.equal(calls, 1);
  assert.equal(reply.proposal.effects[0].text, 'dawn');
  const result = resolve(run.world(), reply.proposal, 0);
  assert.equal(result.success, true); assert.ok(thing(result.world, 'password-chest').tags.includes('open'));
});


test('historical compact NPC operations retain their meaning while partial new operation shapes are rejected', () => {
  const old = p([e({ kind: 'operate', target: 'door', name: 'gary', tag: 'open', enabled: true })]);
  const oldWire = { ...old, effects: [{ kind: 'operate', target: 'door', name: 'gary', tag: 'open', enabled: true, materials: [] }] };
  assert.deepEqual(expandProviderProposal(oldWire, ['operate']), old);
  const modern = { ...oldWire, effects: [{ ...oldWire.effects[0], place: 'player', text: 'dawn' }] };
  assert.equal(expandProviderProposal(modern, ['operate'])?.effects[0].text, 'dawn');
  for (const partial of [{ ...oldWire.effects[0], place: 'player' }, { ...oldWire.effects[0], text: 'dawn' }, { ...modern.effects[0], invented: true }]) {
    assert.equal(expandProviderProposal({ ...oldWire, effects: [partial] }, ['operate']), null);
  }
});
