import { characterName } from "../character-identity";
import { useEffect, useRef, useState } from "react";
import { recall, type JourneyMemory } from "./journal-memory";
import { roomDefinition } from "./rooms";
import styles from "./journey.module.css";

export function JournalMemoryView({ memory, fullHistoryRequest = 0 }: { memory: JourneyMemory; fullHistoryRequest?: number }) {
  const { events, words, omittedEvents } = recall(memory);
  const [shown, setShown] = useState(20);
  const [spoken, setSpoken] = useState(20);
  const fullHistory = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (!fullHistoryRequest) return;
    // After the mobile dialog opens, go straight to the requested history.
    const frame = requestAnimationFrame(() => {
      const detail = fullHistory.current;
      if (!detail) return;
      detail.open = true;
      detail.scrollIntoView({ behavior: "instant", block: "start" });
      detail.querySelector("summary")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [fullHistoryRequest]);
  const important = events.filter(e=>e.important);
  return <section className={styles.history} aria-label="Journey memories">
    <details>
      <summary>Important events</summary>
      <p>What actually changed. These memories stay with Tilly when smaller details fade.</p>
      {important.length ? important.map(e=><p key={e.id}><span className={styles.small}>Turn {e.turn} · {roomDefinition(e.room).name}</span><br/>{e.text}</p>) : <p>No major events yet.</p>}
    </details>
    <details>
      <summary>Recent outcomes</summary>
      <p>Completed changes and failed attempts. Earlier steps can succeed even if the rest of a plan stops.</p>
      {events.slice(-8).map(e=><p key={e.id}><span className={styles.small}>Turn {e.turn}</span><br/>{e.text}</p>)}
      {!events.length && <p>No changes yet. Looking around is free.</p>}
      {omittedEvents>0 && <p className={styles.small}>A selection is shown here. Earlier details remain in your saved journey and can help Tilly answer relevant questions.</p>}
    </details>
    <details>
      <summary>Words and advice</summary>
      <p>What was said is separate from what happened. An offer or a claim does not transfer an item or fulfil a promise.</p>
      {words.map(w=><p key={w.id}><span className={styles.small}>Turn {w.turn} · {w.source==="advice"?"Tilly’s advice":`${characterName({id:w.speaker,name:({player:"You",milo:"Milo",gary:"Gary",kevin:"Kevin"}[w.speaker]??w.speaker)})} said`}</span><br/>“{w.text}”</p>)}
      {!words.length && <p>No conversation yet.</p>}
    </details>
    <details ref={fullHistory}>
      <summary>Full journey · {memory.events.length} recorded outcomes</summary>
      <p>Every recorded change and failed attempt, in order. Conversations are listed separately below.</p>
      {memory.events.slice(0,shown).map(e=><p key={e.id}><span className={styles.small}>Turn {e.turn} · {roomDefinition(e.room).name}</span><br/>{e.text}</p>)}
      {shown < memory.events.length && <button onClick={()=>setShown(n=>n+20)}>Show next {Math.min(20,memory.events.length-shown)} outcomes</button>}
    </details>
    <details>
      <summary>All words and advice · {memory.words.length} {memory.words.length === 1 ? "entry" : "entries"}</summary>
      <p>These are statements, not proof that an action happened.</p>
      {memory.words.slice(0,spoken).map(w=><p key={w.id}><span className={styles.small}>Turn {w.turn} · {w.source === "advice" ? "Tilly" : characterName({id:w.speaker,name:({player:"You",milo:"Milo",gary:"Gary",kevin:"Kevin"}[w.speaker]??w.speaker)})}</span><br/>“{w.text}”</p>)}
      {spoken < memory.words.length && <button onClick={()=>setSpoken(n=>n+20)}>Show next {Math.min(20,memory.words.length-spoken)} statements</button>}
    </details>
  </section>;
}
