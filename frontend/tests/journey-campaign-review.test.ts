import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProposal, resolve, restoreSave, walkingSave, type Proposal, type Save, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, campaignContext, campaignReadProposal } from '../app/living-dungeon/journey/campaign-rules';
import { actionBinding } from '../app/living-dungeon/journey/conversation';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { sealAuthority } from '../app/living-dungeon/journey/heart-rules';
import { campaignRoomStory } from '../app/living-dungeon/journey/campaign-story';
import { planIntegratedSave, type PlanCheckpoint } from './fixtures/plan-integrated';
import { effect as e, proposal as p, loan, rescue } from './fixtures/journey';

const item = (w: World, id: string) => w.things.find(t => t.id === id)!;
/** Replay the old fixture's actual action journal from a fresh opt-in start.
 * This is a controlled technical journey, never a new blind player sample. */
function campaignAt(checkpoint: PlanCheckpoint): Save {
  return { ...newCampaignSave(), runId: 'campaign-independent-review', entries: structuredClone(planIntegratedSave(checkpoint).entries) };
}
function append(save: Save, action: Proposal, roll = 0): Save {
  const before = restoreSave(save)!;
  const checked = checkProposal(before, action);
  assert.equal(checked.ok, true, checked.reason);
  const result = resolve(before, action, roll);
  assert.equal(result.success, true, result.changes.join(' '));
  const scene = stageRoomTurn(before, action, result).positions;
  const next = { ...save, entries: [...save.entries, { proposal: action, roll, scene }] };
  assert.ok(restoreSave(next));
  return next;
}

test('campaign preview and an uncommitted failed attempt never expose or consume a one-time reaction', () => {
  let save = newCampaignSave(); save.runId = 'campaign-review-preview';
  const initial = restoreSave(save)!, initialJson = JSON.stringify(initial);
  const failure = resolve(initial, loan, 99);
  assert.equal(failure.success, false);
  assert.deepEqual(failure.world.campaign!.knowledge, []);
  assert.deepEqual(failure.world.campaign!.events, []);
  assert.equal(JSON.stringify(initial), initialJson);
  assert.deepEqual(restoreSave(save), initial, 'discarding a result preserves the committed save');
  save = append(save, loan);
  const before = restoreSave(save)!, saved = JSON.stringify(save), snapshot = JSON.stringify(before);
  for (let i = 0; i < 3; i++) assert.equal(checkProposal(before, rescue).ok, true);
  assert.equal(JSON.stringify(before), snapshot);
  assert.equal(JSON.stringify(save), saved);
  assert.ok(!before.campaign!.events.some(event => event.id === 'milo-freed'));
  const result = resolve(before, rescue, 0);
  assert.equal(result.success, true);
  assert.equal(result.world.campaign!.events.filter(event => event.id === 'milo-freed').length, 1);
  assert.equal(JSON.stringify(before), snapshot);
});

test('a real construction can consume the unread source without granting its content or making a stale read valid', () => {
  let save = campaignAt('archive-closed');
  const before = restoreSave(save)!;
  const pendingRead = campaignReadProposal(before, CAMPAIGN_RECORD)!;
  assert.ok(pendingRead);
  save = append(save, p([e({ kind: 'move', target: CAMPAIGN_RECORD, place: 'player' })]));
  save = append(save, p([e({ kind: 'craft', materials: [CAMPAIGN_RECORD], name: 'Ledger scarf', text: 'Fold the actual cloth-backed sheet into a loose scarf.', traits: ['cloth', 'flexible', 'portable'], place: 'player' })]));
  const after = restoreSave(save)!;
  assert.ok(!after.things.some(t => t.id === CAMPAIGN_RECORD));
  assert.ok(after.things.some(t => t.name === 'Ledger scarf'));
  assert.ok(!after.campaign!.knowledge.some(k => k.fact === 'thud-record'));
  assert.ok(!after.campaign!.events.some(event => event.id === 'thud-record-read'));
  assert.ok(!campaignContext(after)!.sources.some(source => source.id === CAMPAIGN_RECORD));
  const snapshot = JSON.stringify(after);
  assert.equal(checkProposal(after, pendingRead).ok, false);
  assert.throws(() => resolve(after, pendingRead, 0), /source is not here, readable and intact/);
  assert.equal(JSON.stringify(after), snapshot);
  assert.deepEqual(readJourney(JSON.parse(JSON.stringify(save))), readJourney(save));
});

test('committed reading invalidates an in-flight action binding while harmless walking and archive packing do not', () => {
  const save = campaignAt('archive-closed'), oldBinding = actionBinding(save);
  const world = restoreSave(save)!;
  const action = campaignReadProposal(world, CAMPAIGN_RECORD)!;
  assert.ok(action);
  checkProposal(world, action);
  assert.equal(actionBinding(save), oldBinding, 'preview cannot invalidate a request');
  const read = append(save, action), after = restoreSave(read)!;
  assert.equal(after.turn, world.turn);
  assert.notEqual(actionBinding(read), oldBinding, 'free knowledge still changes the interpretation snapshot');
  const note = p([e({ kind: 'reflect', target: 'player', text: 'Consider the actual dated record.' })]);
  const long = { ...read, entries: [...read.entries, ...Array.from({ length: 52 }, () => ({ proposal: note, roll: 0 }))] };
  const packed = compactSave(long);
  assert.ok(packed.archive);
  assert.equal(actionBinding(packed), actionBinding(long));
  assert.deepEqual(readJourney(packed), readJourney(long));
  const walk = walkingSave(read, { left: 15, top: 86 });
  if (walk) assert.equal(actionBinding(walk), actionBinding(read));
});

test('same action journal under the campaign marker remains distinct from the original cache and never grants unread documents', () => {
  const marked = campaignAt('archive-closed');
  const ordinary = { ...marked }; delete ordinary.campaignVersion;
  assert.notEqual(actionBinding(marked), actionBinding(ordinary));
  const firstOld = readJourney(ordinary)!;
  const fresh = readJourney(marked)!;
  const secondOld = readJourney(ordinary)!;
  assert.equal(firstOld.world.campaign, undefined);
  assert.deepEqual(secondOld, firstOld);
  assert.equal(fresh.world.campaign?.version, 1);
  assert.equal(fresh.world.campaign!.knowledge.filter(k => k.fact === 'milo-promise').length, 1);
  assert.equal(fresh.world.campaign!.knowledge.some(k => k.fact === 'thud-record' || k.fact === 'lift-plan'), false);
  assert.deepEqual(marked.entries, ordinary.entries);
});

test('a fitted seal is not presented as active authority when the physical register or seal is damaged', () => {
  for (const damaged of ['office-register', 'control-seal']) {
    const world = restoreSave(newCampaignSave())!;
    world.room = 10;
    item(world, 'control-seal').room = 10;
    item(world, 'control-seal').place = 'table';
    world.attachments.push({ material: 'control-seal', target: 'office-register', mode: 'brace' });
    assert.equal(sealAuthority(world), true);
    assert.match(campaignRoomStory(world)!, /wire carries the order onward/);
    item(world, damaged).tags.push('broken');
    assert.equal(sealAuthority(world), false);
    assert.match(campaignRoomStory(world)!, /damage has left it unable to authorise/, damaged);
    assert.doesNotMatch(campaignRoomStory(world)!, /wire carries the order onward/, damaged);
  }
});
