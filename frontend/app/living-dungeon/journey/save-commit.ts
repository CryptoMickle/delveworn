import { restoreSave, type Save } from "./engine";
import { compactSave } from "./save-archive";

// Leave space below the API's 1 MB request limit for the idea and clarification.
export const MAX_SAVED_BYTES = 975_000;
export const MAX_JOURNAL_EVENTS = 10_000;
export const JOURNAL_FULL = "This journey’s journal is full. Your last saved room is safe. Download your journey before starting another approach.";
export type PreparedSave = { ok: true; save: Save; raw: string } | { ok: false; message: string };
export function prepareSave(next: Save): PreparedSave {
  try {
    if (next.entries.length + (next.archive?.events.length ?? 0) + (next.origin?.entries.length ?? 0) + (next.origin?.archive?.events.length ?? 0) > MAX_JOURNAL_EVENTS) return { ok: false, message: JOURNAL_FULL };
    const save = compactSave(next), raw = JSON.stringify(save);
    if (new TextEncoder().encode(raw).byteLength > MAX_SAVED_BYTES || (save.archive?.strings.length ?? 0) > 50_000) return { ok: false, message: JOURNAL_FULL };
    if (!restoreSave(save)) throw new Error("unreadable journal");
    return { ok: true, save, raw };
  } catch {
    return { ok: false, message: "That change could not be saved safely. Your previous room is unchanged. You can download your journey and try another idea." };
  }
}
