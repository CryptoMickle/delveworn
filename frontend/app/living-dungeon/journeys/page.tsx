import type { Metadata } from "next";
import JourneyChoices from "./choices";
export const metadata: Metadata = {
  title: "Saved games · The Living Dungeon",
  description: "Continue The Living Dungeon or open preserved progress from an earlier version. Saved histories stay intact.",
};
export default function JourneysPage() { return <JourneyChoices />; }
