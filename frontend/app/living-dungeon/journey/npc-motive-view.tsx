import type { World } from "./engine";
import { npcMotive } from "./npc-motives";
import styles from "./journey.module.css";

export function NpcMotiveView({world,id,onAccept,disabled}:{world:World;id:string;onAccept:()=>void;disabled:boolean}) {
  const motive = npcMotive(world,id);
  if (!motive) return null;
  return <section id="journey-npc-motive" tabIndex={-1} className={styles.npcMotive} aria-label="What matters to them">
    <p><b>What matters to them</b><br />{motive.wants}</p>
    {motive.evidence.map(text => <p key={text}>{text}</p>)}
    {motive.offer && <button disabled={disabled} onClick={onAccept}>Accept the thank-you hammer</button>}
  </section>;
}
