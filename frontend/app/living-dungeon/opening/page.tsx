import type { Metadata } from 'next';
import JourneyClient from '../journey/client';

export const metadata: Metadata = { robots: { index: false, follow: false },
  title: 'A different opening · The Living Dungeon · Delveworn',
  description: 'An optional test journey with Milo, Gary and Kevin. Make your own opening with separate saved progress.',
  alternates: { canonical: '/living-dungeon/opening' },
};

export default function OpeningJourneyPage() {
  return <JourneyClient opening />;
}
