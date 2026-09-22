import Image from "next/image";
import { RELIC_CATALOG, RELIC_RARITY_LABELS, getRelicDefinition } from "../relics";
import { getMonsterLogPersona } from "../practice/log-copy";
import styles from "./field-guide.module.css";

const bosses = [
  { room: 10, image: "boss-1-dungeon-lord" },
  { room: 20, image: "boss-2-senior-dungeon-lord" },
  { room: 30, image: "boss-3-executive-overlord" },
  { room: 40, image: "boss-4-chairman-below" },
] as const;

/** Optional reading for the classic dungeon modes; never changes a run. */
export function DungeonFieldGuide() {
  return <details className={styles.guide} data-keyboard-exclude>
    <summary><span>FIELD NOTES</span> Rooms, equipment &amp; relics <span className={styles.toggle} aria-hidden="true">+</span></summary>
    <div className={styles.pages}>
      <section aria-label="Dungeon progression">
        <p className={styles.kicker}>01 / THE DESCENT</p>
        <h3>Ten rooms is only the beginning.</h3>
        <p><strong>Weekly Challenge ends at Room 10.</strong> Finish the boss relic choice to settle your score. You can then carry your equipment and relic into Room 11 in Endless Practice.</p>
        <p><strong>Endless Practice has no final room.</strong> Every ten rooms brings a boss. The first forty rooms have four enemy tiers: new names and appearances for every regular monster and boss, with increasing difficulty.</p>
        <ol className={styles.tiers}>
          {bosses.map(({ room, image }, index) => <li key={room}>
            <Image src={`/monsters/${image}.webp`} alt="" width={64} height={72} unoptimized />
            <div><span>Tier {index + 1} · Rooms {room - 9}–{room}</span><strong>{getMonsterLogPersona(3, room).name}</strong><small>Boss at Room {room}</small></div>
          </li>)}
        </ol>
        <p className={styles.aside}>Beyond Room 40, the fourth-tier enemies remain and their strength keeps scaling.</p>
      </section>
      <section aria-label="Equipment and relics">
        <p className={styles.kicker}>02 / YOUR KIT</p>
        <h3>Pick it up. Put it to work.</h3>
        <p><strong>Armor and weapons upgrade automatically when collected.</strong> Their effects are active immediately and last for this run. Walk to the loot to collect it; leaving through the door leaves it behind.</p>
        <h4>{RELIC_CATALOG.filter(relic => relic.id > 0).length} relics. One equipped.</h4>
        <p>Each boss drops a random relic, from {RELIC_RARITY_LABELS[1]} to {RELIC_RARITY_LABELS.at(-1)}. Keep it in your collection or choose to equip it. Each relic has a benefit and a cost.</p>
        <div className={styles.relics}>{[2, 4].map(id => {
          const relic = getRelicDefinition(id);
          return <div className={styles.relic} key={id}>
            <Image src={relic.imageSrc!} alt="" width={52} height={52} unoptimized />
            <div><strong>{relic.name}</strong><span>{relic.effect}</span><small>{relic.tradeoff}</small></div>
          </div>;
        })}</div>
        <p>Collect several during a run, equip one at a time, and switch between cleared rooms. Duplicate copies do not stack.</p>
        <p className={styles.aside}>Your first relic arrives at the end of the Weekly Challenge. Continue in Practice to put it to use against the next tier.</p>
      </section>
    </div>
  </details>;
}
