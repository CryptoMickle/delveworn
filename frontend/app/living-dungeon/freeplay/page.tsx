import { LegacyNotice } from "../legacy-notice";
import type { Metadata } from "next";
import FreeplayClient from "./client";
export const metadata: Metadata = { robots: { index: false, follow: false }, title: "Your way out · The Living Dungeon · Delveworn", description: "Talk, deceive, build and improvise with Tilly. One room to escape your own way. A separate free-play experiment." };
export default function FreeplayPage() { return <><LegacyNotice mode="Single-room free play" /><FreeplayClient /></>; }
