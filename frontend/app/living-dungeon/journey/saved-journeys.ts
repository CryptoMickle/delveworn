import { SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY } from "./save-keys";
export type SavedJourneys = { earlier: boolean; expanded: boolean; deeper: boolean; heart?: boolean; unavailable: boolean };
/** Presence only, including unreadable saves: never replace them from an entry page. */
export function savedJourneys(storage: () => Pick<Storage, "getItem">): SavedJourneys {
  try {
    const source = storage();
    return { earlier: source.getItem(SAVE_KEY) !== null, expanded: source.getItem(EXPEDITION_SAVE_KEY) !== null, deeper: source.getItem(DEEPER_SAVE_KEY) !== null, heart: source.getItem(HEART_SAVE_KEY) !== null, unavailable: false };
  } catch { return { earlier: false, expanded: false, deeper: false, heart:false, unavailable: true }; }
}
export function journeyEntry(saved: SavedJourneys | null) {
  if (!saved) return { href: "/living-dungeon/journeys", label: "Finding your journeys…", note: "Checking this device for a saved journey." };
  if (saved.unavailable) return { href: "/living-dungeon/journeys", label: "Open your journeys", note: "Saved progress could not be checked. Choose a journey to see its recovery options." };
  if (saved.heart) return { href: "/living-dungeon/heart", label: "Open Heart journey", note: "Open your saved journey. If you reached the surface, you can return and keep exploring." };
  if (saved.deeper) return { href: "/living-dungeon/deeper", label: "Open longer journey", note: "Open your saved journey. If you reached the surface, you can return and explore below." };
  if (saved.expanded) return { href: "/living-dungeon/adventure", label: "Continue expanded journey", note: saved.earlier ? "Two journeys are saved here. Continue the expanded journey, or choose your earlier one below." : "Continue with your belongings, promises and choices on this device." };
  if (saved.earlier) return { href: "/living-dungeon", label: "Continue saved journey", note: "Your earlier journey continues with its own belongings, promises and choices." };
  return { href: "/living-dungeon/heart", label: "Start your journey", note: "Bring Milo home, explore below Echo, then decide what becomes of the Dungeon Heart." };
}
