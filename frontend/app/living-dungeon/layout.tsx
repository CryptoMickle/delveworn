import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  applicationName: 'The Living Dungeon',
  manifest: '/living-dungeon/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Living Dungeon', statusBarStyle: 'black-translucent' },
  // Next emits mobile-web-app-capable; retain Apple's tag for older iPhones.
  other: { 'apple-mobile-web-app-capable': 'yes' },
  icons: { apple: '/characters/rook-fairy-portrait-v1.png' },
};
export const viewport: Viewport = {
  width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#08110c',
};
export default function LivingDungeonLayout({ children }: { children: ReactNode }) { return children; }
