import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve, restoreSave, type World } from '../app/living-dungeon/journey/engine';
import { newCampaignSave } from '../app/living-dungeon/journey/side-trip';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { roomTurn } from '../app/living-dungeon/journey/room-events';
import { floorDistance } from '../app/living-dungeon/journey/navigation';
import { effect as e, proposal as p } from './fixtures/journey';
const world = () => restoreSave(newCampaignSave())!;
const strike = p([e({ kind: 'strike', target: 'gary' })], { risk: 'uncertain' });
const burn = (w: World) => { w.turn = 1; w.combat = { health: {}, disarmed: [], engaged: [], surrendered: [], openingTurn: null, burns: { gary: { litAt: 0 } } }; };

test('the committed sword swing is distinct from the actual impact and follows approach', () => {
  const before = world(), result = resolve(before, strike, 0), stage = stageRoomTurn(before, strike, result);
  const approach = stage.beats.findIndex(b => b.kind === 'approach' && b.target === 'player');
  const swing = stage.beats.findIndex(b => b.kind === 'strike'), damage = stage.beats.findIndex(b => b.kind === 'damage' && b.target === 'gary');
  assert.ok(approach >= 0 && swing > approach && damage > swing);
  assert.equal(stage.beats[swing].source, 'player'); assert.equal(stage.beats[swing].weapon, 'equipped-sword');
  assert.equal(stage.beats[damage].cause, 'melee'); assert.equal(stage.beats[damage].source, 'player');
  assert.equal(stage.beats[damage].weapon, 'equipped-sword');
  assert.ok(floorDistance(stage.beats[swing].from!, stage.beats[swing].point) <= 12.1);
  const reply = stage.beats.find(b => b.kind === 'damage' && b.target === 'player')!;
  assert.equal(reply.cause, 'melee'); assert.equal(reply.source, 'gary'); assert.equal(reply.weapon, undefined);
});

test('a missed swing still has a swing beat and never invents an impact on its target', () => {
  const before = world(), result = resolve(before, strike, 99), beats = stageRoomTurn(before, strike, result).beats;
  assert.equal(result.success, false);
  assert.equal(beats.filter(b => b.kind === 'strike').length, 1);
  assert.ok(!beats.some(b => b.kind === 'damage' && b.target === 'gary'));
  assert.ok(beats.findIndex(b => b.kind === 'strike') < beats.findIndex(b => b.kind === 'miss'));
});

test('fire damage is not a sword impact, including after a failed attack', () => {
  for (const [proposal, roll] of [[p([e({ kind: 'wait' })]), 0], [strike, 99]] as const) {
    const before = world(); burn(before);
    const result = resolve(before, proposal, roll), beats = roomTurn(before, proposal, result).beats;
    const damage = beats.find(b => b.kind === 'damage' && b.target === 'gary')!;
    assert.equal(damage.cause, 'fire'); assert.equal(damage.weapon, undefined); assert.equal(damage.source, undefined);
    assert.equal(beats.some(b => b.kind === 'strike'), roll === 99);
  }
});

test('an improvised weapon keeps its material identity and a thrown hit stays a projectile impact', () => {
  const before = world(), swing = p([e({ kind: 'strike', target: 'gary', materials: ['planks'] })], { risk: 'uncertain' });
  const result = resolve(before, swing, 0), beats = roomTurn(before, swing, result).beats;
  assert.equal(result.success, true);
  assert.equal(beats.find(b => b.kind === 'strike')?.weapon, 'planks');
  assert.equal(beats.find(b => b.kind === 'damage' && b.target === 'gary')?.item?.id, 'planks');
  const thrown = p([e({ kind: 'throw', target: 'gary', materials: ['torch'] })], { risk: 'uncertain' });
  const impact = roomTurn(before, thrown, resolve(before, thrown, 0)).beats.find(b => b.kind === 'damage' && b.target === 'gary')!;
  assert.equal(impact.cause, 'throw'); assert.equal(impact.weapon, 'torch'); assert.equal(impact.source, 'player');
});

test('invalid, uncommitted attacks produce no strike beat', () => {
  const before = world(); before.things.find(t => t.id === 'player')!.tags.push('bound');
  assert.throws(() => resolve(before, strike, 0), /Free yourself/);
  assert.ok(!roomTurn(before, strike, { world: before, success: false, changes: [] }).beats.some(b => b.kind === 'strike'));
});
