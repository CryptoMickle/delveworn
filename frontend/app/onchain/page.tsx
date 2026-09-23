import type { Metadata } from "next";
import { isSomniaDeployment } from "../deployment";
import OnchainGame from "../onchain-game";
import MobileMetaMaskInstantPlayBridge from "../mobile-metamask-instant-play-bridge";

const isSomnia = isSomniaDeployment(process.env.NEXT_PUBLIC_DEPLOYMENT);
const title = isSomnia
  ? "Delveworn · Onchain Dungeon on Somnia"
  : "Delveworn · Onchain Dungeon";
const description = isSomnia
  ? "A dungeon crawler on Somnia Shannon Testnet. Gameplay actions recorded onchain, verifiable randomness (VRF), and test STT from the in-game faucet."
  : "Descend into an onchain dungeon. Fight monsters, collect loot and survive with gameplay actions recorded onchain and verifiable randomness (VRF).";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/onchain" },
  openGraph: {
    title,
    description,
    type: "website",
    siteName: "Delveworn",
    url: "/onchain",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function OnchainPage() {
  return <><MobileMetaMaskInstantPlayBridge /><OnchainGame /></>;
}
