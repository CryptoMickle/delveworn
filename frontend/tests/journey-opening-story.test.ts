import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, restoreSave, travelProposal, type World } from '../app/living-dungeon/journey/engine';
import { newHeartSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { firstOpeningScene, openingHelp, openingInspection, openingMaterialChoice, openingReaction, openingRoomStory, openingSavedGoal, openingResume } from '../app/living-dungeon/journey/opening-story';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';
import { placementStep } from './fixtures/object-placement';

const fresh = () => restoreSave(newOpeningSave())!;
const thing = (world: World, id: string) => world.things.find(thing => thing.id === id)!;
function storesSave() {
  let save = newOpeningSave();
  for (const action of [loan, rescue]) save = placementStep(save, action);
  return placementStep(save, travelProposal(restoreSave(save)!, 1));
}

test('opening scene is optional, version scoped and not repeated after declining or returning', () => {
  const old = restoreSave(newHeartSave())!;
  assert.equal(firstOpeningScene(old), false);
  assert.equal(openingRoomStory(old), null);
  assert.deepEqual(openingInspection(old, 'milo'), []);
  const save = newOpeningSave(), world = restoreSave(save)!;
  assert.match(openingRoomStory(world)!, /The inspector\. Finally\. Please look disappointed\./);
  assert.match(openingRoomStory(world)!, /refuse the role/);
  const declined = placementStep(save, p([e({ target: 'milo', text: 'No inspector act. I will find another way.' })]));
  assert.equal(firstOpeningScene(restoreSave(declined)!), false);
  assert.doesNotMatch(openingRoomStory(restoreSave(declined)!)!, /inspector/i);
  const stores = storesSave(), returned = placementStep(stores, travelProposal(restoreSave(stores)!, 0));
  assert.equal(firstOpeningScene(restoreSave(returned)!), false);
  assert.doesNotMatch(openingRoomStory(restoreSave(returned)!)!, /inspector/i);
});

test('missing or defeated Milo gives no initiative, map quotation or offer of help', () => {
  for (const absent of ['away', 'home', 'defeated'] as const) {
    const world = fresh();
    if (absent === 'away') thing(world, 'milo').room = 1;
    if (absent === 'home') world.miloHome = { from: 0, turn: 0 } as World['miloHome'];
    if (absent === 'defeated') world.combat = { health: { milo: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
    assert.equal(firstOpeningScene(world), false, absent);
    assert.deepEqual(openingInspection(world, 'milo'), [], absent);
    assert.ok(!openingHelp(world)?.possibilities.some(line => line.startsWith('Milo can')), absent);
  }
});

test('the water clue has two local sources without pretending to know present machinery condition', () => {
  const world = fresh();
  assert.match(openingInspection(world, 'milo').join(' '), /does not know whether its supply is working/);
  assert.deepEqual(openingInspection(world, 'kevin'), []);
  const stores = restoreSave(storesSave())!;
  thing(stores, 'milo').room = 0;
  assert.deepEqual(openingInspection(stores, 'milo'), []);
  assert.match(openingInspection(stores, 'kevin').join(' '), /maintenance work/);
  assert.match(openingInspection(stores, 'kevin').join(' '), /present condition still needs checking/);
});

test('remarks follow real rescue and original construction, never dialogue claims or routine waiting', () => {
  const world = fresh();
  const claim = resolve(world, p([e({ text: 'Milo is free and the key has been returned.' })]), 0);
  assert.equal(openingReaction(world, claim), null);
  assert.equal(openingReaction(world, resolve(world, wait, 0)), null);
  const borrowed = resolve(world, loan, 0).world, freed = resolve(borrowed, rescue, 0);
  assert.match(openingReaction(borrowed, freed)!, /unchained/);
  const craft = resolve(world, p([e({ kind: 'craft', materials: ['planks', 'cloth'], name: 'My portable theatre', text: 'A wooden frame covered in cloth.', traits: ['wooden', 'cloth', 'portable', 'barrier'], place: 'player' })]), 0);
  assert.equal(craft.success, true);
  assert.match(openingReaction(world, craft)!, /My portable theatre/);
  assert.doesNotMatch(openingReaction(world, craft)!, /wanted|intended|trust/i);
});

test('material help describes a finite piece without ruling out another supply or creative substitute', () => {
  let world = restoreSave(storesSave())!;
  assert.match(openingMaterialChoice(world), /another material or another way/);
  world = resolve(world, p([e({ kind: 'move', target: 'hammer', place: 'player' })]), 0).world;
  const repaired = resolve(world, p([e({ kind: 'repair', target: 'stores-door', materials: ['stores-boards'] })]), 0);
  assert.equal(repaired.success, true);
  assert.match(openingMaterialChoice(repaired.world), /same boards cannot support something else at the same time/);
  assert.match(openingReaction(world, repaired)!, /boards.*stay here/i);
});

test('water clue payoff requires actual power, not the words in an outcome', () => {
  const before = fresh(), after = structuredClone(before);
  before.room = after.room = 6;
  after.turn = 1;
  assert.equal(openingReaction(before, { world: after, success: true, changes: ['Water power reaches the lift.'] }), null);
  thing(after, 'works-pump').tags = thing(after, 'works-pump').tags.filter(tag => tag !== 'broken');
  thing(after, 'works-sluice').tags.push('open');
  assert.match(openingReaction(before, { world: after, success: true, changes: [] })!, /Water power now reaches the old lift/);
});

test('resume uses recorded place and event; only an explicit saved player goal becomes a goal', () => {
  let save = storesSave();
  save = placementStep(save, p([e({ kind: 'remember', text: 'Tilly thinks I probably want to collect every object.' })]));
  const unchosen = readJourney(save)!;
  assert.equal(openingSavedGoal(unchosen.world), null);
  save = placementStep(save, p([e({ kind: 'remember', text: 'My goal: Get Milo out while sparing Gary.' })]));
  const replay = readJourney(save)!, resume = openingResume(replay.world, replay.memory);
  assert.equal(resume.place, 'Kevin’s Stores');
  assert.match(resume.event, /Kevin/);
  assert.equal(resume.goal, 'Get Milo out while sparing Gary.');
  assert.equal(replay.world.turn, unchosen.world.turn, 'saving a chosen goal spends no turn');
  const note = replay.world.living!.notes.find(note => note.text.startsWith('My goal:'))!;
  const cleared = resolve(replay.world, p([e({ kind: 'forget', target: note.id })]), 0).world;
  assert.equal(openingSavedGoal(cleared), null);
});
