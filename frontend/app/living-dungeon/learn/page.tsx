import type { Metadata } from "next";
import JourneyClient from "../journey/client";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Learn by trying · The Living Dungeon", description: "Practise freely with Tilly in a separate journey. Look around, describe an attempt and watch the room respond. Sending starts your attempt; Tilly asks if she needs a detail." };
export default function LearnPage() { return <JourneyClient learning />; }
