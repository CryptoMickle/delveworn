"use client";
import Link from "next/link";
import Image from "next/image";
import { useSavedJourneys } from "../journey/use-saved-journeys";
import { archivedJourneys, journeyEntry } from "../journey/saved-journeys";
import { ROOK_PORTRAIT } from "../mind/art";
import styles from "./choices.module.css";

/** Saved-game access, not a catalogue of alternative games. Presence checks never write a save. */
export default function JourneyChoices() {
  const saved = useSavedJourneys();
  const entry = journeyEntry(saved);
  const archive = archivedJourneys(saved);
  return <main className={styles.page}>
    <nav><Link href="/living-dungeon">← The Living Dungeon</Link><span>SAVED GAMES</span></nav>
    <header><div><p className={styles.eyebrow}>YOUR IDEAS. YOUR WAY OUT.</p><h1>Saved games</h1><p>One journey with Tilly. Your earlier progress is kept here.</p></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={96} height={96}/></header>
    <section aria-labelledby="main-title" className={styles.mainJourney}>
      <h2 id="main-title">The Living Dungeon</h2>
      <p>{entry.note}</p>
      <Link className={styles.button} href={entry.href}>{entry.label}</Link>
    </section>
    {!saved ? <p role="status">Checking saved games…</p> : <>
      {saved.unavailable && <p role="status">Some saved games could not be checked. Nothing has been removed or replaced. Keep this browser’s data and try again when storage is available.</p>}
      {archive.length > 0 && <details className={styles.earlier}>
        <summary>Earlier saved games</summary>
        <p>These saves use earlier versions of the game. Open one to continue its progress or review its ending. Each keeps its original history.</p>
        <p className={styles.small}>A listed save may need recovery. Opening this list does not change it or start another game.</p>
        <div className={styles.cards}>{archive.map(slot => <section key={slot.field}><h2>{slot.name}</h2><Link className={styles.secondary} href={slot.href}>Open saved {slot.name.toLowerCase()}</Link></section>)}</div>
      </details>}
      {!saved.unavailable && !saved.campaign && !archive.length && <p className={styles.small}>No saved game was found on this device.</p>}
    </>}
    <footer><Link href="/living-dungeon/install">Back up or restore saved progress</Link><Link href="/">Delveworn home</Link></footer>
  </main>;
}
