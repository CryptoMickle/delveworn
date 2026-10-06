import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/campaign-followup-live.json';
import { checkProposal, resolve, restoreSave, validProposal, type Proposal, type Save } from '../app/living-dungeon/journey/engine';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';

for (const record of captured) test(`actual campaign response replays its recorded random outcome: ${record.id}`, () => {
  const save = record.request.save as Save, action = record.reply.proposal as Proposal, before = restoreSave(save)!;
  assert.ok(validProposal(action)); assert.ok(before);
  const checked = checkProposal(before, action); assert.equal(checked.ok, true, checked.reason);
  const result = resolve(before, action, record.roll), stage = stageRoomTurn(before, action, result);
  assert.equal(result.success, true); assert.deepEqual(result.changes, record.execution.changes);
  assert.equal(before.turn, record.execution.turnBefore); assert.equal(result.world.turn, record.execution.turnAfter);
  const next: Save = { ...save, entries: [...save.entries, { proposal: action, roll: record.roll, scene: stage.positions }] };
  assert.deepEqual(next, record.afterSave, 'same actual proposal, roll and physical staging');
  assert.deepEqual(readJourney(JSON.parse(JSON.stringify(next))), readJourney(record.afterSave as Save));
  assert.deepEqual(result.world.campaign!.knowledge, record.execution.knowledge);
  assert.deepEqual(result.world.campaign!.events, record.execution.events);
  if (record.id === 'dated-source') {
    assert.equal(record.roll, 76); assert.equal(result.world.turn, before.turn);
    assert.deepEqual(result.world.things, before.things); assert.deepEqual(result.world.reports, before.reports);
    assert.equal(result.world.campaign!.knowledge.filter(fact => fact.fact === 'thud-record').length, 1);
    assert.match(result.changes[0], /dated shift 18/); assert.match(result.changes[0], /not a report of his condition now/);
  } else if (record.id === 'milos-account') {
    assert.equal(record.roll, 99); assert.equal(action.risk, 'safe');
    assert.deepEqual(result.world.living!.debts, before.living!.debts);
    assert.deepEqual(result.world.things.find(t => t.id === 'thud'), before.things.find(t => t.id === 'thud'));
    assert.deepEqual(result.world.campaign!.knowledge, before.campaign!.knowledge, 'dialogue does not rewrite attributed source facts');
    assert.deepEqual(record.request.save, captured[0].afterSave, 'this follow-up really continues the preceding paid read');
    // Preserve the observed prose defect verbatim. A mechanically valid replay is
    // not a semantic pass, and an instruction change must not rewrite old speech.
    const line = action.effects.find(effect => effect.target === 'milo')!.text;
    assert.match(line, /I saw Thud held .* after they caught me/);
    const ownAccount = before.campaign!.knowledge.find(fact => fact.fact === 'milo-promise')!.text;
    assert.match(ownAccount, /He was in the Beast Pens when I last saw him/);
    assert.doesNotMatch(ownAccount, /after they caught|held|restrained/);
    assert.match(record.provenance.semanticReview, /Observed limited prose defect/);
  } else {
    assert.equal(record.id, 'informed-short-ending'); assert.equal(record.roll, 77); assert.equal(result.world.won, true);
    assert.equal(result.world.room, 8); assert.equal(result.world.company?.status, 'ended');
    for (const id of ['heart-manifold', 'heart-governor', 'thud']) assert.deepEqual(result.world.things.find(t => t.id === id), before.things.find(t => t.id === id));
    assert.equal(result.world.thudHome, undefined);
    assert.equal(result.world.attachments.filter(a => a.material === 'pens-harness' && a.target === 'lift-winch').length, 1);
  }
});

test('a free provider-boundary check keeps source attribution and chronology gaps explicit without altering the captured live reply', async () => {
  const record = captured.find(row => row.id === 'milos-account')!;
  const corrected = structuredClone(record.reply.proposal) as Proposal;
  corrected.effects.find(effect => effect.target === 'milo')!.text = 'Thud was in the Beast Pens when I last saw him. The dated record says he was held there. I do not know his condition now, or what has changed.';
  let calls = 0; journeyAiInternals.clearCache();
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', { method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' }, body: JSON.stringify({ ...record.request, requestId: 'campaign-source-attribution-free-check' }) }), {
    env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed',
    fetchImpl: async (_url, init) => {
      calls++; const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
      assert.match(providerInstructionsText(body), /must attribute details learned from a document to that document/);
      assert.match(providerInstructionsText(body), /Do not add temporal order, causal links or observed conditions/);
      assert.match(providerInstructionsText(body), /including implied earlier states/);
      assert.equal(input.world.campaignRules.known.length, 2);
      assert.ok(input.world.campaignRules.known.some((fact: { source: string }) => fact.source === 'milo'));
      assert.ok(input.world.campaignRules.known.some((fact: { source: string }) => fact.source === 'archive-thud-record'));
      return Response.json({ status: 'completed', output_text: JSON.stringify(corrected) });
    },
  });
  const reply = await response.json(); assert.equal(reply.source, 'ai', JSON.stringify(reply)); assert.equal(calls, 1);
  assert.equal(reply.proposal.status, 'ready'); assert.deepEqual(reply.proposal.effects, corrected.effects);
  assert.match(record.reply.proposal.effects.find(effect => effect.target === 'milo')!.text, /after they caught me/, 'the real source remains unchanged and is not relabelled as new live proof');
});
