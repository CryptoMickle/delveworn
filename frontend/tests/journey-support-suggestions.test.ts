import assert from 'node:assert/strict';
import test from 'node:test';
import { checkProposal, restoreSave, type Thing } from '../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD } from '../app/living-dungeon/journey/campaign-rules';
import { canMiloHold, holdProposal, suggestMiloHold } from '../app/living-dungeon/journey/milo-help';
import { planIntegratedSave } from './fixtures/plan-integrated';

const archive = () => restoreSave({ ...newCampaignSave(), entries: planIntegratedSave('archive-closed').entries })!;

test('an archive document is not advertised as gate support, while creative requests keep their existing rules', () => {
  const world = archive();
  const record = world.things.find(t => t.id === CAMPAIGN_RECORD)!;
  const before = JSON.stringify(world);
  assert.equal(canMiloHold(world, record), true);
  assert.equal(suggestMiloHold(world, record), false);
  assert.equal(checkProposal(world, holdProposal(record.id, 'archive-door')).ok, true);
  assert.equal(JSON.stringify(world), before);
});

test('context suggestions distinguish a loose cloth sheet from wood, cord and a proven crafted brace', () => {
  const world = archive();
  const record = world.things.find(t => t.id === CAMPAIGN_RECORD)!;
  const add = (id: string, tags: Thing['tags']) => {
    const item = { ...record, id, tags, name: id };
    world.things.push(item);
    return item;
  };
  const cloth = add('plain-fabric', ['cloth', 'flexible', 'portable']);
  const wood = add('wood-support', ['wooden', 'portable']);
  const cord = add('strong-cord', ['flexible', 'portable']);
  const harness = add('pens-harness', ['cloth', 'flexible', 'portable']);
  const brace = add('crafted-brace', ['cloth', 'flexible', 'portable']);
  world.living!.functions[brace.id] = ['brace'];
  assert.equal(suggestMiloHold(world, cloth), false);
  for (const item of [wood, cord, harness, brace]) assert.equal(suggestMiloHold(world, item), true, item.id);
  wood.tags.push('burning');
  assert.equal(suggestMiloHold(world, wood), false);
  world.attachments.push({ material: cord.id, target: 'archive-door', mode: 'brace' });
  assert.equal(suggestMiloHold(world, cord), false);
  assert.equal(suggestMiloHold(world, harness), false, 'fixed support already holds the gate');
});

test('an absent or chained helper never receives a suggested support job', () => {
  const world = archive();
  const boards = world.things.find(t => t.id === 'archive-boards')!;
  assert.ok(boards);
  assert.equal(suggestMiloHold(world, boards), true);
  const milo = world.things.find(t => t.id === 'milo')!;
  milo.tags.push('bound');
  assert.equal(suggestMiloHold(world, boards), false);
  milo.tags = milo.tags.filter(t => t !== 'bound');
  milo.room = 1;
  assert.equal(suggestMiloHold(world, boards), false);
});
