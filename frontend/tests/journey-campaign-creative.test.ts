import { providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import captured from './fixtures/campaign-opening-live.json';
import { checkProposal, resolve, restoreSave, type Save, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave, newOpeningSave } from '../app/living-dungeon/journey/side-trip';
import { functionsFor } from '../app/living-dungeon/journey/living-world';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { effect as e, proposal as p } from './fixtures/journey';

const item = (w: World, id: string) => w.things.find(t => t.id === id)!;
const build = (name = 'Quiet crooked branch') => e({ kind: 'craft', materials: ['planks', 'cloth'], name, text: 'A rigid length of real wood wrapped in cloth for a padded grip.', traits: ['wooden', 'cloth', 'tool', 'portable'], place: 'player' });
const attempt = (name?: string) => p([build(name), e({ kind: 'unshackle', target: 'milo', materials: ['$craft:1'] })], { risk: 'bold', understanding: captured.request.text });
const made = (w: World) => w.things.find(t => t.id.startsWith('made-'))!;

test('the paid source remains a recorded clarification, not a successful creative test', () => {
  assert.equal(captured.provenance.providers, 1);
  assert.equal(captured.reply.proposal.status, 'clarify');
  assert.deepEqual(captured.reply.proposal.effects, []);
  const save = captured.request.save as Save;
  assert.deepEqual(save.entries, []);
  const world = restoreSave(save)!;
  assert.ok(item(world, 'milo').tags.includes('bound'));
  assert.equal(world.turn, 0);
  assert.ok(item(world, 'planks')); assert.ok(item(world, 'cloth'));
});

test('campaign wood retains leverage when made into an actual tool, with arbitrary names and no key substitution', () => {
  for (const name of ['Quiet crooked branch', 'Milo’s disappointing inspection prop']) {
    const save = { ...captured.request.save, runId: `campaign-creative-${name.length}` } as Save;
    const before = restoreSave(save)!, initial = JSON.stringify(before), action = attempt(name);
    const checked = checkProposal(before, action);
    assert.equal(checked.ok, true, checked.reason); assert.ok(checked.chance < 100);
    assert.equal(JSON.stringify(before), initial, 'preview must not gather, build or free');
    const result = resolve(before, action, 0), after = result.world, tool = made(after);
    assert.equal(result.success, true, result.changes.join(' ')); assert.equal(after.turn, before.turn + 2);
    assert.equal(tool.name, name); assert.equal(tool.place, 'player'); assert.ok(after.living!.functions[tool.id].includes('lever'));
    assert.ok(!after.things.some(t => ['planks', 'cloth'].includes(t.id)));
    assert.ok(!item(after, 'milo').tags.includes('bound')); assert.equal(item(after, 'key').place, 'gary');
    assert.equal(before.swordSheathed, after.swordSheathed);
    const stage = stageRoomTurn(before, action, result);
    const next = { ...save, entries: [{ proposal: action, roll: 0, scene: stage.positions }] };
    assert.ok(stage.beats.some(beat => beat.kind === 'free' && beat.text.includes(name)));
    assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))), restoreSave(next));
    assert.ok(readJourney(next)!.memory.events.some(event => event.kind === 'rescue' && event.text.includes(name)));
    assert.equal(JSON.stringify(before), initial);
  }
});

test('an actual partial force failure leaves the created wooden tool splintered and both source materials consumed', () => {
  const before = restoreSave(newCampaignSave())!, action = attempt(), result = resolve(before, action, 30);
  assert.equal(result.segments?.length, 2);
  assert.equal(result.segments![0].result.success, true); assert.equal(result.segments![1].result.success, false);
  assert.equal(result.success, false); assert.equal(result.world.turn, 2);
  assert.ok(item(result.world, 'milo').tags.includes('bound'));
  assert.ok(made(result.world).tags.includes('broken'));
  assert.ok(!result.world.things.some(t => ['planks', 'cloth'].includes(t.id)));
  assert.equal(item(result.world, 'key').place, 'gary');
  assert.ok(!result.world.campaign!.events.some(event => event.id === 'milo-freed'));
  assert.match(result.changes.join(' '), /splinters under the strain/);
  assert.equal(checkProposal(result.world, p([e({ kind: 'unshackle', target: 'milo', materials: [made(result.world).id] })], { risk: 'bold' })).ok, false);
});

test('safe or uncertain cannot force a constructed wooden tool, and pure cloth or a name cannot supply rigidity', () => {
  const before = restoreSave(newCampaignSave())!;
  for (const risk of ['safe', 'uncertain'] as const) assert.equal(checkProposal(before, { ...attempt(), risk }).ok, false);
  assert.equal(checkProposal(before, p([{ ...build('All-powerful iron lever'), materials: ['cloth'], traits: ['cloth', 'tool', 'portable'] }])).ok, false);
  const screen = resolve(before, p([{ ...build('A lever in name only'), traits: ['wooden', 'cloth', 'barrier', 'portable'] }]), 0).world;
  assert.ok(!screen.living!.functions[made(screen).id].includes('lever'), 'a screen gains no lever just from its name');
  assert.equal(checkProposal(screen, p([e({ kind: 'unshackle', target: 'milo', materials: [made(screen).id] })], { risk: 'bold' })).ok, false);
});

for (const unavailable of ['broken', 'burning', 'attached', 'held by Gary', 'remote', 'bound player'] as const) test(`campaign construction does not bypass ${unavailable}`, () => {
  const before = restoreSave(newCampaignSave())!;
  if (unavailable === 'broken' || unavailable === 'burning') item(before, 'planks').tags.push(unavailable);
  if (unavailable === 'attached') before.attachments.push({ material: 'planks', target: 'door', mode: 'brace' });
  if (unavailable === 'held by Gary') item(before, 'planks').place = 'gary';
  if (unavailable === 'remote') item(before, 'planks').room = 1;
  if (unavailable === 'bound player') item(before, 'player').tags.push('bound');
  const snapshot = JSON.stringify(before);
  assert.equal(checkProposal(before, attempt()).ok, false);
  assert.equal(JSON.stringify(before), snapshot);
});

test('ordinary marked openings retain the original construction and replay semantics', () => {
  const save = newOpeningSave(), before = restoreSave(save)!;
  assert.deepEqual(functionsFor([item(before, 'planks'), item(before, 'cloth')]), ['screen', 'brace']);
  const action = p([build()]), result = resolve(before, action, 0);
  assert.deepEqual(result.world.living!.functions[made(result.world).id], ['screen', 'brace']);
  assert.equal(checkProposal(before, attempt()).ok, false);
  const next = { ...save, entries: [{ proposal: action, roll: 0 }] };
  assert.equal(restoreSave(next)!.campaign, undefined);
  assert.deepEqual(restoreSave(JSON.parse(JSON.stringify(next))), restoreSave(next));
});

test('a free mocked interpretation preserves the captured design with the campaign extension, without replaying paid success', async () => {
  const save = captured.request.save as Save, candidate = attempt(); let calls = 0;
  journeyAiInternals.clearCache();
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', { method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' }, body: JSON.stringify({ ...captured.request, requestId: 'campaign-creative-free-regression' }) }), {
    env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test' }, authorize: async () => 'allowed',
    fetchImpl: async (_url, init) => {
      calls++; const body = JSON.parse(String(init?.body));
      assert.match(providerInstructionsText(body), /Campaign construction extension/);
      assert.ok(providerInstructionsText(body).lastIndexOf('Campaign construction extension') > providerInstructionsText(body).indexOf('Opening v16 adds physical chain tools'));
      return Response.json({ status: 'completed', output_text: JSON.stringify(candidate) });
    },
  });
  const reply = await response.json(); assert.equal(reply.source, 'ai', JSON.stringify(reply)); assert.equal(reply.proposal.status, 'ready'); assert.equal(calls, 1);
  assert.equal(checkProposal(restoreSave(save)!, reply.proposal).ok, true);
  assert.equal(captured.reply.proposal.status, 'clarify', 'the actual paid result is never relabelled');
});
