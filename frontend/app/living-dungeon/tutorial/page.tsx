import type { Metadata } from "next";
import TutorialClient from "./tutorial-client";

export const metadata: Metadata = { robots: { index: false, follow: false },
  title: "Earlier tactical tutorial · The Living Dungeon",
  description: "Lessons for the earlier tactical expedition. For today’s free Living Dungeon, use Learn by trying.",
};

export default function TutorialPage() { return <TutorialClient />; }
