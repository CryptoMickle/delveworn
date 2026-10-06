import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkProposal, resolve, restoreSave, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { CAMPAIGN_CUSTODY_NOTE, CAMPAIGN_PLAN, CAMPAIGN_RECORD, campaignContext, campaignConversationContext, campaignReadProposal } from '../app/living-dungeon/journey/campaign-rules';
import { campaignReaction, campaignRoomStory } from '../app/living-dungeon/journey/campaign-story';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { campaignSceneSave } from './fixtures/campaign';
import { effect as e, proposal as p } from './fixtures/journey';

const legacyRecord = 'Archive custody record, dated shift 18, entered by the pen clerk: Thud was held in the Beast Pens when this entry was made. This is a dated record, not a report of his condition now.';
const legacyRead = p([e({ kind: 'read', target: CAMPAIGN_RECORD, place: 'player' })]);
const append = (save: Save, proposal: Proposal): Save => ({ ...save, entries: [...save.entries, { proposal, roll: 0 }] });

test('historical reads retain their exact recorded knowledge; the new note requires another explicit read', () => {
  const save = append(campaignSceneSave('archive'), legacyRead), before = restoreSave(save)!;
  const sourceKnowledge = before.campaign!.knowledge.filter(f => f.source === CAMPAIGN_RECORD);
  assert.deepEqual(sourceKnowledge.map(f => [f.fact, f.text]), [['thud-record', legacyRecord]]);
  const oldEvents = before.campaign!.events.filter(event => event.id.startsWith('thud-'));
  assert.deepEqual(oldEvents.map(event => [event.id, event.text]), [['thud-record-read', legacyRecord]]);
  assert.deepEqual(restoreSave(compactSave(save)), before);
  assert.match(campaignRoomStory(before)!, /maintenance note.*unread/);
  const action = campaignReadProposal(before, CAMPAIGN_RECORD)!;
  assert.equal(action.effects[0].name, CAMPAIGN_CUSTODY_NOTE);
  const result = resolve(before, action, 0);
  assert.deepEqual(result.world.campaign!.knowledge.filter(f => f.fact === 'thud-record'), sourceKnowledge);
  assert.deepEqual(result.world.campaign!.events.filter(event => event.id === 'thud-record-read'), oldEvents);
  assert.equal(result.world.turn, before.turn);
  assert.equal(result.world.campaign!.knowledge.filter(f => f.fact === 'thud-clasp').length, 1);
  assert.deepEqual(restoreSave(compactSave(append(save, action))), result.world);
  assert.equal(campaignReadProposal(result.world, CAMPAIGN_RECORD), null);
  assert.deepEqual(resolve(result.world, action, 0).world.campaign, result.world.campaign);
});

test('a fresh read provides an actionable historical clue without changing the distant prisoner or promising release', () => {
  const before = restoreSave(campaignSceneSave('archive'))!;
  assert.doesNotMatch(JSON.stringify(campaignContext(before)), /lever clasp|pen clerk|sturdy metal tool/);
  const action = campaignReadProposal(before, CAMPAIGN_RECORD)!;
  const result = resolve(before, action, 99);
  const clue = result.world.campaign!.knowledge.find(f => f.fact === 'thud-clasp')!;
  assert.equal(clue.source, CAMPAIGN_RECORD);
  assert.equal(clue.room, 2);
  assert.match(clue.text, /dated shift 18.*lever clasp.*metal tool or working lever/);
  assert.match(clue.text, /not a report of his condition now/);
  assert.deepEqual(result.world.things, before.things);
  assert.deepEqual(result.world.reports, before.reports);
  assert.equal(result.world.thudHome, undefined);
  assert.equal(result.world.turn, before.turn);
  assert.equal(campaignReaction(before, result)!.id, 'thud-clasp-read');
  assert.match(campaignReaction(before, result)!.text, /lever clasp/);
});

test('the new read marker cannot supply invented text, reveal a remote source or impersonate a different document', () => {
  const before = restoreSave(campaignSceneSave('archive'))!, action = campaignReadProposal(before, CAMPAIGN_RECORD)!;
  for (const fields of [{ name: 'invented-history' }, { text: 'Thud has already escaped.' }, { target: CAMPAIGN_PLAN }]) {
    assert.equal(checkProposal(before, { ...action, effects: [{ ...action.effects[0], ...fields }] }).ok, false);
  }
  for (const state of ['remote', 'broken', 'dark', 'occupied'] as const) {
    const w = structuredClone(before), record = w.things.find(t => t.id === CAMPAIGN_RECORD)!;
    if (state === 'remote') record.room = 7;
    if (state === 'broken') record.tags.push('broken');
    if (state === 'dark') w.things.forEach(t => t.tags = t.tags.filter(tag => tag !== 'burning'));
    if (state === 'occupied') w.attachments.push({ material: CAMPAIGN_RECORD, target: 'conduit', mode: 'muffle' });
    assert.equal(checkProposal(w, action).ok, false, state);
    assert.equal(campaignReadProposal(w, CAMPAIGN_RECORD), null, state);
  }
});

test('local motives explain discretion without granting a deal or leaking absent sources', () => {
  assert.equal(campaignConversationContext(restoreSave(newOpeningSave())!), undefined);
  const gary = restoreSave(newCampaignSave())!, original = structuredClone(gary);
  const context = campaignConversationContext(gary)!;
  assert.deepEqual(Object.keys(context), ['gary']);
  assert.match(context.gary!.motive, /key accounted for.*quiet post/);
  assert.match(context.gary!.inspector, /unverified bluff/);
  assert.match(context.gary!.inspector, /not a request to borrow/);
  assert.deepEqual(gary, original);
  assert.equal(gary.garyPermission, false);
  const archive = restoreSave(campaignSceneSave('archive'))!;
  const witness = campaignConversationContext(archive)!;
  assert.deepEqual(Object.keys(witness), ['witness']);
  assert.match(witness.witness!.motive, /can negotiate.*does not need an invented permit/);
  assert.match(witness.witness!.evidence, /cannot certify repairs.*elsewhere/);
  assert.match(witness.witness!.judgment, /No particular item, exact wording or compulsory task/);
  archive.things.find(t => t.id === 'witness')!.tags.push('friendly');
  assert.match(campaignConversationContext(archive)!.witness!.permission, /already cooperating/);
  archive.combat = { health: { witness: 0 }, engaged: [], disarmed: [], surrendered: [], openingTurn: null };
  assert.deepEqual(campaignConversationContext(archive), {});
});

test('AI boundary receives specific campaign motives, inspector handling and precise read version without changing the room', async () => {
  for (const checkpoint of ['opening', 'archive'] as const) {
    const save = campaignSceneSave(checkpoint), before = restoreSave(save)!;
    const expected = p([e({ target: checkpoint === 'opening' ? 'gary' : 'witness', text: checkpoint === 'opening' ? 'An inspector? I do not know you. I will not open the chain just because you say so.' : 'I can record your claim, but I cannot certify work I did not see. I have not agreed to open the gate.' })]);
    journeyAiInternals.clearCache(); let calls = 0;
    const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', { method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' }, body: JSON.stringify({ save, text: checkpoint === 'opening' ? 'As the inspector, ask Gary to keep his key and unlock the chain so I can inspect Milo’s ankle.' : 'Miss Morgue, why does giving Milo food not settle passage?', requestId: 'player-story-' + checkpoint }) }), {
      env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed',
      fetchImpl: (async (_url, init) => {
        calls++; const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
        assert.match(providerInstructionsText(body), /ordinary refusal is allowed/);
        assert.match(providerInstructionsText(body), /nor a request to borrow the key/);
        assert.match(providerInstructionsText(body), /do not silently replace it with a key loan/);
        assert.match(providerInstructionsText(body), /Successful delivery of food does not establish that persuasion succeeded/);
        assert.ok(input.world.campaignRules.conversations[checkpoint === 'opening' ? 'gary' : 'witness']);
        if (checkpoint === 'archive') assert.equal(input.world.campaignRules.sources.find((s: { id: string }) => s.id === CAMPAIGN_RECORD).readName, CAMPAIGN_CUSTODY_NOTE);
        return Response.json({ status: 'completed', output_text: JSON.stringify(expected) });
      }) as typeof fetch,
    });
    const reply = await response.json();
    assert.equal(reply.source, 'ai', JSON.stringify(reply)); assert.equal(calls, 1);
    assert.deepEqual(restoreSave(save), before);
    const after = resolve(before, reply.proposal, 0).world;
    assert.equal(after.garyPermission, before.garyPermission);
    assert.deepEqual(after.agreements, before.agreements);
    assert.equal(after.things.find(t => t.id === 'key')!.place, before.things.find(t => t.id === 'key')!.place);
  }
});
