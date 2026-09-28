import type { Metadata } from "next";
import JourneyChoices from "./choices";
export const metadata: Metadata = {title:"Your journeys · The Living Dungeon",description:"Continue your saved journey or start a new expedition with Tilly, from Gary’s Watch Room to Echo, with an optional supply alcove along the way."};
export default function JourneysPage(){return <JourneyChoices />;}
