import type { Metadata } from "next";
import JourneyClient from "../journey/client";
export const metadata: Metadata = { robots: { index: false, follow: false },title:"Kevin’s supply alcove · The Living Dungeon",description:"A separate practice journey with an optional supply alcove. Borrow a key, improvise with tools, and bring real materials back with Milo."};
export default function SideTripPage(){return <JourneyClient learning sidePractice />;}
