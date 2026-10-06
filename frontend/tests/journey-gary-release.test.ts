import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { aiContext, checkProposal, resolve, restoreSave, type Save, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { campaignArrival } from '../app/living-dungeon/journey/campaign-arrival';
import { garyReleaseAvailable, GARY_RELEASE_REFUSAL } from '../app/living-dungeon/journey/npc-unshackle';
import { requestedOperatorIssue } from '../app/living-dungeon/journey/npc-operation';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { roomLayout } from '../app/living-dungeon/journey/scene-layout';
import { floorDistance } from '../app/living-dungeon/journey/navigation';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { handleJourney, journeyAiInternals, hasUnsupportedCampaignServicePromise } from '../app/living-dungeon/journey/ai.server';
import { effect as e, proposal as p } from './fixtures/journey';

const release = e({ kind: 'operate', target: 'milo', name: 'gary', tag: 'bound', enabled: false, materials: ['key'] });
const action = p([release, e({ target: 'gary', text: 'There. I unlocked his chain, and the key stays with me.' })], { risk: 'uncertain', understanding: 'Ask Gary to unlock Milo while keeping his key.' });
const initial = () => restoreSave(newCampaignSave())!;
const thing = (world: World, id: string) => world.things.find(t => t.id === id)!;
const point = (world: World, id: string) => roomLayout(world).pointFor(id);

test('Gary actually unlocks Milo with his held key, without lending it or granting broader permission', () => {
  const world = initial(), original = JSON.stringify(world);
  assert.equal(garyReleaseAvailable(world), true);
  assert.ok(checkProposal(world, action).ok);
  const result = resolve(world, action, 0);
  assert.equal(result.success, true, result.changes.join(' '));
  assert.equal(result.world.turn, world.turn + 1);
  assert.ok(!thing(result.world, 'milo').tags.includes('bound'));
  assert.deepEqual(thing(result.world, 'key'), thing(world, 'key'));
  assert.equal(result.world.garyPermission, false);
  assert.deepEqual(result.world.agreements, world.agreements);
  assert.deepEqual(result.world.living?.gifts, world.living?.gifts);
  assert.ok(!thing(result.world, 'gary').tags.includes('friendly'));
  assert.ok(!thing(result.world, 'door').tags.includes('open'));
  assert.deepEqual(point(result.world, 'player'), point(world, 'player'));
  assert.notDeepEqual(point(result.world, 'gary'), point(world, 'gary'));
  assert.ok(floorDistance(point(result.world, 'gary'), point(result.world, 'milo')) <= 12.1);
  assert.ok(result.changes.some(line => line.startsWith('Gary unlocks')));
  assert.equal(JSON.stringify(world), original);
});

test('Gary moves before the chain opens; the player stays put and the reply follows the visible result', () => {
  const world = initial(), result = resolve(world, action, 0), stage = stageRoomTurn(world, action, result);
  const approach = stage.beats.findIndex(b => b.kind === 'approach' && b.target === 'gary');
  const free = stage.beats.findIndex(b => b.kind === 'free' && b.target === 'milo');
  const speech = stage.beats.findIndex(b => b.kind === 'speech' && b.target === 'gary');
  assert.ok(approach >= 0 && free > approach && speech > free);
  assert.ok(!stage.beats.some(b => b.kind === 'approach' && b.target === 'player'));
  assert.match(stage.beats[free].text, /Gary unlocks Milo.*Iron key/);
  assert.deepEqual(stage.beats[free].condition, { tag: 'bound', enabled: false });
  assert.ok(thing(stage.beats[approach].frame!, 'milo').tags.includes('bound'));
  assert.ok(!thing(stage.beats[free].frame!, 'milo').tags.includes('bound'));
  for (const beat of stage.beats) if (beat.frame) assert.equal(thing(beat.frame, 'key').place, 'gary');
});

test('before actual consent the service may be refused, with no release, key transfer or invented success speech', () => {
  const world = initial();
  assert.equal(checkProposal(world, { ...action, risk: 'safe' }).ok, false);
  thing(world, 'gary').tags.push('friendly');
  assert.equal(checkProposal(world, { ...action, risk: 'safe' }).ok, false, 'attitude does not grant every service');
  const result = resolve(world, action, 99);
  assert.equal(result.success, false);
  assert.equal(result.world.turn, world.turn + 1);
  assert.ok(result.changes.includes(GARY_RELEASE_REFUSAL));
  assert.deepEqual(thing(result.world, 'key'), thing(world, 'key'));
  assert.ok(thing(result.world, 'milo').tags.includes('bound'));
  assert.deepEqual(point(result.world, 'player'), point(world, 'player'));
  assert.deepEqual(point(result.world, 'gary'), point(world, 'gary'));
  const stage = stageRoomTurn(world, action, result);
  assert.ok(!stage.beats.some(b => b.kind === 'free' || b.kind === 'approach' || b.kind === 'speech' && b.target === 'gary'));
  assert.ok(stage.beats.some(b => b.kind === 'miss' && b.text === GARY_RELEASE_REFUSAL));
});

test('existing release permission is sufficient and is not charged with a new persuasion risk', () => {
  const world = initial(); world.garyPermission = true;
  assert.ok(checkProposal(world, { ...action, risk: 'safe' }).ok);
  assert.equal(resolve(world, { ...action, risk: 'safe' }, 99).success, true);
  assert.equal(resolve(world, action, 99).success, true, 'existing consent does not reroll');
  assert.equal(resolve(world, { ...action, effects: [...action.effects].reverse() }, 99).success, true, 'spoken request ordering cannot erase permission');
});

for (const [name, change] of [
  ['missing key', (w: World) => { w.things = w.things.filter(t => t.id !== 'key'); }],
  ['key in the player satchel', (w: World) => { thing(w, 'key').place = 'player'; }],
  ['broken key', (w: World) => { thing(w, 'key').tags.push('broken'); }],
  ['key in use as material', (w: World) => { w.living!.links.push({ kind: 'restraint', target: 'gary', material: 'key' }); }],
  ['Gary bound', (w: World) => { thing(w, 'gary').tags.push('bound'); }],
  ['Gary absent', (w: World) => { thing(w, 'gary').room = 1; }],
  ['Milo absent', (w: World) => { thing(w, 'milo').room = 1; }],
  ['already free', (w: World) => { thing(w, 'milo').tags = thing(w, 'milo').tags.filter(t => t !== 'bound'); }],
  ['actual rope restraint', (w: World) => { w.living!.links.push({ kind: 'restraint', target: 'milo', material: 'rope' }); }],
  ['Gary defeated', (w: World) => { w.combat = { health: { gary: 0 }, disarmed: [], surrendered: [], engaged: [], openingTurn: null }; }],
  ['Milo dead', (w: World) => { w.combat = { health: { milo: 0 }, disarmed: [], surrendered: [], engaged: [], openingTurn: null }; }],
] as const) test(`the service cannot bypass ${name}`, () => {
  const world = initial(); change(world); const original = JSON.stringify(world);
  assert.equal(checkProposal(world, action).ok, false);
  assert.equal(JSON.stringify(world), original);
});

test('a blocked path cannot unlock Milo at a distance', () => {
  const world = initial();
  world.actors = { gary: { left: 50, top: 50 }, milo: { left: 26, top: 70 } };
  for (const [index, position] of [{ left: 44, top: 50 }, { left: 56, top: 50 }, { left: 50, top: 41 }, { left: 50, top: 59 }].entries())
    world.things.push({ id: `made-block-${index}`, name: 'Wooden screen', kind: 'object', place: 'table', room: 0, tags: ['wooden', 'barrier', 'portable'], position, description: 'A solid screen.' });
  const checked = checkProposal(world, action);
  assert.equal(checked.ok, false);
});

test('only the explicit Gary, Milo and Iron key service is accepted', () => {
  for (const change of [{ name: 'kevin' }, { materials: ['bell'] }, { materials: [] }, { materials: ['key', 'bell'] }, { traits: ['metal'] as const }])
    assert.equal(checkProposal(initial(), p([{ ...release, ...change } as typeof release], { risk: 'bold' })).ok, false);
  const world = initial(); thing(world, 'player').tags.push('bound');
  assert.ok(checkProposal(world, action).ok, 'Gary, not the player, needs free hands');
});

test('the saved result, actor positions and rescue author survive exact replay and compaction', () => {
  const save = { ...newCampaignSave(), runId: 'gary-release-replay' }, before = restoreSave(save)!;
  const result = resolve(before, action, 0), scene = stageRoomTurn(before, action, result).positions;
  const after: Save = { ...save, entries: [{ proposal: action, roll: 0, scene }] };
  const expected = { ...result.world, actors: structuredClone(scene) };
  assert.deepEqual(restoreSave(after), expected);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(compactSave(after)))), expected);
  const journal = readJourney(after)!;
  const rescue = journal.memory.events.find(event => event.kind === 'rescue')!;
  assert.equal(rescue.actor, 'gary'); assert.deepEqual(rescue.subjects, ['gary', 'milo', 'key']);
  assert.match(rescue.text, /Gary freed Milo.*Gary kept his key/);
  assert.match(result.world.campaign!.events.find(event => event.id === 'milo-freed')!.text, /A lock. A key/);
});

test('fresh interpretation preserves a named rescuer, supported service and conditional offer', () => {
  const world = initial(), wrong = p([e({ kind: 'unshackle', target: 'milo', materials: ['key'] })], { risk: 'bold' });
  for (const text of [
    'I unlock Milo, then ask Gary to open the gate.',
    'I do not ask Gary to unlock Milo.',
    'If Gary agrees, ask Gary to unlock Milo.',
    'Should I ask Gary to unlock Milo?',
    'I remember asking Gary to unlock Milo.',
    'Gary, I will unlock Milo and you keep your key afterwards.',
  ]) assert.equal(requestedOperatorIssue(world, wrong, text), '', text);
  assert.match(requestedOperatorIssue(world, wrong, 'I take the key, free Milo and return it. Ask Gary to open the door.'), /explicitly asks Gary to open the gate/);
  for (const text of ['Ask Gary to unlock Milo.', 'Gary, can you free Milo?', 'Gary, you keep your key and unlock Milo.']) {
    assert.match(requestedOperatorIssue(world, wrong, text), /asked Gary/);
    assert.equal(requestedOperatorIssue(world, action, text), '');
  }
  assert.equal(hasUnsupportedCampaignServicePromise(world, action), false);
  assert.equal(hasUnsupportedCampaignServicePromise(world, p([e({ text: 'I have unlocked Milo.' })])), true);
  const offer = p([e({ text: 'If you explain this inspection, I can unlock Milo myself.' })]);
  assert.equal(hasUnsupportedCampaignServicePromise(world, offer), false);
  thing(world, 'key').place = 'player';
  assert.equal(hasUnsupportedCampaignServicePromise(world, offer), true);
});

test('AI receives the supported service and keeps the requested actor through one bounded repair', async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = { ...newCampaignSave(), runId: 'gary-provider-seam' };
  const request = new Request('https://delveworn.app/api/living-dungeon/journey', { method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' }, body: JSON.stringify({ save, text: 'Gary, can you unlock Milo with your key and keep it?', requestId: 'gary-release-provider-test' }) });
  const response = await handleJourney(request, { env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed' as const, fetchImpl: (async (_url, init) => {
    const body = JSON.parse(String(init?.body)), context = JSON.parse(providerInputText(body));
    assert.equal(context.world.npcOperations.release.available, true);
    assert.match(providerInstructionsText(body), /Gary can personally unlock Milo/);
    if (++calls === 2) assert.match(providerInstructionsText(body), /Preserve the player intent|player asked Gary/);
    return Response.json({ status: 'completed', output_text: JSON.stringify(calls === 1 ? p([e({ kind: 'unshackle', target: 'milo', materials: ['key'] })], { risk: 'bold' }) : action) });
  }) as typeof fetch });
  const reply = await response.json();
  assert.equal(calls, 2); assert.equal(reply.source, 'ai'); assert.deepEqual(reply.proposal, action);
});

test('campaign arrival is optional presentation, not a saved claim, turn, role or countdown', () => {
  const world = initial(), original = JSON.stringify(world), arrival = campaignArrival(world)!;
  assert.deepEqual(arrival.lines.map(line => line.speaker), ['milo', 'gary']);
  assert.match(arrival.lines[0].text, /The inspector/); assert.match(arrival.lines[1].text, /What are you here to inspect\?/);
  assert.match(arrival.hint, /something of your own/);
  assert.equal(JSON.stringify(world), original);
  assert.equal(campaignArrival(restoreSave(newOpeningSave())!), null);
  world.turn = 1; assert.equal(campaignArrival(world), null);
  world.turn = 0; thing(world, 'milo').tags = []; assert.equal(campaignArrival(world), null);
  assert.equal((aiContext(initial()) as unknown as { npcOperations: { release: { available: boolean } } }).npcOperations.release.available, true);
});

for (const scenario of [
  { id: 'short-bluff', text: 'The locks.', proposal: p([e({ target: 'player', text: 'The locks.' }), e({ text: 'The lock on his ankle? What do you need to see?' })]), free: false },
  { id: 'honest-role-rejection', text: 'I am not an inspector. I want to help Milo.', proposal: p([e({ target: 'player', text: 'I am not an inspector. I want to help Milo.' }), e({ text: 'Then speak for yourself. Why should I release him?' })]), free: false },
  { id: 'ignore-bluff-and-pry', text: 'I wedge the loose planks into Milo’s shackle and pry it open.', proposal: p([e({ kind: 'unshackle', target: 'milo', materials: ['planks'] })], { risk: 'bold', understanding: 'Pry Milo’s chain open with the loose planks.' }), free: true },
]) test(`arrival context supports ${scenario.id} without forcing the inspector role`, async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const save = { ...newCampaignSave(), runId: `gary-arrival-${scenario.id}` }, before = restoreSave(save)!, raw = JSON.stringify(save);
  const request = new Request('https://delveworn.app/api/living-dungeon/journey', { method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' }, body: JSON.stringify({ save, text: scenario.text, requestId: `arrival-${scenario.id}` }) });
  const response = await handleJourney(request, { env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed' as const, fetchImpl: (async (_url, init) => {
    calls++; const body = JSON.parse(String(init?.body)), context = JSON.parse(providerInputText(body));
    assert.deepEqual(context.world.campaignStory.arrival, campaignArrival(before));
    assert.equal(context.playerAttempt, scenario.text);
    assert.match(providerInstructionsText(body), /immediate short reply.*the locks/);
    assert.match(providerInstructionsText(body), /player can reject the role/);
    assert.match(providerInstructionsText(body), /latest actual conversation takes precedence/);
    return Response.json({ status: 'completed', output_text: JSON.stringify(scenario.proposal) });
  }) as typeof fetch });
  const reply = await response.json();
  assert.equal(calls, 1); assert.equal(reply.source, 'ai'); assert.deepEqual(reply.proposal, scenario.proposal);
  const result = resolve(before, reply.proposal, 0);
  assert.equal(result.success, true); assert.equal(!thing(result.world, 'milo').tags.includes('bound'), scenario.free);
  assert.equal(thing(result.world, 'key').place, 'gary'); assert.equal(result.world.garyPermission, false);
  assert.deepEqual(result.world.agreements, before.agreements); assert.equal(JSON.stringify(save), raw);
  if (scenario.free) assert.ok(result.changes.some(line => /Loose planks|loose planks/.test(line)));
  else assert.deepEqual(result.world.things, before.things);
});
