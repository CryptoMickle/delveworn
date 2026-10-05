import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceCommand } from '../app/living-dungeon/journey/voice-commands';
import { ALCOVE, DEEPER_ROOMS, ROOMS } from '../app/living-dungeon/journey/rooms';
import { HEART_ROOMS } from '../app/living-dungeon/journey/heart-rooms';
import { DISCOVERY_ROOMS } from '../app/living-dungeon/journey/discovery-rooms';

const rooms = [...ROOMS, ALCOVE, ...Object.values(DEEPER_ROOMS), ...Object.values(HEART_ROOMS), ...Object.values(DISCOVERY_ROOMS)];
test('every named journey room retains checked travel instead of becoming a local floor walk', () => {
  assert.equal(rooms.length, 15);
  for (const room of rooms) for (const verb of ['Go', 'Walk', 'Move']) {
    assert.equal(parseVoiceCommand(`${verb} to ${room.name}`), null, `${verb} to ${room.name}`);
    assert.equal(parseVoiceCommand(`Hey Tilly, please ${verb.toLowerCase()} to ${room.name} with Milo please.`), null, room.name);
  }
  assert.equal(parseVoiceCommand('Go back to the Watch Room'), null);
});
test('natural room names and travel conditions also retain the whole checked request', () => {
  for (const destination of [
    'watchroom', 'guard room', "Kevin's storeroom", "quartermaster's stores", 'archive', 'threshold', 'supply closet',
    'works', 'waterworks', 'pens', 'animal pens', 'lift', 'elevator', 'foundry', 'office', 'overseer office',
    'heart', 'heart chamber', 'undercroft', 'cellar', 'basement', 'river', 'safari', 'savanna', 'Kenyan safari', 'Kenyan savanna',
    'stone passage', 'mouth passage', 'court', 'royal court', "king's court", "queen's court", 'surface', 'outside', 'home',
  ]) {
    for (const suffix of ['', ' with Milo', ' without Milo', ' together', ' alone', ' again now', ' via the lift']) {
      assert.equal(parseVoiceCommand(`Go to the ${destination}${suffix}`), null, destination + suffix);
    }
  }
});
test('local people and objects still allow free walking without spending a journey turn', () => {
  for (const target of ['Gary', 'Milo', 'Kevin', 'the Witness', 'Echo', 'Thud', 'the Overseer', 'the Rune Keeper', 'King Aldren', 'Queen Iona', 'the brass bell', 'the forge tongs', 'the heart manifold', 'the Heart governor', 'the stone face', 'the mouth', 'the crown']) {
    assert.deepEqual(parseVoiceCommand(`Walk to ${target}`), { kind: 'walk', target: target.toLowerCase().replace(/^the /, '') }, target);
  }
  assert.deepEqual(parseVoiceCommand('Go closer to Gary'), { kind: 'walk', target: 'gary' });
  assert.deepEqual(parseVoiceCommand('Walk over to Milo'), { kind: 'walk', target: 'milo' });
  assert.deepEqual(parseVoiceCommand('Look at the Heart governor'), { kind: 'inspect', target: 'heart governor' });
});
test('travel changes preserve voice stop, queue and playback controls', () => {
  for (const [request, kind] of [['Stop walking', 'stop'], ['Pause queue', 'pause-queue'], ['Resume my queue', 'resume-queue'], ['Clear queued actions', 'clear-queue'], ['Show my queue', 'show-queue'], ['Repeat your reply', 'repeat'], ['Read the full reply', 'details'], ['End voice play', 'end'], ['Back to the room', 'room']]) {
    assert.equal(parseVoiceCommand(request)?.kind, kind, request);
  }
  for (const request of ['Walk to Gary then go to the river', 'Move to the heart if Milo follows', 'Go to the lift and then the foundry']) assert.equal(parseVoiceCommand(request), null, request);
});
