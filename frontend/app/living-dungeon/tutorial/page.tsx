import type { Metadata } from "next";
import TutorialClient from "./tutorial-client";

export const metadata: Metadata = {
  title: "Learn to play · The Living Dungeon · Delveworn",
  description: "A playable introduction to Tilly, your fairy companion, visible plans, witnesses and the dungeon that learns from you.",
};

export default function TutorialPage() { return <TutorialClient />; }
