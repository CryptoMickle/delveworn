import test from 'node:test';
import assert from 'node:assert/strict';
import { departureProposal, restoreSave, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newDeeperSave, newSideSave } from '../app/living-dungeon/journey/side-trip';
import { travelSelection } from '../app/living-dungeon/journey/travel-selection';
import { doorTravelSave } from './fixtures/door-travel';

const thing = (world: World, id: string) => world.things.find(item => item.id === id)!;

test('blocked Watch Room navigation returns the real obstruction without a proposed attempt or world mutation', () => {
  const save = newCampaignSave(), originalSave = JSON.stringify(save);
  const world = restoreSave(save)!, originalWorld = JSON.stringify(world);
  const selection = travelSelection(world, 1);
  assert.equal(selection.ok, false);
  if (selection.ok) assert.fail('A watched gate must not become a safe travel request.');
  assert.match(selection.reason, /watched gate|watcher|Milo/i);
  assert.equal('proposal' in selection, false);
  assert.equal(JSON.stringify(world), originalWorld);
  assert.equal(JSON.stringify(save), originalSave);
});

test('locked detours and flooded routes cannot spend a turn when selected', () => {
  const detour = restoreSave(newSideSave())!;
  const flooded = restoreSave(newDeeperSave())!;
  flooded.room = 6; thing(flooded, 'milo').tags = [];
  for (const [world, destination, reason] of [[detour, 5, /supply key/i], [flooded, 8, /Floodwater/i]] as const) {
    const before = JSON.stringify(world), selection = travelSelection(world, destination);
    assert.equal(selection.ok, false);
    if (selection.ok) assert.fail('The route is blocked.');
    assert.match(selection.reason, reason);
    assert.equal('proposal' in selection, false);
    assert.equal(JSON.stringify(world), before);
  }
});

test('available travel keeps the authoritative open-then-leave proposal and performs no work during selection', () => {
  const save = doorTravelSave(), world = restoreSave(save)!, before = JSON.stringify(world);
  const selection = travelSelection(world, 5);
  assert.equal(selection.ok, true);
  assert.deepEqual(selection.proposal, departureProposal(world, 5));
  assert.ok(selection.proposal.effects.some(effect => effect.kind === 'tag' && effect.tag === 'open'));
  assert.equal(selection.proposal.effects.at(-1)?.kind, 'travel');
  assert.equal(JSON.stringify(world), before);
  assert.equal(thing(world, 'supply-hatch').tags.includes('open'), false);
});
