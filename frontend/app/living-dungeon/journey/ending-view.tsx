import {CampaignFinale} from './campaign-view';
import type { World } from "./engine";
import type { JourneyMemory } from "./journal-memory";
import { journeyEnding } from "./ending";
import { personalEnding } from "./heart-personal";
import styles from "./ending.module.css";
export function JourneyEndingView({ world, memory, onJournal }: { world: World; memory: JourneyMemory; onJournal: () => void }) {
  const ending = journeyEnding(world, memory);
  if (!ending) return null;
  const personal = personalEnding(world);
  return <section className={styles.ending} aria-label="How your journey ended">
    <p className={styles.overline}>THE SURFACE</p>
    {world.campaign ? <CampaignFinale world={world} /> : <><h2>You found your way.</h2><p>{personal.introduction}</p>{personal.thud && <p aria-label="What became of Thud">{personal.thud}</p>}</>}<p className={styles.stats}>{ending.turns} turns · {ending.rooms} rooms visited</p>
    {ending.chapters.map(chapter => <details key={chapter.id} className={styles.chapter}>
      <summary><b>{chapter.title}</b><span>{chapter.summary}</span></summary>
      {chapter.details.length ? chapter.details.map((line,i) => <p key={i}>{line}</p>) : <p>No additional changes were recorded for this part of your journey.</p>}
    </details>)}
    <button onClick={onJournal}>Open your full journal</button>
  </section>;
}
