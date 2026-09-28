import { recall, type JourneyMemory } from "./journal-memory";
import { roomDefinition } from "./rooms";
import styles from "./journey.module.css";

export function JournalMemoryView({ memory }: { memory: JourneyMemory }) {
  const { events, words, omittedEvents } = recall(memory);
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
      {words.map(w=><p key={w.id}><span className={styles.small}>Turn {w.turn} · {w.source==="advice"?"Tilly’s advice":`${({player:"You",milo:"Milo",gary:"Gary",kevin:"Kevin",witness:"The Witness",echo:"Echo"}[w.speaker]??w.speaker)} said`}</span><br/>“{w.text}”</p>)}
      {!words.length && <p>No conversation yet.</p>}
    </details>
  </section>;
}
