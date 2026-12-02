import type { Metadata } from "next";
import DungeonHome from "./dungeon-home";
import { weeklyShareImage } from "./challenge/share-image";
import { isSomniaDeployment } from "./deployment";

const onchainNetwork = isSomniaDeployment(process.env.NEXT_PUBLIC_DEPLOYMENT) ? "Somnia Shannon Testnet" : "RISE Testnet";
const showOnchain = !isSomniaDeployment(process.env.NEXT_PUBLIC_DEPLOYMENT);
const description = showOnchain
  ? `Play Weekly Challenge: The First Descent, explore Endless Practice, or take your run onchain on ${onchainNetwork}. Fight monsters, collect relics and live with your choices.`
  : "Play Weekly Challenge: The First Descent, explore Endless Practice, or find your own solutions in The Living Dungeon. Fight monsters, collect relics and live with your choices.";

export const metadata: Metadata = {
  title: "Delveworn · Weekly Challenge: The First Descent",
  description,
  alternates: { canonical: "/" },
  openGraph: { title: "Delveworn · Weekly Challenge: The First Descent", description, url: "/", images: [weeklyShareImage] },
  twitter: { card: "summary_large_image", title: "Delveworn · Weekly Challenge: The First Descent", description, images: [weeklyShareImage] },
};

export default function HomePage() {
  return <DungeonHome onchainNetwork={onchainNetwork} showOnchain={showOnchain} />;
}
