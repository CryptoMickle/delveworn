import { SAVE_KEY, GUIDE_SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, SIDE_SAVE_KEY, OPENING_SAVE_KEY, CAMPAIGN_SAVE_KEY } from "./save-keys";

export type SavedJourneys = {
  earlier: boolean; expanded: boolean; deeper: boolean; heart?: boolean; campaign?: boolean;
  opening?: boolean; practice?: boolean; sidePractice?: boolean;
  classic?: boolean; tacticalExpedition?: boolean; freeplay?: boolean;
  unavailable: boolean;
};
type ArchivePresence = Exclude<keyof SavedJourneys, "campaign" | "unavailable">;
/** Slot names are deliberately plain constants: entry pages must not import or replay old engines. */
export const ARCHIVED_JOURNEYS = [
  { field: "heart", keys: [HEART_SAVE_KEY], name: "Heart journey", href: "/living-dungeon/heart" },
  { field: "deeper", keys: [DEEPER_SAVE_KEY], name: "Below Echo", href: "/living-dungeon/deeper" },
  { field: "expanded", keys: [EXPEDITION_SAVE_KEY], name: "Echo and the supply alcove", href: "/living-dungeon/adventure" },
  { field: "earlier", keys: [SAVE_KEY], name: "Original four-room journey", href: "/living-dungeon/archive/original" },
  { field: "opening", keys: [OPENING_SAVE_KEY], name: "Test opening", href: "/living-dungeon/opening" },
  { field: "practice", keys: [GUIDE_SAVE_KEY], name: "Practice from the beginning", href: "/living-dungeon/learn" },
  { field: "sidePractice", keys: [SIDE_SAVE_KEY], name: "Supply alcove practice", href: "/living-dungeon/side-trip" },
  { field: "classic", keys: ["delveworn:mind-beneath:v2"], name: "Original tactical expedition", href: "/living-dungeon/classic" },
  { field: "tacticalExpedition", keys: ["delveworn:mind-beneath:expedition-v1"], name: "Six-room tactical expedition", href: "/living-dungeon/expedition" },
  { field: "freeplay", keys: ["delveworn:freeplay:v3", "delveworn:freeplay:v2", "delveworn:freeplay:v1"], name: "Single-room free play", href: "/living-dungeon/freeplay" },
] as const satisfies ReadonlyArray<{ field: ArchivePresence; keys: readonly string[]; name: string; href: string }>;

/** Presence only, including unreadable and empty saves. Never replace data from an entry page. */
export function savedJourneys(storage: () => Pick<Storage, "getItem">): SavedJourneys {
  const saved: SavedJourneys = { earlier: false, expanded: false, deeper: false, unavailable: false };
  try {
    const source = storage();
    saved.campaign = source.getItem(CAMPAIGN_SAVE_KEY) !== null;
    for (const slot of ARCHIVED_JOURNEYS) saved[slot.field] = slot.keys.some(key => source.getItem(key) !== null);
  } catch { saved.unavailable = true; }
  return saved;
}
export function archivedJourneys(saved: SavedJourneys | null) {
  return saved ? ARCHIVED_JOURNEYS.filter(slot => saved[slot.field]) : [];
}
export function hasEarlierSavedGames(saved: SavedJourneys | null) {
  return archivedJourneys(saved).length > 0;
}
/** One main game. Existing historical slots are offered explicitly in Saved games. */
export function journeyEntry(saved: SavedJourneys | null) {
  const href = "/living-dungeon";
  if (!saved) return { href, label: "Finding your saved game…", note: "Checking this device for saved progress." };
  if (saved.campaign) return { href, label: "Continue your journey", note: "Continue with Tilly, your belongings and your choices." };
  if (saved.unavailable) return { href, label: "Open Living Dungeon", note: "Saved progress could not be checked. Open the game to see its recovery options." };
  return { href, label: "Start your journey", note: hasEarlierSavedGames(saved) ? "Start the current game. Your earlier progress remains available in Saved games." : "Begin in the Watch Room. Make your own way through one connected dungeon." };
}
