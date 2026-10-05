import { LegacyNotice } from "../legacy-notice";
import type { Metadata } from "next";
import MindBeneathClient from "../mind/client";

const description =
  "Teach Tilly who you are. Convince the dungeon you are someone else. A persistent, tactical expedition beneath Delveworn.";

export const metadata: Metadata = { robots: { index: false, follow: false },
  title: "The Mind Beneath · The Living Dungeon · Delveworn",
  description,
  alternates: { canonical: "/living-dungeon/classic" },
  openGraph: {
    title: "The Living Dungeon · Delveworn",
    description,
    type: "website",
    siteName: "Delveworn",
    url: "/living-dungeon/classic",
  },
  twitter: { card: "summary_large_image", title: "The Living Dungeon · Delveworn", description },
};

export default function LivingDungeonPage() {
  return <><LegacyNotice mode="Original tactical expedition" /><MindBeneathClient key="main-journey" /></>;
}
