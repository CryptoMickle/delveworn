import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import captured from './fixtures/creative-materials-live.json';
import historical from './fixtures/playback-baseline.json';
import { resolve, restoreSave, type Proposal, type Save, type Thing } from '../app/living-dungeon/journey/engine';
import { stageRoomTurn } from '../app/living-dungeon/journey/interaction-staging';
import { beatDuration, type RoomBeat } from '../app/living-dungeon/journey/room-events';
import { walkDuration } from '../app/living-dungeon/journey/navigation';
import { placementStep } from './fixtures/object-placement';

const hash = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const record = captured.records[1];

test('the captured sluice-support swap loses idle dwell without losing one frame, route, receipt or journal fact', () => {
  const save = record.save as unknown as Save, proposal = record.reply.proposal as Proposal;
  const raw = JSON.stringify(save), before = restoreSave(save)!;
  const outcome = resolve(before, proposal, 0), moment = stageRoomTurn(before, proposal, outcome);
  assert.ok(outcome.success);
  assert.equal(hash(moment), 'bc1afe165a9722549067887599b2b0dcb5e79e666627990c01702f178ef10fd6', 'The complete pre-fix sequence and physical frames must stay byte-for-byte equivalent.');
  assert.equal(hash(restoreSave(placementStep(save, proposal))), historical.measurements[1].worldHash);
  assert.equal(JSON.stringify(save), raw);
  const tools = moment.beats.filter(beat => beat.kind === 'notice' && beat.interaction?.kind === 'tool');
  assert.deepEqual(tools.map(beat => beat.interaction!.gesture), ['detach', 'brace']);
  for (const beat of tools) {
    assert.ok(beat.interaction!.materials!.length > 0);
    assert.ok(beatDuration(beat) <= 1000, 'A routine accepted material use should not linger like a major consequence.');
  }
  for (const beat of moment.beats) {
    if (beat.route) assert.equal(beatDuration(beat), walkDuration(beat.route) + 40);
    if (beat.kind === 'open' || beat.kind === 'closed') assert.equal(beatDuration(beat), 1200);
  }
  assert.ok(moment.beats.reduce((total, beat) => total + beatDuration(beat), 0) <= historical.measurements[1].calculatedPlaybackMs * .7);
});

test('short routine uses require accepted tool evidence and leave consequence, dialogue and repair dwell intact', () => {
  const material: Thing = { id: 'rope', name: 'Coil of rope', kind: 'object', place: 'player', room: 'party', tags: ['portable', 'flexible'], description: 'A real carried line.' };
  const base: RoomBeat = { kind: 'notice', target: 'door', name: 'Gate', point: { left: 70, top: 50 }, text: 'The support changes.' };
  const tool = { kind: 'tool' as const, actor: 'player', target: 'door', materials: [material], gesture: 'brace' };
  for (const gesture of ['brace', 'connect', 'detach']) assert.ok(beatDuration({ ...base, interaction: { ...tool, gesture } }) <= 1000);
  for (const gesture of ['steady', 'unshackle', 'sound', 'muffle', 'break-wall']) assert.equal(beatDuration({ ...base, interaction: { ...tool, gesture } }), 1800);
  assert.equal(beatDuration(base), 1800);
  assert.equal(beatDuration({ ...base, interaction: { ...tool, materials: [] } }), 1800);
  assert.equal(beatDuration({ ...base, interaction: { ...tool, materials: undefined } }), 1800);
  for (const kind of ['repair', 'read', 'contact', 'craft'] as const) assert.equal(beatDuration({ ...base, interaction: { ...tool, kind } }), 1800);
  for (const kind of ['damage', 'miss', 'report', 'craft', 'fire'] as const) assert.equal(beatDuration({ ...base, kind, interaction: tool }), 1800);
  for (const kind of ['speech', 'interrupted'] as const) assert.equal(beatDuration({ ...base, kind, interaction: tool }), 3500);
});

test('a refused attempt keeps its failure receipt and never claims the successful tool uses happened', () => {
  const save = record.save as unknown as Save, before = restoreSave(save)!;
  const proposal = { ...record.reply.proposal, risk: 'bold' } as Proposal;
  const raw = JSON.stringify(save), outcome = resolve(before, proposal, 99);
  assert.equal(outcome.success, false);
  const moment = stageRoomTurn(before, proposal, outcome);
  assert.ok(moment.beats.some(beat => beat.kind === 'miss'));
  assert.ok(!moment.beats.some(beat => beat.interaction?.kind === 'tool' && ['brace', 'connect', 'detach'].includes(beat.interaction.gesture ?? '')));
  for (const beat of moment.beats.filter(beat => beat.kind === 'miss')) assert.equal(beatDuration(beat), 1800);
  assert.equal(JSON.stringify(save), raw);
});
