import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { aiContext, checkProposal, resolve, restoreSave, travelProposal, type Save, type Proposal, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_RECORD, CAMPAIGN_PLAN, campaignReadable, campaignReadProposal } from '../app/living-dungeon/journey/campaign-rules';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { effect as e, proposal as p, loan, rescue, wait } from './fixtures/journey';

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const fresh = () => restoreSave(newCampaignSave())!;
const thing = (w: World, id: string) => w.things.find(t => t.id === id)!;
const read = (target: string) => p([e({ kind: 'read', target, place: 'player' })]);
const step = (save: Save, proposal: Proposal): Save => {
  const result = resolve(restoreSave(save)!, proposal, 0);
  assert.ok(result.success, result.changes.join(' '));
  return { ...save, entries: [...save.entries, { proposal, roll: 0 }] };
};
let archiveCache: Save | undefined;
function archiveSave() {
  if (archiveCache) return structuredClone(archiveCache);
  let save = newCampaignSave();
  for (const action of [loan, rescue]) save = step(save, action);
  save = step(save, travelProposal(restoreSave(save)!, 1));
  save = step(save, p([e({ kind: 'move', target: 'hammer', place: 'player' })]));
  save = step(save, p([e({ kind: 'repair', target: 'stores-door', materials: ['stores-boards'] })]));
  save = step(save, travelProposal(restoreSave(save)!, 2));
  archiveCache = save;
  return structuredClone(save);
}

test('only an explicit fresh campaign opts in; invalid flags, versions, origins and reserve combinations are rejected', () => {
  const save = newCampaignSave(), world = restoreSave(save)!;
  assert.deepEqual(world.campaign, { version: 1, knowledge: [], events: [] });
  assert.equal(world.things.filter(t => [CAMPAIGN_RECORD, CAMPAIGN_PLAN].includes(t.id)).length, 2);
  assert.equal(restoreSave(newOpeningSave())!.campaign, undefined);
  for (const marker of [undefined, null, 0, 2, '1', true]) assert.equal(restoreSave({ ...save, campaignVersion: marker }), null);
  for (const version of [1, 11, 13, 14, 15]) assert.equal(restoreSave({ ...save, version }), null);
  assert.equal(restoreSave({ ...save, origin: newOpeningSave() }), null);
  assert.equal(restoreSave({ ...save, campaignVersion: 1, campaign: { knowledge: ['forged'] } }), null);
  const noReserve = { ...save }; delete noReserve.echoReserveVersion;
  assert.equal(restoreSave(noReserve), null);
});

test('unmarked opening world and journal retain exact pre-campaign fingerprints', () => {
  const save = { ...newOpeningSave(), runId: 'campaign-legacy-baseline', entries: [loan, rescue].map(proposal => ({ proposal, roll: 0 })) };
  const replay = readJourney(save)!;
  assert.equal(hash(replay.world), '295d8ae3704e7ba8fa266382b696551fba381699f3f8d55d0f2235d9fc5e014d');
  assert.equal(hash(replay.memory), 'f154b26a181ba0e5851eecccf1047ba7412955482ae8c2750f4a2e6116f753f1');
  assert.ok(!replay.world.things.some(t => t.id === CAMPAIGN_RECORD || t.id === CAMPAIGN_PLAN));
  assert.equal(checkProposal(replay.world, read(CAMPAIGN_RECORD)).ok, false);
});

test('unseen sources and their contents are absent from opening AI context; room entry is not reading', () => {
  const world = fresh(), context = aiContext(world);
  assert.doesNotMatch(JSON.stringify(context), /archive-thud-record|lift-route-plan|shift 18|pen clerk/);
  assert.deepEqual(context.campaignRules!.known, []);
  assert.equal(campaignReadProposal(world, CAMPAIGN_RECORD), null);
  const archive = restoreSave(archiveSave())!;
  assert.ok(campaignReadable(archive, CAMPAIGN_RECORD));
  assert.ok(!archive.campaign!.knowledge.some(k => k.fact === 'thud-record'));
  assert.doesNotMatch(JSON.stringify(aiContext(archive)), /shift 18|entered by the pen clerk/);
});

test('reading records exact provenance without advancing time, reports, combat, fire or NPC agendas', () => {
  const world = restoreSave(archiveSave())!;
  world.reports.push({ id: 'pending-at-read', kind: 'construction', detail: 'A real pending construction report.', madeAt: world.turn - 1, dueAt: world.turn + 1, status: 'pending', physical: true });
  world.combat = { health: { player: 7 }, engaged: ['witness'], disarmed: [], surrendered: [], openingTurn: null };
  world.opening!.gary = { state: 'warned', warnedAt: world.turn - 1 };
  const original = structuredClone(world), action = campaignReadProposal(world, CAMPAIGN_RECORD)!;
  assert.ok(action);
  assert.ok(checkProposal(world, action).ok);
  assert.deepEqual(world, original, 'preview mutates no original state');
  const result = resolve(world, action, 99), learned = result.world.campaign!.knowledge.find(k => k.fact === 'thud-record')!;
  assert.equal(result.world.turn, original.turn);
  assert.equal(learned.source, CAMPAIGN_RECORD);
  assert.match(learned.text, /dated shift 18.*pen clerk/);
  assert.match(learned.text, /not a report of his condition now/);
  for (const key of ['reports', 'combat', 'courier', 'opening', 'echoReserve', 'things', 'memories'] as const) assert.deepEqual(result.world[key], original[key], key);
  assert.equal(result.world.campaign!.events.at(-1)!.speaker, undefined);
  assert.equal(result.changes.length, 1);
});

test('remote, destroyed, burning, occupied and unreadable sources cannot reveal information', () => {
  for (const mutate of [
    (w: World) => { thing(w, CAMPAIGN_RECORD).room = 7; },
    (w: World) => { w.things = w.things.filter(t => t.id !== CAMPAIGN_RECORD); },
    (w: World) => { thing(w, CAMPAIGN_RECORD).tags.push('broken'); },
    (w: World) => { thing(w, CAMPAIGN_RECORD).tags.push('burning'); },
    (w: World) => { w.attachments.push({ material: CAMPAIGN_RECORD, target: 'conduit', mode: 'muffle' }); },
    (w: World) => { for (const t of w.things) t.tags = t.tags.filter(tag => tag !== 'burning'); },
  ]) {
    const world = restoreSave(archiveSave())!; mutate(world);
    assert.equal(campaignReadProposal(world, CAMPAIGN_RECORD), null);
    assert.equal(checkProposal(world, read(CAMPAIGN_RECORD)).ok, false);
    assert.ok(!world.campaign!.knowledge.some(k => k.fact === 'thud-record'));
  }
});

test('canonical inspection cannot smuggle claims or a timed action; rereading cannot duplicate knowledge', () => {
  const world = restoreSave(archiveSave())!, action = campaignReadProposal(world, CAMPAIGN_RECORD)!;
  for (const proposal of [
    { ...action, risk: 'bold' as const },
    { ...action, effects: [{ ...action.effects[0], text: 'Thud is already home.' }] },
    { ...action, effects: [...action.effects, e({ kind: 'wait' })] },
    read('thud'),
  ]) assert.equal(checkProposal(world, proposal).ok, false);
  const after = resolve(world, action, 0).world;
  assert.equal(campaignReadProposal(after, CAMPAIGN_RECORD), null);
  assert.deepEqual(resolve(after, action, 0).world.campaign, after.campaign);
  const claim = resolve(world, p([e({ kind: 'reflect', target: 'player', text: 'I read the custody record and Thud is home.' })]), 0).world;
  assert.ok(!claim.campaign!.knowledge.some(k => k.fact === 'thud-record'));
});

test('the carried original can be read elsewhere; a document read never starts the Milo conversation', () => {
  const world = restoreSave(archiveSave())!;
  world.room = 1;
  thing(world, CAMPAIGN_RECORD).room = 'party'; thing(world, CAMPAIGN_RECORD).place = 'player';
  world.campaign!.knowledge = []; world.campaign!.events = [];
  const after = resolve(world, read(CAMPAIGN_RECORD), 0).world;
  assert.equal(after.campaign!.knowledge.length, 1);
  assert.equal(after.campaign!.knowledge[0].room, 1);
  assert.equal(after.campaign!.knowledge[0].source, CAMPAIGN_RECORD);
  assert.deepEqual(after.campaign!.events.map(event => event.id), ['thud-record-read']);
  assert.equal(after.turn, world.turn);
});

test('Milo’s revelation requires a local living free speaker and does not create player debt', () => {
  const archive = restoreSave(archiveSave())!;
  const fact = archive.campaign!.knowledge.find(k => k.fact === 'milo-promise')!;
  assert.equal(fact.source, 'milo'); assert.equal(fact.room, 1);
  assert.equal(archive.campaign!.events.filter(event => event.id === 'milo-promise').length, 1);
  for (const absent of ['away', 'home', 'defeated', 'bound'] as const) {
    const world = structuredClone(archive); world.room = 1; world.campaign!.knowledge = []; world.campaign!.events = [];
    if (absent === 'away') thing(world, 'milo').room = 0;
    if (absent === 'home') world.miloHome = { from: 3, turn: 1 };
    if (absent === 'defeated') world.combat = { health: { milo: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
    if (absent === 'bound') thing(world, 'milo').tags.push('bound');
    if (absent === 'defeated') {
      assert.equal(checkProposal(world, wait).ok, false, 'A defeated journey cannot create a later conversation.');
      assert.deepEqual(world.campaign!.knowledge, []);
      continue;
    }
    const result = resolve(world, wait, 0);
    assert.ok(!result.world.campaign!.knowledge.some(k => k.fact === 'milo-promise'), absent);
    assert.ok(!result.world.campaign!.events.some(event => event.speaker === 'milo'), absent);
    assert.deepEqual(result.world.agreements, world.agreements);
    assert.deepEqual(result.world.living!.debts, world.living!.debts);
  }
});

test('read events and authored revelations survive JSON reload and real journal compaction exactly', () => {
  let save = archiveSave(); save = step(save, campaignReadProposal(restoreSave(save)!, CAMPAIGN_RECORD)!);
  const note = p([e({ kind: 'reflect', target: 'player', text: 'Consider my next move without changing anything.' })]);
  const expanded = { ...save, entries: [...save.entries, ...Array.from({ length: 52 }, () => ({ proposal: note, roll: 0 }))] };
  const packed = compactSave(expanded);
  assert.ok(packed.archive);
  assert.equal(packed.campaignVersion, 1);
  assert.deepEqual(readJourney(JSON.parse(JSON.stringify(packed))), readJourney(expanded));
  const memory = readJourney(packed)!.memory;
  assert.ok(memory.events.some(event => event.key === 'campaign:thud-record-read' && event.subjects.includes(CAMPAIGN_RECORD) && event.kind === 'interaction'));
  assert.ok(memory.words.some(words => words.speaker === 'milo' && /I told Thud/.test(words.text)));
  assert.ok(!memory.events.some(event => event.kind === 'promise' && /Thud/.test(event.text)), 'Hearing Milo never creates a player promise.');
  const replay = restoreSave(packed)!;
  assert.equal(replay.campaign!.knowledge.filter(k => k.fact === 'thud-record').length, 1);
  assert.equal(replay.campaign!.events.filter(event => event.id === 'milo-promise').length, 1);
});

test('the Lift source gives a control diagram, not completed operations, rescues or remote knowledge', () => {
  const world = fresh(); world.room = 8; world.visited.push(8);
  const action = campaignReadProposal(world, CAMPAIGN_PLAN)!;
  assert.ok(action);
  const result = resolve(world, action, 0);
  assert.equal(result.world.campaign!.knowledge[0].source, CAMPAIGN_PLAN);
  assert.match(result.changes[0], /governor is a separate control/);
  assert.equal(result.world.thudHome, undefined);
  assert.deepEqual(result.world.things, world.things);
  assert.equal(result.world.campaign!.events[0].speaker, undefined);
});
