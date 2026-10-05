import type { Metadata } from "next";
import JourneyClient from "../journey/client";
export const metadata: Metadata = { robots: { index: false, follow: false },title:"Your own way out · The Living Dungeon",description:"Free Milo, make your own plans with Tilly, and choose whether to explore Kevin’s supply alcove before facing the archive and Echo.",alternates:{canonical:"/living-dungeon/adventure"}};
export default function AdventurePage(){return <JourneyClient expanded />;}
