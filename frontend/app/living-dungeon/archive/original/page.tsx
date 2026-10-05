import type { Metadata } from "next";
import JourneyClient from "../../journey/client";

export const metadata: Metadata = {
  title: "Original saved game · The Living Dungeon",
  description: "Open progress from the original four-room Living Dungeon without changing its saved history.",
  robots: { index: false, follow: false },
};
export default function OriginalSavedGamePage() { return <JourneyClient />; }
