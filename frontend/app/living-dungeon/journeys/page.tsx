import type { Metadata } from "next";
import JourneyChoices from "./choices";
export const metadata: Metadata = {title:"Your journeys · The Living Dungeon",description:"Start in the Watch Room and choose your own way through eleven rooms with Tilly. Open saved journeys and completed endings without replacing them."};
export default function JourneysPage(){return <JourneyChoices />;}
