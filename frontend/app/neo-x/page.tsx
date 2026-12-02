import type { Metadata } from "next";
import NeoXPlayer from "./player";

export const metadata: Metadata = {
  title: "Delveworn · Neo X test room",
  description: "A one-room Neo X T4 prototype: play the fight locally, then validate its action log onchain.",
  robots: { index: false, follow: false },
  alternates: { canonical: "/neo-x" },
  openGraph: { title: "Delveworn · Neo X test room", description: "A one-room Neo X T4 prototype.", url: "/neo-x" },
};

export default function NeoXPage() {
  return <NeoXPlayer allowSimulator={process.env.NODE_ENV === "development" && process.env.NEO_X_ENABLE_QA_WALLET === "1"} />;
}
