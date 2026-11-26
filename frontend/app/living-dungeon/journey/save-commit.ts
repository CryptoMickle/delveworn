import { restoreSave, saveEventCount, type Save, type World } from "./engine";
import { compactSave } from "./save-archive";

// Leave space below the API's 1 MB request limit for the idea and clarification.
export const MAX_SAVED_BYTES = 975_000;
export const MAX_JOURNAL_EVENTS = 10_000;
export const JOURNAL_FULL = "This journey’s journal is full. Your last saved room is safe. Download your journey before starting another approach.";
type SavePreparation<Replay> = { ok: true; save: Save; raw: string; replay: Replay } | { ok: false; message: string };
export type PreparedSave = SavePreparation<World>;

// The active journey needs the world and journal summary together. Let it
// derive both during validation rather than replaying again after each commit.
export function prepareSave(next: Save): PreparedSave;
export function prepareSave<Replay>(next: Save, read: (save: Save) => Replay | null): SavePreparation<Replay>;
export function prepareSave<Replay>(next: Save, read?: (save: Save) => Replay | null): SavePreparation<Replay | World> {
  try {
    if (saveEventCount(next) > MAX_JOURNAL_EVENTS) return { ok: false, message: JOURNAL_FULL };
    const save = compactSave(next), raw = JSON.stringify(save);
    if (new TextEncoder().encode(raw).byteLength > MAX_SAVED_BYTES || (save.archive?.strings.length ?? 0) > 50_000) return { ok: false, message: JOURNAL_FULL };
    const replay = read ? read(save) : restoreSave(save);
    if (replay === null) throw new Error("unreadable journal");
    return { ok: true, save, raw, replay };
  } catch {
    return { ok: false, message: "That change could not be saved safely. Your previous room is unchanged. You can download your journey and try another idea." };
  }
}
