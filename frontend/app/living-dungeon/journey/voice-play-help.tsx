"use client";
import Link from 'next/link';
import type { MicrophoneStartupIssue } from './microphone-error';

/** Optional reference text stays out of the room's current-action readout. */
export function VoicePlayHelp({ open, onOpenChange, issue, onStart }: {
  open: boolean; onOpenChange: (open: boolean) => void; issue?: MicrophoneStartupIssue; onStart: () => void;
}) {
  return <details open={open} onToggle={event => onOpenChange(event.currentTarget.open)} aria-label="Voice play & microphone">
    <summary>Voice play &amp; microphone</summary>
    <h3>When the microphone cannot start</h3>
    <p>Allow Microphone for delveworn.app in your browser’s website settings. If it is already allowed, check that your browser has microphone access in your device’s privacy settings. Return here and try again.</p>
    <details>
      <summary>Chrome: no permission prompt</summary>
      <p>Open Chrome Settings → Privacy and security → Site settings → Microphone. Allow delveworn.app, then reload this page. If Chrome is blocked in your device’s microphone privacy settings, allow it there too.</p>
    </details>
    <p>If you are playing inside another app, open the game directly in Safari or Chrome. That app may block microphone access. The game cannot change a blocked permission.</p>
    {issue === 'audio' && <p>The listening audio could not start. Try again while this page is visible, or use another browser.</p>}
    {(issue === 'missing' || issue === 'busy' || issue === 'device') && <p>Check that a microphone is connected and available. Close other apps using it, then try again.</p>}
    <p><Link href="/living-dungeon" target="_blank" rel="noopener">Open Living Dungeon in a new tab</Link></p>
    {issue !== 'unsupported' && <button onClick={onStart} aria-label="Try microphone again">Try again</button>}
    <h3>How voice play works</h3>
    <p>Speak when Listening appears. A pause sends your words to Tilly. Say “Stop” to interrupt or “End voice mode” to turn off the microphone. Completed actions stay.</p>
    <p>Your speech is transcribed and sent to Tilly, who uses an AI voice. Recordings are not saved in your journey. If listening pauses during a reply, use the stop control.</p>
    <p>You can always use Write. Your journey and draft stay here.</p>
  </details>;
}
