import type { Metadata } from "next";
import TutorialClient from "../tutorial/tutorial-client";

export const metadata: Metadata = {
  title: "Milo’s rescue · The Living Dungeon · Delveworn",
  description: "Explore a painted dungeon with Tilly. Plan a rescue, watch it unfold, and compare the room with the classic tactical board.",
};

export default function RoomPreviewPage() { return <TutorialClient roomPreview />; }
