import type { Metadata } from 'next';
import InstallClient from './client';
export const metadata: Metadata = { title: 'Play from your Home Screen · The Living Dungeon', description: 'Open The Living Dungeon without Safari’s address bar and safely copy your saved journeys.' };
export default function InstallPage() { return <InstallClient />; }
