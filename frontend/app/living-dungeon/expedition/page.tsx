import type { Metadata } from "next";
import MindBeneathClient from "../mind/client";

export const metadata: Metadata = { title: "Six rooms to Echo · The Living Dungeon · Delveworn", description: "A short tactical expedition with Tilly. Rescue, remember, shape the reports and confront Echo. Your original journey is preserved." };
export default function FirstExpeditionPage() { return <MindBeneathClient key="separate-expedition" separateExpedition />; }
