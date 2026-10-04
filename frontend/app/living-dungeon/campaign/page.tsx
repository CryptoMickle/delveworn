import type { Metadata } from 'next';
import JourneyClient from '../journey/client';

export const metadata: Metadata = {
  title: 'The promises we carry · The Living Dungeon · Delveworn',
  description: 'An optional Living Dungeon journey. Make your own way through eleven rooms with Tilly and Milo, and choose what you leave behind.',
  alternates: { canonical: '/living-dungeon/campaign' },
};
export default function CampaignPage() { return <JourneyClient campaign />; }
