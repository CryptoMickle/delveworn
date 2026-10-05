import type { Metadata } from 'next';
import JourneyClient from '../journey/client';

export const metadata: Metadata = {
  title: 'The Living Dungeon · Delveworn',
  description: 'Free Milo and find your own way through the dungeon with Tilly. Your ideas and choices shape what happens.',
  alternates: { canonical: '/living-dungeon' },
};
export default function CampaignPage() { return <JourneyClient campaign />; }
