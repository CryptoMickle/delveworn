import type { Metadata } from "next";
import JourneyClient from "../journey/client";

export const metadata: Metadata = { robots: { index: false, follow: false },
  title: "The Longer Journey · The Living Dungeon · Delveworn",
  description: "Carry your decisions below Echo. Follow the flooded works or the beast pens to the old lift, or leave for the surface.",
  alternates: { canonical: "/living-dungeon/deeper" },
};

export default function DeeperJourneyPage() { return <JourneyClient deeper />; }
