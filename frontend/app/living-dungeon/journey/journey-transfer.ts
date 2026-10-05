import { restoreSave, type Save } from './engine';
import { HEART_SCENARIO } from './heart-rooms';
import { DEEPER_SCENARIO, EXPEDITION_SCENARIO, SIDE_SCENARIO } from './side-trip';
import { SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY } from './save-keys';

export const JOURNEY_TRANSFER_FORMAT = 'living-dungeon-backup';
export const MAX_TRANSFER_BYTES = 24 * 1024 * 1024;
export const MAX_TRANSFER_ENTRIES = 40;
export const MAX_TRANSFER_RAW_BYTES = 2 * 1024 * 1024;
export const JOURNEY_TRANSFER_SLOTS = [
  { key: SAVE_KEY, name: 'Original four-room journey', href: '/living-dungeon/archive/original' },
  { key: GUIDE_SAVE_KEY, name: 'Practice from the beginning', href: '/living-dungeon/learn' },
  { key: EXPEDITION_SAVE_KEY, name: 'Echo and the supply alcove', href: '/living-dungeon/adventure' },
  { key: DEEPER_SAVE_KEY, name: 'Below Echo', href: '/living-dungeon/deeper' },
  { key: HEART_SAVE_KEY, name: 'Heart journey', href: '/living-dungeon/heart' },
  { key: SIDE_SAVE_KEY, name: 'Supply alcove practice', href: '/living-dungeon/side-trip' },
  { key: OPENING_SAVE_KEY, name: 'Test opening', href: '/living-dungeon/opening' },
  { key: CAMPAIGN_SAVE_KEY, name: 'The Living Dungeon', href: '/living-dungeon' },
] as const;
export type JourneyTransferEntry = { key: string; raw: string };
export type JourneyTransfer = { format: typeof JOURNEY_TRANSFER_FORMAT; version: 1; entries: JourneyTransferEntry[] };
type ReadStorage = Pick<Storage, 'getItem' | 'key' | 'length'>;
type WriteStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export type TransferPreview = { key: string; name: string; status: 'new' | 'identical' | 'conflict' }[];
const bytes = (value: string) => new TextEncoder().encode(value).byteLength;
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const exactKeys = (value: Record<string, unknown>, keys: string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
export function transferSlot(key: string) {
  return JOURNEY_TRANSFER_SLOTS.find(slot => key === slot.key || [":ending:", ":before-paths:"].some(suffix => key.startsWith(`${slot.key}${suffix}`) && /^[\w-]{8,80}:\d{1,6}$/.test(key.slice(slot.key.length + suffix.length))));
}
export function transferEntryName(key: string) {
  const slot = transferSlot(key);
  return slot ? `${slot.name}${key === slot.key ? '' : key.startsWith(`${slot.key}:before-paths:`) ? ' · before new paths' : ' · completed ending'}` : 'Unrecognized journey';
}
/** Export only known game slots. Raw strings, even unreadable ones, are kept
 * byte-for-byte. No account data, preferences or unrelated games are read. */
export function exportJourneyTransfer(storage: ReadStorage): JourneyTransfer {
  const keys: string[] = JOURNEY_TRANSFER_SLOTS.map(slot => slot.key);
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key && transferSlot(key) && !keys.includes(key)) keys.push(key);
  }
  const entries: JourneyTransferEntry[] = [];
  for (const key of keys) {
    const raw = storage.getItem(key);
    if (raw === null) continue;
    if (bytes(raw) > MAX_TRANSFER_RAW_BYTES) throw new Error(`${transferEntryName(key)} is too large for this backup. Nothing was changed; keep playing in Safari and keep its saved data.`);
    entries.push({ key, raw });
    if (entries.length > MAX_TRANSFER_ENTRIES) throw new Error('There are too many saved endings for this backup. Nothing was changed; keep the original browser data.');
  }
  const bundle: JourneyTransfer = { format: JOURNEY_TRANSFER_FORMAT, version: 1, entries };
  if (bytes(JSON.stringify(bundle)) > MAX_TRANSFER_BYTES) throw new Error('These journeys are too large for one backup. Nothing was changed; keep the original browser data.');
  return bundle;
}
function matchesSlot(key: string, save: Save) {
  if ((key === CAMPAIGN_SAVE_KEY) !== (save.campaignVersion === 1)) return false;
  if (key === CAMPAIGN_SAVE_KEY || key === OPENING_SAVE_KEY) return save.version === 16 && save.scenario === HEART_SCENARIO && !save.origin;
  if (save.version === 16) return false;
  const expected = key === HEART_SAVE_KEY ? HEART_SCENARIO : key === DEEPER_SAVE_KEY ? DEEPER_SCENARIO : key === EXPEDITION_SAVE_KEY ? EXPEDITION_SCENARIO : key === SIDE_SAVE_KEY ? SIDE_SCENARIO : undefined;
  return save.scenario === expected;
}
/** Imports must be valid replayable saves in the slot they came from. Export
 * intentionally has no such requirement, so damaged originals can be kept. */
export function parseJourneyTransfer(raw: string): JourneyTransfer {
  if (bytes(raw) > MAX_TRANSFER_BYTES) throw new Error('This backup is too large to restore. Nothing was changed.');
  let value: unknown;
  try { value = JSON.parse(raw); } catch { throw new Error('Choose a Living Dungeon backup JSON file. Nothing was changed.'); }
  if (!record(value) || !exactKeys(value, ['format', 'version', 'entries']) || value.format !== JOURNEY_TRANSFER_FORMAT || value.version !== 1 || !Array.isArray(value.entries) || value.entries.length > MAX_TRANSFER_ENTRIES) throw new Error('This is not a supported Living Dungeon backup. Nothing was changed.');
  const seen = new Set<string>();
  for (const entry of value.entries) {
    if (!record(entry) || !exactKeys(entry, ['key', 'raw']) || typeof entry.key !== 'string' || typeof entry.raw !== 'string' || bytes(entry.raw) > MAX_TRANSFER_RAW_BYTES) throw new Error('This backup contains an invalid entry. Nothing was changed.');
    const slot = transferSlot(entry.key);
    if (!slot || seen.has(entry.key)) throw new Error('This backup contains an unknown or repeated journey slot. Nothing was changed.');
    seen.add(entry.key);
    let save: Save;
    try { save = JSON.parse(entry.raw) as Save; } catch { throw new Error(`${transferEntryName(entry.key)} cannot be read. Keep this backup and the original browser data; automatic restore is unavailable. Nothing was changed.`); }
    const world = restoreSave(save);
    if (!world || !matchesSlot(slot.key, save)) throw new Error(`${transferEntryName(entry.key)} is unreadable or belongs to a different journey. Keep the backup and original browser data. Nothing was changed.`);
    if (entry.key.startsWith(`${slot.key}:before-paths:`) && (save.discoveryVersion || entry.key !== `${slot.key}:before-paths:${save.runId}:${world.turn}`)) throw new Error("An earlier copy does not match its saved identity. Nothing was changed.");
    if (entry.key.startsWith(`${slot.key}:ending:`) && (!world.won || entry.key !== `${slot.key}:ending:${save.runId}:${world.turn}`)) throw new Error('A completed ending does not match its saved identity. Nothing was changed.');
  }
  return value as JourneyTransfer;
}
export function previewJourneyTransfer(storage: Pick<Storage, 'getItem'>, bundle: JourneyTransfer): TransferPreview {
  return bundle.entries.map(entry => {
    const current = storage.getItem(entry.key);
    return { key: entry.key, name: transferEntryName(entry.key), status: current === null ? 'new' : current === entry.raw ? 'identical' : 'conflict' };
  });
}
/** Synchronous preflight and rollback: existing values are never written.
 * Recheck at confirmation, since another tab can change a previewed slot. */
export function restoreJourneyTransfer(storage: WriteStorage, bundle: JourneyTransfer) {
  const checked = parseJourneyTransfer(JSON.stringify(bundle));
  const preview = previewJourneyTransfer(storage, checked);
  if (preview.some(entry => entry.status === 'conflict')) throw new Error('A different journey is already saved here. No journeys were restored or replaced.');
  const additions = checked.entries.filter(entry => preview.find(item => item.key === entry.key)?.status === 'new');
  const attempted: JourneyTransferEntry[] = [];
  try {
    for (const entry of additions) {
      if (storage.getItem(entry.key) !== null) throw new Error('A journey changed after the preview.');
      attempted.push(entry);
      storage.setItem(entry.key, entry.raw);
      if (storage.getItem(entry.key) !== entry.raw) throw new Error('A journey could not be saved.');
    }
  } catch {
    let rollbackFailed = false;
    for (const entry of attempted.reverse()) {
      try {
        const current = storage.getItem(entry.key);
        if (current === entry.raw) storage.removeItem(entry.key);
        else if (current !== null) rollbackFailed = true;
        if (storage.getItem(entry.key) !== null) rollbackFailed = true;
      } catch { rollbackFailed = true; }
    }
    throw new Error(rollbackFailed
      ? 'Restore stopped. Existing journeys were not replaced, but some new copies could not be removed. Keep the backup and check your journeys before trying again.'
      : 'Restore could not finish. The new copies were removed and existing journeys were not changed. Keep the backup and try again when storage is available.');
  }
  return { added: additions.length, unchanged: checked.entries.length - additions.length };
}
