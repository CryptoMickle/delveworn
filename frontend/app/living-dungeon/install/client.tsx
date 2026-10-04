'use client';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Link from 'next/link';
import { journeyEntry, savedJourneys, type SavedJourneys } from '../journey/saved-journeys';
import { exportJourneyTransfer, parseJourneyTransfer, previewJourneyTransfer, restoreJourneyTransfer, transferEntryName, JOURNEY_TRANSFER_SLOTS, MAX_TRANSFER_BYTES, type JourneyTransfer, type TransferPreview } from '../journey/journey-transfer';
import styles from './install.module.css';

export default function InstallClient() {
  const [standalone, setStandalone] = useState(false);
  const [saved, setSaved] = useState<SavedJourneys | null>(null);
  const [local, setLocal] = useState<JourneyTransfer | null>(null);
  const [bundle, setBundle] = useState<JourneyTransfer | null>(null);
  const [preview, setPreview] = useState<TransferPreview>([]);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const [reading, setReading] = useState(false);
  const readSequence = useRef(0);
  useEffect(() => {
    const refresh = () => {
      setStandalone(window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone));
      setSaved(savedJourneys(() => localStorage));
      try { setLocal(exportJourneyTransfer(localStorage)); } catch (error) { setFailure(error instanceof Error ? error.message : 'Saved journeys could not be read. Keep the original browser data.'); }
    };
    const pendingRead = readSequence;
    const frame = requestAnimationFrame(refresh);
    window.addEventListener('storage', refresh);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('storage', refresh); pendingRead.current++; };
  }, []);
  const standardEntry = journeyEntry(saved);
  // The main entry helper intentionally lists main journeys only. Practice and
  // older test openings also need an honest Continue link from the installed app.
  const otherSlot = saved && !saved.unavailable && standardEntry.href === '/living-dungeon/journeys'
    ? JOURNEY_TRANSFER_SLOTS.find(slot => local?.entries.some(item => item.key === slot.key)) : undefined;
  const entry = otherSlot ? { href: otherSlot.href, label: `Open ${otherSlot.name.toLowerCase()}`, note: 'Open the save already stored here. Unreadable progress is kept for recovery.' } : standardEntry;
  const continueHref = standalone && entry.href !== '/living-dungeon/journeys' ? `${entry.href}?view=room` : entry.href;
  const conflicts = preview.filter(item => item.status === 'conflict');
  const additions = preview.filter(item => item.status === 'new');
  function download() {
    setFailure(''); setMessage('');
    try {
      const backup = exportJourneyTransfer(localStorage);
      if (!backup.entries.length) { setMessage('There are no Living Dungeon journeys saved in this browser yet.'); return; }
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
      const link = document.createElement('a'); link.href = url; link.download = 'living-dungeon-journeys.json';
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setLocal(backup); setMessage('Backup download started. Save the file in Files before opening the Home Screen app.');
    } catch (error) { setFailure(error instanceof Error ? error.message : 'The backup could not be downloaded. Nothing was changed.'); }
  }
  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = '';
    const sequence = ++readSequence.current;
    setBundle(null); setPreview([]); setFailure(''); setMessage('');
    if (!file) return;
    setReading(true);
    try {
      if (file.size > MAX_TRANSFER_BYTES) throw new Error('This backup is too large to restore. Nothing was changed.');
      const text = await file.text();
      if (sequence !== readSequence.current) return;
      const next = parseJourneyTransfer(text);
      setPreview(previewJourneyTransfer(localStorage, next)); setBundle(next);
    } catch (error) { if (sequence === readSequence.current) setFailure(error instanceof Error ? error.message : 'The backup could not be read. Nothing was changed.'); }
    finally { if (sequence === readSequence.current) setReading(false); }
  }
  function restore() {
    if (!bundle) return;
    setMessage(''); setFailure('');
    try {
      const result = restoreJourneyTransfer(localStorage, bundle);
      setMessage(`${result.added} ${result.added === 1 ? 'saved journey was' : 'saved journeys were'} copied here. ${result.unchanged ? `${result.unchanged} identical ${result.unchanged === 1 ? 'copy was' : 'copies were'} already here. ` : ''}Your original Safari progress stays in Safari.`);
      setPreview(previewJourneyTransfer(localStorage, bundle));
      setSaved(savedJourneys(() => localStorage)); setLocal(exportJourneyTransfer(localStorage));
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'Restore could not finish. Keep your backup.');
      try { setPreview(previewJourneyTransfer(localStorage, bundle)); } catch { /* Keep the file preview visible when storage is unavailable. */ }
    }
  }
  return <main className={styles.page}>
    <nav><Link href='/living-dungeon/journeys'>← Your journeys</Link><span>THE LIVING DUNGEON</span></nav>
    <header><p className={styles.eyebrow}>{standalone ? 'YOUR HOME SCREEN GAME' : 'MORE ROOM TO PLAY'}</p><h1>{standalone ? 'Back in the dungeon.' : 'Play without Safari’s address bar.'}</h1><p>{standalone ? 'Open a journey saved here, or bring your progress over from Safari.' : 'Add the game to your Home Screen, then turn your phone sideways for a wider view.'}</p></header>
    <section aria-labelledby='continue-title'><h2 id='continue-title'>Your journeys here</h2><p>{entry.note}</p><Link className={styles.primary} href={continueHref}>{entry.label}</Link><p className={styles.small}>Safari and the Home Screen app keep separate progress. A backup copies your journeys; it does not sync them.</p></section>
    {!standalone && <section aria-labelledby='install-title'><h2 id='install-title'>Set up Home Screen play</h2><ol><li>Download your saved journeys below and save the file in Files.</li><li>In Safari, open Share. Choose Add to Home Screen.</li><li>Keep Open as Web App on, if Safari shows that option. Tap Add.</li><li>Open the new icon. Choose your backup file and restore it before continuing.</li></ol><p>Back up your journeys before opening the Home Screen app. Safari progress stays here.</p><p className={styles.small}>You can keep playing in this Safari tab if you prefer. Installing does not move or erase its saved journeys.</p></section>}
    <section aria-labelledby='backup-title'><h2 id='backup-title'>Keep a copy of your journeys</h2><p>The backup includes Living Dungeon journeys, its two practice saves and completed endings stored here. Other Delveworn games and account data are excluded.</p><button onClick={download} disabled={!local?.entries.length}>Download journey backup</button>{local && <p className={styles.small}>{local.entries.length} saved {local.entries.length === 1 ? 'journey or ending' : 'journeys and endings'} found here.</p>}<p className={styles.small}>Unreadable saves are preserved in the download, but cannot be restored automatically. Keep the original browser data if a backup reports a problem.</p></section>
    <section aria-labelledby='restore-title'><h2 id='restore-title'>Bring a backup here</h2><p>Choose a file made with Download journey backup on this page. It is checked first; nothing is saved until you press Restore backup. Existing journeys are never replaced.</p><label className={styles.fileLabel}>Choose journey backup<input type='file' accept='.json,application/json' onChange={chooseFile} disabled={reading}/></label>{reading && <p role='status'>Checking the backup…</p>}
      {bundle && <div className={styles.preview} aria-label='Backup preview'><h3>{bundle.entries.length} saved {bundle.entries.length === 1 ? 'journey or ending' : 'journeys and endings'}</h3><ul>{preview.map(item => <li key={item.key}><span>{transferEntryName(item.key)}</span><strong>{item.status === 'new' ? 'Ready to copy' : item.status === 'identical' ? 'Already here · identical' : 'Different journey already here'}</strong></li>)}</ul>{conflicts.length ? <p role='status'>This browser already has different progress in {conflicts.length} {conflicts.length === 1 ? 'slot' : 'slots'}. Nothing will be restored or replaced. Keep this backup and open the journeys already here.</p> : <p>{additions.length ? `${additions.length} new ${additions.length === 1 ? 'copy' : 'copies'} will be added. Existing journeys stay unchanged.` : 'Every journey in this backup is already here, or the backup is empty.'}</p>}<button className={styles.primary} disabled={reading || conflicts.length > 0 || additions.length === 0} onClick={restore}>Restore backup</button></div>}
    </section>
    {message && <p className={styles.status} role='status'>{message}</p>}{failure && <p className={styles.error} role='alert'>{failure}</p>}
  </main>;
}
