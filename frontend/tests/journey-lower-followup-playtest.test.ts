import { providerInputText, providerInstructionsText } from "./helpers/provider-request";
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { handleJourney, journeyAiInternals } from '../app/living-dungeon/journey/ai.server';
import { wireFields } from '../app/living-dungeon/journey/provider-wire';
import {
  checkProposal, resolve, restoreSave, departureProposal, returnFromSurfaceProposal,
  here, type Proposal, type Save, type World,
} from '../app/living-dungeon/journey/engine';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { compactSave } from '../app/living-dungeon/journey/save-archive';
import { readJourney } from '../app/living-dungeon/journey/journal-memory';
import { itemOwner } from '../app/living-dungeon/journey/item-agreements';
import { liftReady, worksPowered } from '../app/living-dungeon/journey/deep-rules';
import { forgeReady, sealAuthority, heatGuard, heartStopped, escapeRoutesOpen } from '../app/living-dungeon/journey/heart-rules';
import { thudHomeContext, personalEnding } from '../app/living-dungeon/journey/heart-personal';
import { waitHereProposal } from '../app/living-dungeon/journey/milo-wait';
import { companyProposal } from '../app/living-dungeon/journey/milo-company';
import { holdProposal, canMiloFetch } from '../app/living-dungeon/journey/milo-help';
import { campaignSceneSave, type CampaignSceneCheckpoint } from './fixtures/campaign';
import { effect as e, proposal as p, open, wait } from './fixtures/journey';

const item = (w: World, id: string) => {
  const found = w.things.find(t => t.id === id);
  assert.ok(found, `The actual ${id} must exist.`);
  return found;
};
const carry = (target: string, place: 'player' | 'milo' | 'overseer' | 'thud' = 'player') =>
  p([e({ kind: 'move', target, place })], { understanding: `Move ${target} to ${place}.` });
const detach = (target: string) => p([e({ kind: 'detach', target })], { understanding: `Release ${target} from its fitted use.` });
const fit = (target: string, ...materials: string[]) => p([e({ kind: 'fit-repair', target, materials })], { understanding: `Repair ${target} with the chosen part and tool.` });
const damage = (target: string) => p([e({ kind: 'tag', target, tag: 'broken', enabled: true })], { risk: 'bold', understanding: `Break ${target}.` });
const agreement = (target: string, name: string, materials: string[] = [], text = '') =>
  p([e({ kind: 'agreement', target, name, materials, text })], { risk: 'uncertain', understanding: `Ask ${target} for ${name}.` });
const loanPromise = () => p([e({ kind: 'promise', target: 'overseer', name: 'return-item', materials: ['control-seal'], text: 'I will return your seal intact.' })], { risk: 'uncertain', understanding: 'Promise to return the borrowed control seal intact.' });
const openOffice = () => p([e({ kind: 'operate', target: 'office-exit', name: 'overseer', tag: 'open', enabled: true })], { risk: 'uncertain', understanding: 'Ask the Overseer to open his passage.' });
const homeThud = () => p([e({ kind: 'help', target: 'thud', name: 'home', place: 'player' })], { understanding: 'Invite free Thud to take his checked way home.' });
const sealDebt = (w: World) => {
  const debt = w.living!.debts.find(d => d.item === 'control-seal' && d.person === 'overseer');
  assert.ok(debt, 'The actual return promise must be recorded.');
  return debt;
};

/** No World injection: every branch starts from real recorded campaign inputs.
 * Every committed success or refusal is staged and immediately reloaded before
 * the next decision, catching story, custody and scene drift within the story. */
function play(checkpoint: CampaignSceneCheckpoint) {
  const source = campaignSceneSave(checkpoint), untouched = JSON.stringify(source);
  let save: Save = structuredClone(source), current = restoreSave(save)!;
  assert.ok(current);
  const step = (action: Proposal, roll = 0) => {
    const before = current;
    const result = resolve(before, action, roll);
    if (roll === 0) assert.equal(result.success, true, `${action.understanding}: ${result.changes.join(' ')}`);
    const staged = stageRoomTurn(before, action, result), scene = staged.positions;
    save = { ...save, entries: [...save.entries, { proposal: action, roll, scene }] };
    current = { ...result.world, actors: structuredClone(scene) };
    const reloaded = restoreSave(JSON.parse(JSON.stringify(save)) as Save);
    assert.deepEqual(reloaded, current, `${action.understanding} must preserve its complete actual world and scene on reload.`);
    assert.ok(current.turn >= before.turn, 'A failed or interrupted step cannot rewind the story.');
    return { ...result, staged };
  };
  const refuse = (action: Proposal, pattern: RegExp) => {
    const raw = JSON.stringify(save), before = JSON.stringify(current);
    const check = checkProposal(current, action);
    assert.equal(check.ok, false, action.understanding);
    assert.match(check.reason, pattern);
    assert.equal(JSON.stringify(current), before, 'Checking an unavailable action never changes the room.');
    assert.equal(JSON.stringify(save), raw, 'An unavailable action never consumes a turn or changes the save.');
  };
  const finish = () => {
    const compacted = JSON.parse(JSON.stringify(compactSave(save))) as Save;
    assert.deepEqual(restoreSave(compacted), current);
    assert.deepEqual(readJourney(compacted)!.world, current);
    assert.deepEqual(readJourney(compacted)!.memory, readJourney(save)!.memory);
    assert.equal(JSON.stringify(campaignSceneSave(checkpoint)), untouched, 'The synthetic source branch remains untouched.');
  };
  return { step, refuse, finish, world: () => current, save: () => structuredClone(save), go: (room: number) => step(departureProposal(current, room)) };
}

test('linked rescue: Thud uses restored water power; the player returns for waiting Milo before their final exit', () => {
  const run = play('works-powered');
  assert.ok(worksPowered(run.world()));
  run.step(open('works-exit')); run.go(8); run.step(open('lift-exit')); run.go(7);
  run.step(waitHereProposal());
  run.step(open('pens-exit'));
  assert.equal(thudHomeContext(run.world())?.canGoHome, true);
  run.step(homeThud());
  assert.equal(run.world().thudHome?.liftPower, 'water');
  assert.equal(item(run.world(), 'pens-harness').place, 'thud');
  assert.equal(item(run.world(), 'pens-harness').room, 4);
  assert.equal(itemOwner(run.world(), 'pens-harness'), 'thud');
  assert.ok(!here(run.world()).some(t => t.id === 'thud'));
  run.go(8); run.go(4);
  assert.match(personalEnding(run.world()).introduction, /alone.*Milo.*waiting/i);
  assert.match(personalEnding(run.world()).thud!, /water-powered lift/);
  run.step(returnFromSurfaceProposal()); run.go(7); run.step(companyProposal('follow'));
  run.go(8); run.go(4);
  assert.equal(run.world().miloWaiting, undefined);
  assert.doesNotMatch(personalEnding(run.world()).introduction, /alone/);
  assert.equal(run.world().thudHome?.route, 'lift');
  run.finish();
});

test('linked custody: departing Thud sets down the borrowed seal; its owner and return promise survive collection and return', () => {
  const run = play('office');
  run.step(loanPromise()); run.step(agreement('overseer', 'handover', ['control-seal']));
  run.step(openOffice()); run.go(11); run.step(open('heart-manifold'));
  run.go(10); run.go(8); run.go(7);
  run.step(carry('control-seal', 'thud'));
  const result = run.step(homeThud());
  const seal = item(run.world(), 'control-seal');
  assert.equal(seal.room, 7);
  assert.ok(['entry', 'table', 'gate'].includes(seal.place), 'Thud leaves the seal on an actual floor anchor.');
  assert.ok(seal.position);
  assert.equal(itemOwner(run.world(), seal.id), 'overseer');
  assert.equal(sealDebt(run.world()).status, 'active');
  assert.equal(run.world().thudHome?.route, 'emergency');
  assert.match(result.changes.join(' '), /sets down.*seal/i);
  assert.ok(liftReady(run.world()), 'The harness gifted earlier stays fitted while Thud leaves.');
  run.step(carry('control-seal')); run.go(8); run.go(10);
  run.step(carry('control-seal', 'overseer'));
  assert.equal(sealDebt(run.world()).status, 'kept');
  assert.equal(sealAuthority(run.world()), false);
  run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked loan: releasing a seal obligation leaves real wired authority; returning the seal does not undo actual Heart choices', () => {
  const run = play('office');
  run.step(loanPromise()); run.step(agreement('overseer', 'handover', ['control-seal']));
  run.step(p([e({ kind: 'brace', target: 'office-register', materials: ['control-seal'] })]));
  run.step(agreement('overseer', 'release', [], sealDebt(run.world()).id));
  assert.equal(sealDebt(run.world()).status, 'released');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'overseer');
  assert.ok(sealAuthority(run.world()));
  run.step(openOffice()); run.go(11); run.step(open('heart-manifold'));
  run.step(p([e({ kind: 'tag', target: 'heart-governor', tag: 'open', enabled: false })]));
  run.go(10); run.step(detach('control-seal')); run.step(carry('control-seal', 'overseer'));
  assert.equal(sealAuthority(run.world()), false);
  assert.equal(sealDebt(run.world()).status, 'released');
  assert.ok(escapeRoutesOpen(run.world())); assert.ok(heartStopped(run.world()));
  run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked trade: exchanging the actual forged mitt for the seal transfers both owners without friendship or gate permission', () => {
  const run = play('foundry-ready');
  const mitt = run.world().things.find(t => run.world().living?.functions[t.id]?.includes('heat-guard'))!;
  assert.ok(mitt); run.go(8); run.go(10);
  assert.equal(item(run.world(), 'overseer').tags.includes('friendly'), false);
  run.step(agreement('overseer', 'trade', [mitt.id, 'control-seal']));
  assert.equal(item(run.world(), mitt.id).place, 'overseer');
  assert.equal(itemOwner(run.world(), mitt.id), 'overseer');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  assert.equal(item(run.world(), 'control-seal').place, 'player');
  assert.equal(heatGuard(run.world()), false);
  assert.equal(item(run.world(), 'office-exit').tags.includes('open'), false);
  assert.equal(item(run.world(), 'overseer').tags.includes('friendly'), false);
  run.step(openOffice()); run.go(11); run.step(open('heart-manifold'));
  run.refuse(carry(mitt.id), /here|present|room/i);
  run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked refusal: a promised seal loan can fail, then succeed and be returned without losing the earlier obligation', () => {
  const run = play('office');
  run.step(loanPromise());
  const failed = run.step(agreement('overseer', 'handover', ['control-seal']), 99);
  assert.equal(failed.success, false);
  assert.equal(sealDebt(run.world()).status, 'active');
  assert.equal(item(run.world(), 'control-seal').place, 'overseer');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'overseer');
  assert.equal(run.world().combat?.engaged.includes('overseer') ?? false, false);
  run.step(agreement('overseer', 'handover', ['control-seal']));
  assert.equal(sealDebt(run.world()).status, 'active');
  run.step(carry('control-seal', 'overseer'));
  assert.equal(sealDebt(run.world()).status, 'kept');
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked company: a borrowed seal stays with waiting Milo; returning to him restores actual authority and a shared escape', () => {
  const run = play('office');
  run.step(agreement('overseer', 'handover', ['control-seal']));
  run.step(carry('control-seal', 'milo')); run.step(waitHereProposal());
  run.step(openOffice()); run.go(11);
  assert.equal(item(run.world(), 'control-seal').room, 10);
  assert.equal(sealAuthority(run.world()), false);
  run.refuse(open('heart-manifold'), /too hot/);
  run.refuse(companyProposal('follow'), /not here|return|present/i);
  run.refuse(carry('control-seal'), /here|room|present/i);
  run.go(10); run.step(companyProposal('follow')); run.step(openOffice()); run.go(11);
  assert.equal(item(run.world(), 'control-seal').room, 'party');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'overseer');
  assert.ok(sealAuthority(run.world())); run.step(open('heart-manifold')); run.go(4);
  assert.ok(run.world().won); assert.equal(run.world().miloWaiting, undefined);
  run.finish();
});

test('linked reuse: real fitted pump wood can become a chosen lever at the lift after detaching it, without duplicating the old part', () => {
  const run = play('works-powered');
  run.refuse(carry('works-timber'), /detach|attached|fitted|occupied|cannot reach/i);
  run.step(detach('works-timber')); run.step(carry('works-timber', 'milo'));
  assert.equal(worksPowered(run.world()), false);
  run.step(open('works-exit')); run.go(8);
  run.refuse(fit('lift-winch', 'works-timber', 'pens-bar'), /flexible|metal|winch|repair/i);
  run.step(p([e({ kind: 'craft', target: '', materials: ['works-timber', 'pens-bar'], name: 'Pump-handle lever', text: 'A rigid wooden handle reinforced by my iron bar.', traits: ['portable', 'tool', 'metal', 'wooden'], place: 'player' })]));
  const lever = run.world().things.find(t => t.name === 'Pump-handle lever')!;
  assert.ok(lever); assert.ok(run.world().living!.functions[lever.id].includes('lever'));
  assert.equal(run.world().things.some(t => t.id === 'works-timber'), false);
  assert.equal(run.world().things.some(t => t.id === 'pens-bar'), false);
  run.step(fit('lift-winch', 'lift-salvage', lever.id));
  assert.ok(liftReady(run.world())); assert.equal(item(run.world(), lever.id).place, 'player');
  assert.equal(worksPowered(run.world()), false);
  run.step(open('lift-exit')); run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked help: Milo releases a temporary sluice hold on travel; returning to fit the real support restores water-powered escape', () => {
  const run = play('works-powered');
  run.step(detach('works-spar'));
  run.step(holdProposal('works-spar', 'works-sluice'));
  for (let n = 0; n < 12 && run.world().helper?.phase !== 'holding'; n++) run.step(wait);
  assert.equal(run.world().helper?.phase, 'holding');
  run.step(open('works-sluice')); assert.ok(worksPowered(run.world()));
  run.step(open('works-exit')); run.go(8);
  assert.equal(run.world().helper?.status, 'cancelled');
  assert.equal(item(run.world(), 'works-spar').place, 'milo');
  assert.equal(worksPowered(run.world()), false);
  assert.equal(liftReady(run.world()), false);
  run.go(6); run.step(open('works-sluice'));
  run.step(p([e({ kind: 'brace', target: 'works-sluice', materials: ['works-spar'] })]));
  assert.equal(run.world().attachments.filter(a => a.material === 'works-spar').length, 1);
  assert.ok(worksPowered(run.world())); run.go(8);
  assert.ok(liftReady(run.world())); run.step(open('lift-exit')); run.go(4);
  assert.ok(run.world().won); run.finish();
});

test('linked gate refusal: seal handover does not grant the Overseer’s door service; refusal can be retried without losing the seal', () => {
  const run = play('office');
  run.step(agreement('overseer', 'handover', ['control-seal']));
  const failed = run.step(openOffice(), 99);
  assert.equal(failed.success, false);
  assert.equal(item(run.world(), 'office-exit').tags.includes('open'), false);
  assert.equal(item(run.world(), 'control-seal').place, 'player');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'overseer');
  assert.equal(item(run.world(), 'overseer').tags.includes('friendly'), false);
  run.step(openOffice()); run.go(11);
  assert.equal(escapeRoutesOpen(run.world()), false);
  assert.equal(heartStopped(run.world()), false);
  run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked foundry setback: a deliberately chosen loose metal tool replaces the destroyed fitted patch; the existing mitt remains usable', () => {
  const run = play('foundry-ready');
  const mitt = run.world().things.find(t => run.world().living?.functions[t.id]?.includes('heat-guard'))!;
  run.step(damage('foundry-patch')); assert.equal(forgeReady(run.world()), false);
  run.step(fit('foundry-forge', 'foundry-tongs', 'pens-bar'));
  assert.ok(forgeReady(run.world()));
  assert.equal(run.world().attachments.some(a => a.material === 'foundry-tongs' && a.target === 'foundry-forge'), true);
  assert.equal(item(run.world(), 'pens-bar').place, 'player');
  assert.equal(canMiloFetch(run.world(), item(run.world(), 'foundry-tongs')), false);
  assert.equal(item(run.world(), mitt.id).place, 'player'); assert.ok(heatGuard(run.world()));
  run.step(open('foundry-exit')); run.go(11);
  run.step(p([e({ kind: 'tag', target: 'heart-governor', tag: 'open', enabled: false })]));
  assert.ok(heartStopped(run.world())); run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked ownership regression: the Overseer can peacefully return the player’s gifted seal after safekeeping and a return visit', () => {
  const run = play('office-authorized');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  run.step(carry('control-seal', 'overseer')); run.go(8); run.go(10);
  assert.equal(item(run.world(), 'control-seal').place, 'overseer');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  assert.equal(checkProposal(run.world(), { ...carry('control-seal'), risk: 'bold' }).ok, true, 'Force remains possible; peaceful return must also be representable.');
  // The old handover keeps its exact rule. The newly supported negotiation
  // cannot reinterpret any previously partial or refused historical action.
  run.refuse(agreement('overseer', 'handover', ['control-seal']), /hold and own/);
  const request = agreement('overseer', 'return-held', ['control-seal']);
  run.refuse({ ...request, risk: 'safe' }, /can refuse/);
  const deeds = structuredClone(run.world().living!.gifts), tags = [...item(run.world(), 'overseer').tags];
  const failed = run.step(request, 99);
  assert.equal(failed.success, false);
  assert.equal(item(run.world(), 'control-seal').place, 'overseer');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  assert.equal(run.world().combat?.engaged.includes('overseer') ?? false, false);
  const returned = run.step(request);
  assert.equal(item(run.world(), 'control-seal').place, 'player');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  assert.deepEqual(run.world().living!.gifts, deeds);
  assert.deepEqual(item(run.world(), 'overseer').tags, tags);
  assert.match(returned.changes.join(' '), /returns Control seal with permission.*remains yours/);
  assert.doesNotMatch(returned.changes.join(' '), /belongs to The Overseer/);
  assert.ok(returned.staged.beats.some(b => b.kind === 'transfer' && b.target === 'control-seal' && b.interaction?.kind === 'handover'));
  assert.ok(returned.staged.beats.some(b => b.kind === 'notice' && b.text.includes('returns Control seal')));
  run.refuse(request, /holds but does not own/);
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.finish();
});

// A second actual person/item keeps this recovery from becoming a seal-only
// special case, and tests the repair that depends on the returned material.
test('linked custody repair: Thud returns the harness he gave away so its owner can restore the manual lift', () => {
  const run = play('lift-ready');
  run.step(detach('pens-harness')); assert.equal(liftReady(run.world()), false);
  run.go(7);
  run.step(p([e({ kind: 'promise', target: 'thud', name: 'return-item', materials: ['pens-harness'], text: 'I will return this harness to you intact.' })], { risk: 'uncertain' }));
  run.step(carry('pens-harness', 'thud'));
  const debt = () => run.world().living!.debts.find(d => d.person === 'thud' && d.item === 'pens-harness')!;
  assert.equal(debt().status, 'kept');
  assert.equal(itemOwner(run.world(), 'pens-harness'), 'player');
  const result = run.step(agreement('thud', 'return-held', ['pens-harness']));
  assert.equal(item(run.world(), 'pens-harness').place, 'player');
  assert.equal(itemOwner(run.world(), 'pens-harness'), 'player');
  assert.match(result.changes.join(' '), /returns.*Harness.*remains yours/i);
  assert.equal(debt().status, 'active', 'Taking custody back really reopens the separate return promise.');
  assert.match(result.changes.join(' '), /loan is active again/);
  run.step(agreement('thud', 'release', [], debt().id));
  assert.equal(debt().status, 'released');
  run.go(8); run.step(fit('lift-winch', 'pens-harness'));
  assert.ok(liftReady(run.world())); run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('linked third-party custody: Thud returning the Overseer’s borrowed seal preserves its actual owner and return promise', () => {
  const run = play('office');
  run.step(loanPromise()); run.step(agreement('overseer', 'handover', ['control-seal']));
  run.go(8); run.go(7); run.step(carry('control-seal', 'thud'));
  const result = run.step(agreement('thud', 'return-held', ['control-seal']));
  assert.equal(item(run.world(), 'control-seal').place, 'player');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'overseer');
  assert.equal(sealDebt(run.world()).status, 'active');
  assert.match(result.changes.join(' '), /returns Control seal.*still belongs to The Overseer/);
  assert.doesNotMatch(result.changes.join(' '), /belongs to Thud/);
  run.go(8); run.go(10); run.step(carry('control-seal', 'overseer'));
  assert.equal(sealDebt(run.world()).status, 'kept');
  run.go(8); run.go(4); assert.ok(run.world().won);
  run.finish();
});

test('historical compatibility: the actual promise-success and handover-refusal retain their complete pre-fix world, save and journal', () => {
  const run = play('office');
  const action = p([loanPromise().effects[0], agreement('overseer', 'handover', ['control-seal']).effects[0]], { risk: 'uncertain', understanding: 'Borrow the seal and promise to return it.' });
  const result = run.step(action, 50);
  assert.equal(result.success, false);
  assert.equal(result.segments![0].result.success, true);
  assert.equal(result.segments![1].result.success, false);
  assert.equal(sealDebt(run.world()).status, 'active');
  assert.equal(item(run.world(), 'control-seal').place, 'overseer');
  const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  // Captured from the unchanged production rules before adding return-held.
  assert.equal(hash(run.world()), '8740dfda2a906f4f9289885b18e87810e1fe375e9fbece5752e34dca0b38f31f');
  assert.equal(hash(readJourney(run.save())!.memory), 'e4c7624602cf9cb9465ad7e043bff6845d0c3368c5f327b3b8781d62d71174ed');
  assert.equal(hash(run.save()), 'c8ba20ceaf7abe5ff9e55b3ee0f0fe58aa8cf3384aa27683effc6f6d766757fb');
  run.finish();
});


test('injected AI transport: the real safekeeping request preserves return-held meaning and resolves the owner-correct pickup', async () => {
  const run = play('office-authorized');
  run.step(carry('control-seal', 'overseer')); run.go(8); run.go(10);
  const save = run.save(), raw = JSON.stringify(save);
  const text = 'Ask the Overseer to return my own control seal from safekeeping.';
  const expected = agreement('overseer', 'return-held', ['control-seal']);
  expected.understanding = 'Ask the Overseer to return my own control seal.';
  const compact = {
    ...expected, firstAction: text, queuedActions: [],
    effects: expected.effects.map(effect => Object.fromEntries(['kind', ...wireFields[effect.kind]].map(field => [field, effect[field as keyof typeof effect]]))),
  };
  let calls = 0; journeyAiInternals.clearCache();
  const response = await handleJourney(new Request('https://delveworn.app/api/living-dungeon/journey', {
    method: 'POST', headers: { origin: 'https://delveworn.app', 'content-type': 'application/json' },
    body: JSON.stringify({ save, text, requestId: 'lower-followup-return-held', sequenceContinuation: false }),
  }), {
    // Synthetic credential plus injected local response: no external fetch,
    // paid model, user account, transcription or speech service is contacted.
    env: { LIVING_DUNGEON_AI_ENABLED: 'true', OPENAI_API_KEY: 'test-only' },
    authorize: async () => 'allowed',
    fetchImpl: async (_url, init) => {
      calls++;
      const body = JSON.parse(String(init?.body)), input = JSON.parse(providerInputText(body));
      assert.equal(input.playerAttempt, text);
      assert.equal(input.world.livingRules.itemOwners['control-seal'], 'player');
      assert.equal(input.world.things.find((thing: {id: string}) => thing.id === 'control-seal').place, 'overseer');
      assert.match(providerInstructionsText(body), /name return-held/);
      return Response.json({ status: 'completed', output_text: JSON.stringify(compact) });
    },
  });
  const reply = await response.json();
  assert.equal(response.status, 200); assert.equal(reply.source, 'ai', JSON.stringify(reply));
  assert.equal(calls, 1, 'A valid custody request must not be rewritten or replaced by an invented gift.');
  assert.deepEqual(reply.queuedActions, []);
  assert.deepEqual(reply.proposal.effects, expected.effects);
  assert.equal(reply.proposal.understanding, expected.understanding);
  assert.equal(reply.proposal.risk, 'uncertain');
  assert.equal(JSON.stringify(save), raw, 'Interpreting the request never executes it or changes the source save.');
  const result = run.step(reply.proposal);
  assert.match(result.changes.join(' '), /returns Control seal with permission.*remains yours/);
  assert.equal(item(run.world(), 'control-seal').place, 'player');
  assert.equal(itemOwner(run.world(), 'control-seal'), 'player');
  run.finish();
});
