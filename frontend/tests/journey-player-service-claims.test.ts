import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/player-fixes-live.json';
import { handleJourney, journeyAiInternals, hasUnsupportedCampaignServicePromise, scenarioInstructions } from '../app/living-dungeon/journey/ai.server';
import { campaignConversationContext, CAMPAIGN_CONVERSATION_INSTRUCTIONS } from '../app/living-dungeon/journey/campaign-rules';
import { CAMPAIGN_CONSTRUCTION_INSTRUCTIONS } from '../app/living-dungeon/journey/living-world';
import { OPENING_RELEASE_INSTRUCTIONS } from '../app/living-dungeon/journey/release-interpretation';
import { restoreSave, resolve, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { campaignSceneSave } from './fixtures/campaign';

const record = captured.records.find(record => record.id === 'keep-the-key')!;
const save = record.request.save as Save;
const bad = record.reply.proposal as Proposal;
const changeReply = (text: string): Proposal => ({ ...bad, effects: bad.effects.map(effect => effect.kind === 'say' && effect.target === 'gary' ? { ...effect, text } : effect) });
const honest = changeReply('You are asking me to keep the key and unlock him myself. I cannot do that for you. I have not agreed to release him.');
const provider = (proposal: Proposal) => Response.json({ status: 'completed', output_text: JSON.stringify(proposal) });
const options = { env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed' as const };
const request = () => new Request('https://delveworn.app/api/living-dungeon/journey', {
  method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' },
  body: JSON.stringify({ ...record.request, requestId: 'campaign-gary-service-regression' }),
});

test('the captured conditional Gary service promise is blocked only for fresh campaign interpretation', () => {
  const before = restoreSave(save)!, original = JSON.stringify(save);
  assert.equal(hasUnsupportedCampaignServicePromise(before, bad), true);
  const result = resolve(before, bad, record.roll);
  const historical = { ...save, entries: [...save.entries, { proposal: bad, roll: record.roll }] };
  assert.deepEqual(restoreSave(historical), result.world, 'old spoken promises retain their original replay');
  assert.equal(result.world.things.find(thing => thing.id === 'key')!.place, 'gary');
  assert.ok(result.world.things.find(thing => thing.id === 'milo')!.tags.includes('bound'));
  assert.equal(hasUnsupportedCampaignServicePromise(restoreSave(newOpeningSave())!, bad), false);
  assert.equal(JSON.stringify(save), original);
});

test('the narrow service guard allows questions, explicit refusals and permission for the player to act', () => {
  const world = restoreSave(save)!;
  for (const text of [
    'I will unlock Milo myself.',
    'Then I’ll unshackle him.',
    'I promise to personally release Milo after that.',
    'I can release his shackle.',
  ]) assert.equal(hasUnsupportedCampaignServicePromise(world, changeReply(text)), true, text);
  for (const text of [
    'If you promise not to burn my post, I can free him myself.',
    'You want me to unlock Milo?',
    'You think I will unlock him without knowing you?',
    'I will not unlock Milo.',
    'I cannot free him for you.',
    'I will not promise to free him.',
    'I cannot say I will unlock him.',
    'I will let you unlock Milo with my key.',
    'If I lend you my key, you can unlock Milo.',
    'I will unlock the gate.',
    'I can authorize Milo’s release under those terms.',
    'I can release Milo under those terms.',
    'I promise to release Milo after that.',
  ]) assert.equal(hasUnsupportedCampaignServicePromise(world, changeReply(text)), false, text);
  const playerLine = { ...bad, effects: bad.effects.map(effect => ({ ...effect, target: 'player' })) };
  assert.equal(hasUnsupportedCampaignServicePromise(world, playerLine), false);
});

test('campaign capability context distinguishes a retained key, local testimony and one-off door opening', () => {
  const gary = campaignConversationContext(restoreSave(save)!)!.gary!;
  assert.match(gary.authority, /only to a proposed key loan/);
  assert.match(gary.authority, /retains the key.*nothing.*promise to return/);
  assert.match(gary.releaseCapability, /Gary can personally unlock Milo/);
  assert.match(gary.releaseCapability, /conditional offer is not a completed release/);
  const witness = campaignConversationContext(restoreSave(campaignSceneSave('archive'))!)!.witness!;
  assert.match(witness.reportCapability, /cannot create or transmit a report to Echo/);
  assert.match(witness.passageCapability, /opens the door once.*does not make her cooperative/);
  assert.match(witness.passageCapability, /after all steps and automatic reactions/);
});

test('final campaign instructions supersede the key-loan template after opening and construction rules', async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const reply = await (await handleJourney(request(), { ...options, fetchImpl: (async (_url: unknown, init: RequestInit) => {
    calls++;
    const body = JSON.parse(String(init.body));
    for (const instruction of [OPENING_RELEASE_INSTRUCTIONS, CAMPAIGN_CONSTRUCTION_INSTRUCTIONS, CAMPAIGN_CONVERSATION_INSTRUCTIONS]) {
      assert.equal(typeof instruction, 'string');
      assert.ok(instruction.trim().length > 0);
      assert.ok(providerInstructionsText(body).includes(instruction), 'the final provider instructions must contain every ordered block');
    }
    const finalPosition = providerInstructionsText(body).indexOf(CAMPAIGN_CONVERSATION_INSTRUCTIONS);
    const releasePosition = providerInstructionsText(body).lastIndexOf(OPENING_RELEASE_INSTRUCTIONS);
    const constructionPosition = providerInstructionsText(body).lastIndexOf(CAMPAIGN_CONSTRUCTION_INSTRUCTIONS);
    assert.ok(releasePosition >= 0 && constructionPosition >= 0 && finalPosition >= 0);
    assert.ok(finalPosition > releasePosition);
    assert.ok(finalPosition > constructionPosition);
    assert.equal(providerInstructionsText(body).lastIndexOf(CAMPAIGN_CONVERSATION_INSTRUCTIONS), finalPosition);
    assert.doesNotMatch(providerInstructionsText(body), /GOOD possible Gary line when no deal exists/);
    assert.match(providerInstructionsText(body), /When the player explicitly tells Gary to retain his key, there is no loan/);
    assert.match(providerInstructionsText(body), /Arbitrary testimony cannot create or transmit a report to Echo/);
    assert.match(providerInstructionsText(body), /An operate action alone opens a gate once and does not grant ongoing cooperation/);
    assert.match(providerInstructionsText(body), /Only a sent report supports saying Echo received it/);
    const context = JSON.parse(providerInputText(body));
    assert.match(context.world.campaignRules.conversations.gary.releaseCapability, /Gary can personally unlock Milo/);
    return provider(honest);
  }) as typeof fetch })).json();
  assert.equal(calls, 1); assert.equal(reply.source, 'ai');
  assert.match(scenarioInstructions(restoreSave(newOpeningSave())!), /GOOD possible Gary line when no deal exists/);
});

test('bounded NPC-only rewrite can replace the captured promise without changing actions and caches only the repaired reply', async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const fetchImpl = (async (_url: unknown, init: RequestInit) => {
    calls++; const body = JSON.parse(String(init.body));
    if (calls === 2) {
      assert.match(providerInstructionsText(body), /REWRITE ONLY/);
      assert.match(providerInstructionsText(body), /do not claim his personally unlocking Milo without the corresponding operate/);
      assert.deepEqual(JSON.parse(providerInputText(body)).draft, bad);
    }
    return provider(calls === 1 ? bad : honest);
  }) as typeof fetch;
  const reply = await (await handleJourney(request(), { ...options, fetchImpl })).json();
  assert.equal(calls, 2); assert.equal(reply.source, 'ai'); assert.deepEqual(reply.proposal, honest);
  const before = restoreSave(save)!, original = resolve(before, bad, record.roll), corrected = resolve(before, reply.proposal, record.roll);
  assert.deepEqual(corrected.world.things, original.world.things);
  assert.deepEqual(corrected.world.agreements, original.world.agreements);
  assert.equal(corrected.world.garyPermission, original.world.garyPermission);
  await handleJourney(request(), { ...options, fetchImpl }); assert.equal(calls, 2);
});

test('a repeated unsupported promise fails after one rewrite and is never cached', async () => {
  journeyAiInternals.clearCache(); let calls = 0;
  const fetchImpl = (async () => { calls++; return provider(bad); }) as typeof fetch;
  const reply = await (await handleJourney(request(), { ...options, fetchImpl })).json();
  assert.equal(calls, 2); assert.equal(reply.source, 'unavailable'); assert.equal(reply.proposal, null);
  assert.deepEqual(reply.validationIssues, ['unsupported-service']);
  await handleJourney(request(), { ...options, fetchImpl }); assert.equal(calls, 4);
});

test('a service rewrite cannot add a key transfer or replace the player line', async () => {
  for (const replacement of [
    { ...honest, effects: [...honest.effects, { ...honest.effects[0], kind: 'move' as const, target: 'key', place: 'player' as const, text: '' }] },
    { ...honest, effects: honest.effects.map(effect => effect.target === 'player' ? { ...effect, text: 'Then lend me the key instead.' } : effect) },
  ]) {
    journeyAiInternals.clearCache(); let calls = 0;
    const reply = await (await handleJourney(request(), { ...options, fetchImpl: (async () => provider(++calls === 1 ? bad : replacement)) as typeof fetch })).json();
    assert.equal(calls, 2); assert.equal(reply.proposal, null); assert.equal(reply.source, 'unavailable');
  }
});
