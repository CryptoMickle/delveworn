"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import Image from "next/image";
import {SAVE_KEY} from "../journey/engine";
import {EXPEDITION_SAVE_KEY} from "../journey/side-trip";
import {ROOK_PORTRAIT} from "../mind/art";
import styles from "./choices.module.css";

type Saved = {earlier:boolean;expanded:boolean;unavailable:boolean};
/** Presence only: opening this choice neither replays nor writes a journey. */
export default function JourneyChoices(){
  const [saved,setSaved]=useState<Saved|null>(null);
  useEffect(()=>{
    const read=()=>{try {setSaved({earlier:localStorage.getItem(SAVE_KEY)!==null,expanded:localStorage.getItem(EXPEDITION_SAVE_KEY)!==null,unavailable:false});}catch{setSaved({earlier:false,expanded:false,unavailable:true});}};
    const frame=requestAnimationFrame(read);window.addEventListener("storage",read);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener("storage",read);};
  },[]);
  return <main className={styles.page}>
    <nav><Link href="/">← Delveworn</Link><span>THE LIVING DUNGEON</span></nav>
    <header><div><p className={styles.eyebrow}>YOUR IDEAS. YOUR WAY OUT.</p><h1>Where will you go?</h1><p>Make plans with Tilly. Let the dungeon answer.</p></div><Image src={ROOK_PORTRAIT} alt="Tilly, your fairy companion" width={96} height={96}/></header>
    {!saved ? <p role="status">Finding your journeys…</p> : <>
      {saved.unavailable && <p role="status">Saved journeys could not be checked. Open a journey to see its recovery options.</p>}
      <div className={styles.cards}>
        {(saved.earlier||saved.unavailable)&&<section aria-labelledby="earlier-title"><p className={styles.eyebrow}>YOUR EARLIER JOURNEY</p><h2 id="earlier-title">Pick up where you left off.</h2><p>Your belongings, promises and choices stay with this journey.</p><Link className={styles.button} href="/living-dungeon">{saved.unavailable?"Open earlier journey":"Continue saved journey"}</Link></section>}
        <section aria-labelledby="expanded-title" className={styles.expanded}><p className={styles.eyebrow}>{saved.expanded?"YOUR EXPANDED JOURNEY":"A NEW EXPEDITION"}</p><h2 id="expanded-title">A little further off the path.</h2><p>Start with Gary and a captive Milo. Talk, fight, bargain and build your way through to Echo.</p><p>At Kevin’s stores, an optional supply alcove offers materials for your next idea. Explore it or keep moving.</p><Link className={styles.button} href="/living-dungeon/adventure">{saved.expanded?"Continue expanded journey":saved.unavailable?"Open expanded journey":"Start expanded journey"}</Link><p className={styles.small}>{saved.expanded?"Your progress is saved separately on this device.":"This starts separately. Your earlier journey stays available."}</p></section>
      </div>
      <footer><p>Want to try an idea first?</p><Link href="/living-dungeon/learn">Practise from the beginning</Link><Link href="/living-dungeon/side-trip">Practise at Kevin’s supply alcove</Link><p className={styles.small}>Practice journeys are separate too.</p></footer>
    </>}
  </main>;
}
