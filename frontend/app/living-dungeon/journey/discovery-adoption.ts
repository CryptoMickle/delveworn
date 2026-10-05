import { restoreSave, type Save } from "./engine";
import { adoptDiscoverySave } from "./discovery-rules";
import { prepareSave } from "./save-commit";

type JourneyStorage = Pick<Storage, "getItem" | "setItem">;
export const beforePathsKey = (key: string, save: Save) => `${key}:before-paths:${save.runId}:${restoreSave(save)?.turn}`;

/** Exact historical backup precedes the explicit future boundary. No source
 * event is rewritten, and a failed backup leaves the live journey untouched. */
export function commitDiscoveryAdoption(storage: JourneyStorage, key: string, expectedRaw: string) {
  if (storage.getItem(key) !== expectedRaw) throw new Error("This journey changed in another tab. Reload before adding paths.");
  const source = JSON.parse(expectedRaw) as Save;
  if (source.discoveryVersion) throw new Error("These paths are already part of this journey.");
  const prepared = prepareSave(adoptDiscoverySave(source));
  if (!prepared.ok) throw new Error(prepared.message);
  const backupKey = beforePathsKey(key, source), backup = storage.getItem(backupKey);
  if (backup !== null && backup !== expectedRaw) throw new Error("A different earlier copy exists here. Download your saved games before adding paths.");
  if (backup === null) storage.setItem(backupKey, expectedRaw);
  if (storage.getItem(backupKey) !== expectedRaw) throw new Error("The earlier copy could not be kept safely. Your journey is unchanged.");
  if (storage.getItem(key) !== expectedRaw) throw new Error("This journey changed in another tab. Reload before adding paths.");
  storage.setItem(key, prepared.raw);
  if (storage.getItem(key) !== prepared.raw) throw new Error("The new paths could not be saved. Your exact earlier copy is kept in Saved games backups.");
  return { ...prepared, backupKey };
}
