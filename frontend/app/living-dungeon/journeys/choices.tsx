"use client";
import Link from "next/link";
import Image from "next/image";
import {useSavedJourneys} from "../journey/use-saved-journeys";
import {ROOK_PORTRAIT} from "../mind/art";
import styles from "./choices.module.css";

/** Opening this choice neither replays nor writes a journey. */
export default function JourneyChoices(){
  const saved=useSavedJourneys();
  return <main className={styles.page}>
    <nav><Link href="/">← Delveworn</Link><span>THE LIVING DUNGEON</span></nav>
    <header><div><p className={styles.eyebrow}>YOUR IDEAS. YOUR WAY OUT.</p><h1>Where will you go?</h1><p>Make plans with Tilly. Let the dungeon answer.</p></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={96} height={96}/></header>
    {!saved ? <p role="status">Finding your journeys…</p> : <>
      {saved.unavailable && <p role="status">Saved journeys could not be checked. Open a journey to see its recovery options.</p>}
      <div className={styles.cards}>
        <section aria-labelledby="heart-title" className={styles.expanded}><p className={styles.eyebrow}>{saved.heart?"YOUR HEART JOURNEY":"NEW · THREE CHAPTERS"}</p><h2 id="heart-title">What becomes of the dungeon?</h2><p>Choose your own way through eleven rooms. Repair the foundry or negotiate with the Overseer, then open escape routes, stop the machinery or leave the Heart running.</p><Link className={styles.button} href="/living-dungeon/heart">{saved.heart?"Open Heart journey":"Start or continue from the Old Lift"}</Link><p className={styles.small}>This has its own save. If your longer journey reached the Old Lift, copy it here; the original stays untouched.</p></section>
        <section aria-labelledby="deeper-title" className={styles.expanded}><p className={styles.eyebrow}>{saved.deeper?"YOUR LONGER JOURNEY":"NEW · A LONGER JOURNEY"}</p><h2 id="deeper-title">What lies beneath Echo?</h2><p>Free Milo, face Echo, then choose daylight or a path below. The flooded works and beast pens lead to an old lift; your earlier choices travel with you.</p><Link className={styles.button} href="/living-dungeon/deeper">{saved.deeper?"Open longer journey":"Start or continue from Echo"}</Link><p className={styles.small}>This journey has its own save. Already reached the surface? Open it to return and explore below. An earlier Echo journey can also be copied here without changing the original.</p></section>
        {(saved.earlier||saved.unavailable)&&<section aria-labelledby="earlier-title"><p className={styles.eyebrow}>YOUR EARLIER JOURNEY</p><h2 id="earlier-title">Pick up where you left off.</h2><p>Your belongings, promises and choices stay with this journey.</p><Link className={styles.button} href="/living-dungeon">{saved.unavailable?"Open earlier journey":"Continue saved journey"}</Link></section>}
        <section aria-labelledby="expanded-title" className={styles.expanded}><p className={styles.eyebrow}>{saved.expanded?"YOUR EXPANDED JOURNEY":"A NEW EXPEDITION"}</p><h2 id="expanded-title">A little further off the path.</h2><p>{saved.expanded ? "Your belongings, promises and choices are waiting here." : "Free Milo, find your own way past the guards and face Echo."}</p><p>At Kevin’s stores, an optional supply alcove offers materials for your next idea. Explore it or keep moving.</p><Link className={styles.button} href="/living-dungeon/adventure">{saved.expanded?"Continue expanded journey":saved.unavailable?"Open expanded journey":"Start expanded journey"}</Link><p className={styles.small}>{saved.expanded?"Your progress is saved separately on this device.":"This starts separately. Your earlier journey stays available."}</p></section>
      </div>
      <footer><p>Want to try an idea first?</p><Link href="/living-dungeon/learn">Practise from the beginning</Link><Link href="/living-dungeon/side-trip">Practise at Kevin’s supply alcove</Link><p className={styles.small}>Practice journeys are separate too.</p></footer>
    </>}
  </main>;
}
