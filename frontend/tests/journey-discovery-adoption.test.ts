import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreSave, saveEventCount, type Save } from '../app/living-dungeon/journey/engine';
import { commitDiscoveryAdoption, beforePathsKey } from '../app/living-dungeon/journey/discovery-adoption';
import { exportJourneyTransfer, parseJourneyTransfer, restoreJourneyTransfer, transferEntryName, JOURNEY_TRANSFER_FORMAT } from '../app/living-dungeon/journey/journey-transfer';
import { CAMPAIGN_SAVE_KEY, HEART_SAVE_KEY } from '../app/living-dungeon/journey/save-keys';
import { campaignSceneSave } from './fixtures/campaign';

function historical(): Save {
  const save = campaignSceneSave('stores-repaired');
  delete save.discoveryVersion; delete save.discoveryEntries;
  save.runId = 'synthetic-before-paths-history';
  assert.ok(restoreSave(save)); return save;
}
function storage(initial: [string, string][] = []) {
  const data = new Map(initial), writes: string[] = [], reads: string[] = [];
  return {
    data, writes, reads, get length() { return data.size; }, key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => { reads.push(key); return data.get(key) ?? null; },
    setItem: (key: string, raw: string) => { writes.push(key); data.set(key, raw); },
    removeItem: (key: string) => { data.delete(key); },
  };
}
const rawHistory = () => JSON.stringify(historical(), null, 2) + '\n';

test('adding paths first preserves exact historical bytes and marks the future after all previous events', () => {
  const raw = rawHistory(), before = restoreSave(JSON.parse(raw))!, source = storage([[CAMPAIGN_SAVE_KEY, raw], [HEART_SAVE_KEY, 'untouched'], ['account-token', 'not-game-data']]);
  const added = commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw);
  assert.deepEqual(source.writes, [added.backupKey, CAMPAIGN_SAVE_KEY]);
  assert.equal(source.getItem(added.backupKey), raw, 'Formatting and the original final newline are retained verbatim.');
  assert.equal(source.getItem(CAMPAIGN_SAVE_KEY), added.raw); assert.equal(added.save.discoveryVersion, 1);
  assert.equal(added.save.discoveryEntries, saveEventCount(JSON.parse(raw)));
  const after = restoreSave(added.save)!;
  for (const field of ['turn', 'room', 'won', 'agreements', 'opening', 'campaign', 'combat'] as const) assert.deepEqual(after[field], before[field], field);
  assert.deepEqual(after.things.filter(item => before.things.some(old => old.id === item.id)), before.things);
  assert.deepEqual(restoreSave(JSON.parse(source.getItem(added.backupKey)!)), before);
  assert.equal(source.getItem(HEART_SAVE_KEY), 'untouched'); assert.ok(!source.reads.includes('account-token'));
});

test('a stale tab or conflicting historical backup stops before any write', () => {
  const raw = rawHistory(), key = beforePathsKey(CAMPAIGN_SAVE_KEY, JSON.parse(raw));
  for (const initial of [[[CAMPAIGN_SAVE_KEY, 'newer-other-tab-save']], [[CAMPAIGN_SAVE_KEY, raw], [key, 'different-earlier-copy']]] as [string, string][][]) {
    const source = storage(initial), snapshot = [...source.data];
    assert.throws(() => commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw), /changed in another tab|different earlier copy/);
    assert.deepEqual([...source.data], snapshot); assert.deepEqual(source.writes, []);
  }
});

test('an identical existing backup is reused and never replaced', () => {
  const raw = rawHistory(), key = beforePathsKey(CAMPAIGN_SAVE_KEY, JSON.parse(raw)), source = storage([[CAMPAIGN_SAVE_KEY, raw], [key, raw]]);
  const added = commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw);
  assert.equal(added.backupKey, key); assert.deepEqual(source.writes, [CAMPAIGN_SAVE_KEY]); assert.equal(source.getItem(key), raw);
  assert.throws(() => commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, added.raw), /already part/);
  assert.equal(source.getItem(key), raw); assert.deepEqual(source.writes, [CAMPAIGN_SAVE_KEY]);
});

test('backup quota failures and dropped backup writes leave the live journey byte identical', () => {
  const raw = rawHistory(), key = beforePathsKey(CAMPAIGN_SAVE_KEY, JSON.parse(raw));
  for (const failure of ['throw', 'drop'] as const) {
    const source = storage([[CAMPAIGN_SAVE_KEY, raw]]), original = source.setItem;
    source.setItem = (writeKey, value) => { if (writeKey === key) { if (failure === 'throw') throw new Error('synthetic backup quota'); return; } original(writeKey, value); };
    assert.throws(() => commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw), /quota|earlier copy could not/);
    assert.equal(source.getItem(CAMPAIGN_SAVE_KEY), raw); assert.ok(!source.writes.includes(CAMPAIGN_SAVE_KEY));
  }
});

test('a newer live save appearing while the backup is written is not overwritten', () => {
  const raw = rawHistory(), key = beforePathsKey(CAMPAIGN_SAVE_KEY, JSON.parse(raw)), source = storage([[CAMPAIGN_SAVE_KEY, raw]]), original = source.setItem;
  source.setItem = (writeKey, value) => { original(writeKey, value); if (writeKey === key) source.data.set(CAMPAIGN_SAVE_KEY, 'other-tab-newer-save'); };
  assert.throws(() => commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw), /changed in another tab/);
  assert.equal(source.getItem(CAMPAIGN_SAVE_KEY), 'other-tab-newer-save'); assert.equal(source.getItem(key), raw);
  assert.deepEqual(source.writes, [key]);
});

test('failed, partial and silently dropped live writes all retain the exact recoverable original', () => {
  const raw = rawHistory(), key = beforePathsKey(CAMPAIGN_SAVE_KEY, JSON.parse(raw));
  for (const failure of ['throw', 'partial', 'drop'] as const) {
    const source = storage([[CAMPAIGN_SAVE_KEY, raw]]), original = source.setItem;
    source.setItem = (writeKey, value) => {
      if (writeKey === CAMPAIGN_SAVE_KEY) {
        if (failure === 'drop') return;
        if (failure === 'partial') original(writeKey, value);
        throw new Error('synthetic live quota');
      }
      original(writeKey, value);
    };
    assert.throws(() => commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw), /quota|could not be saved/);
    assert.equal(source.getItem(key), raw); assert.ok(restoreSave(JSON.parse(source.getItem(key)!)));
    if (failure !== 'partial') assert.equal(source.getItem(CAMPAIGN_SAVE_KEY), raw);
    else assert.equal(JSON.parse(source.getItem(CAMPAIGN_SAVE_KEY)!).discoveryVersion, 1);
  }
});

test('historical copies and the new live journey safely export and restore without account data', () => {
  const raw = rawHistory(), source = storage([[CAMPAIGN_SAVE_KEY, raw], ['account-token', 'secret-unrelated']]);
  const added = commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw);
  const bundle = exportJourneyTransfer(source);
  assert.equal(bundle.entries.length, 2); assert.equal(bundle.entries.find(entry => entry.key === added.backupKey)?.raw, raw);
  assert.match(transferEntryName(added.backupKey), /before new paths/); assert.ok(!source.reads.includes('account-token'));
  const parsed = parseJourneyTransfer(JSON.stringify(bundle)), destination = storage();
  assert.deepEqual(restoreJourneyTransfer(destination, parsed), { added: 2, unchanged: 0 });
  assert.equal(destination.getItem(added.backupKey), raw); assert.equal(destination.getItem(CAMPAIGN_SAVE_KEY), added.raw);
  for (const entry of destination.data.values()) assert.ok(restoreSave(JSON.parse(entry)));
});

test('forged historical backup identities and post-adoption copies cannot masquerade as the earlier save', () => {
  const raw = rawHistory(), source = storage([[CAMPAIGN_SAVE_KEY, raw]]), added = commitDiscoveryAdoption(source, CAMPAIGN_SAVE_KEY, raw);
  const pack = (key: string, value: string) => JSON.stringify({ format: JOURNEY_TRANSFER_FORMAT, version: 1, entries: [{ key, raw: value }] });
  assert.throws(() => parseJourneyTransfer(pack(added.backupKey.replace(/:\d+$/, ':99999'), raw)), /earlier copy does not match/);
  assert.throws(() => parseJourneyTransfer(pack(added.backupKey, added.raw)), /earlier copy does not match/);
  assert.throws(() => parseJourneyTransfer(pack(added.backupKey.replace('before-paths', 'account-token'), raw)), /unknown/);
});
