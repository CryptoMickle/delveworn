import type { Metadata } from "next";
import JourneyClient from "../journey/client";
export const metadata: Metadata = { title: "Learn by trying · The Living Dungeon", description: "A separate learning journey with Tilly. Look, describe your idea, check the proposal, then make your choice." };
export default function LearnPage() { return <JourneyClient learning />; }
