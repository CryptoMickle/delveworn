import type { Metadata } from "next";
import JourneyClient from "./journey/client";
const description = "Your ideas change the journey. Talk, bargain, build and improvise with Tilly through four connected rooms. The dungeon remembers.";
export const metadata: Metadata = {
  title: "The Living Dungeon · Delveworn", description, alternates: { canonical: "/living-dungeon" },
  openGraph: { title: "The Living Dungeon · Delveworn", description, type: "website", siteName: "Delveworn", url: "/living-dungeon" },
  twitter: { card: "summary_large_image", title: "The Living Dungeon · Delveworn", description },
};
export default function LivingDungeonPage() { return <JourneyClient />; }
