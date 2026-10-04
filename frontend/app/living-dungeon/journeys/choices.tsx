"use client";
import Link from "next/link";
import Image from "next/image";
import {useSavedJourneys} from "../journey/use-saved-journeys";
import {ROOK_PORTRAIT} from "../mind/art";
import styles from "./choices.module.css";

/** Read presence only: a saved journey may be active, complete or need recovery. */
export default function JourneyChoices(){
  const saved=useSavedJourneys();
  return <main className={styles.page}>
    <nav><Link href="/">← Delveworn</Link><span>THE LIVING DUNGEON</span></nav>
    <header><div><p className={styles.eyebrow}>YOUR IDEAS. YOUR WAY OUT.</p><h1>Your journey with Tilly</h1><p>Make your own plans. See what the dungeon remembers.</p></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={96} height={96}/></header>
    {!saved ? <p role="status">Finding your journeys…</p> : <>
      {saved.unavailable && <p role="status">Saved journeys could not be checked. Open a journey to see its recovery options.</p>}
      <section aria-labelledby="heart-title" className={styles.mainJourney}>
        <p className={styles.eyebrow}>{saved.heart ? "YOUR SAVED JOURNEY" : "THE MAIN JOURNEY"}</p>
        <h2 id="heart-title">Find your own way through.</h2>
        <p>{saved.heart ? "Open the journey saved on this device. Your belongings, promises and choices stay with it." : saved.unavailable ? "Open the main journey to check your saved progress before taking an action." : "Begin in the Watch Room. Free Milo, make plans with Tilly and choose how far you explore."}</p>
        <p>Eleven rooms, different routes and your own solutions. You can bring Milo home early or continue below to the Dungeon Heart.</p>
        <Link className={styles.button} href="/living-dungeon/heart">{saved.heart ? "Open Heart journey" : saved.unavailable ? "Open main journey" : "Start your journey"}</Link>
        {saved.heart && <p className={styles.small}>A completed journey keeps its ending. Open it to review what happened and see your available next steps.</p>}
        {!saved.heart && saved.deeper && <p className={styles.small}>Already reached the Old Lift in your longer journey? The main journey also offers a separate continuation copy when that save is ready. Your original stays available below.</p>}
      </section>
      <section className={styles.testOpening} aria-labelledby="campaign-title">
        <p className={styles.eyebrow}>A NEW JOURNEY TO TRY</p>
        <h2 id="campaign-title">The promises we carry</h2>
        <p>A rescue, an old promise and a way out. Follow the people you meet, pursue your own idea, or bring Milo home.</p>
        <Link className={styles.secondary} href="/living-dungeon/campaign">{saved.campaign ? "Continue The promises we carry" : "Try The promises we carry"}</Link>
        <p className={styles.small}>An optional eleven-room journey with its own save. Your existing journeys stay available.</p>
      </section>
      <details className={styles.testOpening}>
        <summary>Try a different opening</summary>
        <p>A separate test journey with Milo, Gary and Kevin. People show what they intend to do; you choose how to respond.</p>
        <Link className={styles.secondary} href="/living-dungeon/opening">Open the test opening</Link>
        <p className={styles.small}>Starts in the Watch Room with its own save. Your main journey and earlier journeys stay where they are.</p>
      </details>
      <details className={styles.earlier} open={saved.earlier || saved.expanded || saved.deeper || saved.unavailable}>
        <summary>Earlier journeys</summary>
        <p>Open an earlier journey to see its saved progress or ending. Each keeps its own belongings and history.</p>
        <div className={styles.cards}>
          <section aria-labelledby="deeper-title"><h2 id="deeper-title">Below Echo</h2><p>Eight rooms, with a choice of the Flooded Works or Beast Pens on the way to the Old Lift.</p><Link className={styles.secondary} href="/living-dungeon/deeper">{saved.deeper ? "Open longer journey" : saved.unavailable ? "Open eight-room journey" : "Start eight-room journey"}</Link><p className={styles.small}>{saved.deeper ? "Open your saved progress or completed ending. You can return after reaching the surface." : saved.unavailable ? "Open to check saved progress or recovery options." : "Begins in the Watch Room. A saved journey that reached Echo can be copied here separately."}</p></section>
          <section aria-labelledby="expanded-title"><h2 id="expanded-title">Echo and the supply alcove</h2><p>Free Milo, explore Kevin’s optional supply alcove and find your way past Echo.</p><Link className={styles.secondary} href="/living-dungeon/adventure">{saved.expanded ? "Open saved alcove journey" : saved.unavailable ? "Open alcove journey" : "Start expanded journey"}</Link><p className={styles.small}>{saved.expanded ? "Your saved progress or ending stays separate from the main journey." : saved.unavailable ? "Open to check saved progress or recovery options." : "Begins in the Watch Room. Your other journeys stay available."}</p></section>
          <section aria-labelledby="earlier-title"><h2 id="earlier-title">The original four rooms</h2><p>From Gary’s Watch Room through Kevin’s stores and the archive to Echo.</p><Link className={styles.secondary} href="/living-dungeon">{saved.earlier ? "Open saved four-room journey" : saved.unavailable ? "Open four-room journey" : "Start four-room journey"}</Link><p className={styles.small}>Open this journey to continue its progress or review its ending.</p></section>
        </div>
      </details>
      <footer><p>Want to try an idea first?</p><Link href="/living-dungeon/learn">Practise from the beginning</Link><Link href="/living-dungeon/side-trip">Practise at Kevin’s supply alcove</Link><p className={styles.small}>Practice journeys have separate saves.</p></footer>
    </>}
  </main>;
}
