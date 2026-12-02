import type { Metadata } from "next";
import JourneyClient from "./journey/client";
import { dungeonShareImage } from "../share-images";
const description = "Free Milo and find your own way through the dungeon with Tilly. Talk, bargain, fight, build and improvise. Your choices travel with you.";
export const metadata: Metadata = {
  title: "The Living Dungeon · Delveworn", description, alternates: { canonical: "/living-dungeon" },
  openGraph: { title: "The Living Dungeon · Delveworn", description, type: "website", siteName: "Delveworn", url: "/living-dungeon", images: [dungeonShareImage] },
  twitter: { card: "summary_large_image", title: "The Living Dungeon · Delveworn", description, images: [dungeonShareImage] },
};
export default function LivingDungeonPage() { return <JourneyClient campaign />; }
