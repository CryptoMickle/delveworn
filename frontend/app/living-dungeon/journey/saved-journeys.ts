import { SAVE_KEY, EXPEDITION_SAVE_KEY, DEEPER_SAVE_KEY, HEART_SAVE_KEY, CAMPAIGN_SAVE_KEY } from "./save-keys";
export type SavedJourneys = { earlier: boolean; expanded: boolean; deeper: boolean; heart?: boolean; campaign?: boolean; unavailable: boolean };
/** Presence only, including unreadable saves: never replace them from an entry page. */
export function savedJourneys(storage: () => Pick<Storage, "getItem">): SavedJourneys {
  try {
    const source = storage();
    return { earlier: source.getItem(SAVE_KEY) !== null, expanded: source.getItem(EXPEDITION_SAVE_KEY) !== null, deeper: source.getItem(DEEPER_SAVE_KEY) !== null, heart: source.getItem(HEART_SAVE_KEY) !== null, ...(source.getItem(CAMPAIGN_SAVE_KEY) !== null ? {campaign:true} : {}), unavailable: false };
  } catch { return { earlier: false, expanded: false, deeper: false, heart:false, unavailable: true }; }
}
export function journeyEntry(saved: SavedJourneys | null) {
  if (!saved) return { href: "/living-dungeon/journeys", label: "Finding your journeys…", note: "Checking this device for a saved journey." };
  if (saved.unavailable) return { href: "/living-dungeon/journeys", label: "Open your journeys", note: "Saved progress could not be checked. Choose a journey to see its recovery options." };
  if (saved.campaign) return { href: "/living-dungeon/campaign", label: "Continue your story journey", note: "Open this journey with its own people, discoveries and choices. Your earlier journeys remain available." };
  if (saved.heart) return { href: "/living-dungeon/heart", label: "Open Heart journey", note: "Open your saved journey. If you reached the surface, you can return and keep exploring." };
  if (saved.deeper) return { href: "/living-dungeon/deeper", label: "Open longer journey", note: "Open your saved journey. If you reached the surface, you can return and explore below." };
  if (saved.expanded) return { href: "/living-dungeon/adventure", label: "Open saved alcove journey", note: saved.earlier ? "Two journeys are saved here. Open the alcove journey, or choose your earlier one below." : "Open the journey saved on this device, including its ending if you finished it." };
  if (saved.earlier) return { href: "/living-dungeon", label: "Open saved four-room journey", note: "Open your earlier journey with its own belongings, promises and choices, including its ending if you finished it." };
  return { href: "/living-dungeon/journeys", label: "Start your journey", note: "Begin in the Watch Room. Bring Milo home early or explore eleven rooms at your own pace." };
}
