"use client";
import { EnemySprite, getEnemyArt } from "../../dungeon/scene";
import { AvatarSprite } from "../../dungeon/avatar-art";
import { MerchantSprite } from "../../dungeon/merchant-art";
import { AtlasSprite, MILO_PORTRAIT, MILO_SPRITE, WITNESS_SPRITE, RookSprite } from "../mind/art";
import { here, roomConditions, type Thing, type World } from "./engine";
import { ROOMS } from "./rooms";
import styles from "./journey.module.css";
function Character({ person }: { person: Thing }) {
  if (person.id === "gary") return <EnemySprite type={1} room={1} />;
  if (person.id === "echo") return <EnemySprite type={3} room={31} />;
  if (person.id === "kevin") return <MerchantSprite />;
  if (person.id === "player") return <svg viewBox="0 0 1254 1254" aria-hidden="true"><svg width="1254" height="1254"><AvatarSprite orientation="north" /></svg><RookSprite x={40} y={100} size={370} /></svg>;
  return <svg viewBox="0 0 1254 1254" aria-hidden="true"><image href={person.id === "witness" ? WITNESS_SPRITE : MILO_SPRITE} width="1254" height="1254" /></svg>;
}
export function JourneyScene({ world, selected, onSelect }: { world: World; selected: string | null; onSelect: (id: string) => void }) {
  const conditions = roomConditions(world), room = ROOMS[world.room], things = here(world);
  const gate = things.find(t => t.id === room.door)!;
  const position = (place: string) => ({ entry: { left: 20, top: 77 }, table: { left: 50, top: 70 }, gate: { left: 82, top: 65 } }[place] ?? { left: 50, top: 70 });
  const props = things.filter(t => (t.water !== undefined || t.id === "bell" || t.id === room.torch || t.id === "conduit" || t.id === room.door) && ["entry", "table", "gate"].includes(t.place) && !world.attachments.some(a => a.material === t.id));
  const remaining = Math.min(...things.filter(t => conditions.fires.includes(t.id)).map(t => Math.max(0, (t.litAt ?? world.turn) + 2 - world.turn)));
  return <div className={styles.room} aria-label="The room as it is now">
    <div className={styles.roomTop}><span>{room.name}</span><span>Turn {world.turn} · Suspicion {world.alert}/5</span></div>
    <div className={`${styles.painting} ${conditions.dark ? styles.darkRoom : ""} ${conditions.smoke ? styles.smokyRoom : ""}`} style={{ backgroundImage: `url('${room.art}')` }} data-light={conditions.dark ? "dark" : "lit"}>
      <div className={styles.atmosphere} aria-hidden="true" />
      {things.filter(t => t.kind === "person").map(t => <button key={t.id} className={`${styles.figure} ${styles[t.place]} ${styles[t.id]}`} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
        <Character person={t} /><b>{t.id === "milo" ? "Milo" : t.id === "kevin" ? "Kevin" : t.name}</b><small>{t.tags.join(" · ") || (t.id === room.watcher ? t.id === "gary" && world.garyPermission ? "Helping" : "Watching" : "")}</small>
      </button>)}
      <span className={styles.zoneEntry}>ENTRANCE</span><span className={styles.zoneTable}>WORKSPACE</span>
      {props.map(t => {
        const torch = t.id === room.torch, door = t.id === room.door;
        const slot = t.id === "bell" ? 1 : t.id === "stores-water" ? 2 : 0;
        const spot = torch ? { left: 49, top: 21 } : door ? { left: 88, top: 76 } : t.id === "conduit" ? { left: 48, top: 72 } : t.place === "entry" ? { left: 10 + slot * 14, top: 34 } : t.place === "gate" ? { left: 70 + slot * 14, top: 64 } : { left: 48 + slot * 12, top: 77 };
        return <button key={t.id} className={`${styles.roomProp} ${torch && !t.tags.includes("burning") ? styles.unlit : ""}`} style={{ left: `${spot.left}%`, top: `${spot.top}%` }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
          {t.water !== undefined ? <svg viewBox="0 0 80 90" aria-hidden="true"><path d="M24 18H48L53 31Q67 50 58 73Q40 86 19 72Q12 50 24 30Z" fill="#80734e" stroke="#d0b67d" strokeWidth="3"/><path d="M52 33Q79 30 70 56L60 61" fill="none" stroke="#ac945e" strokeWidth="7"/><path d="M25 18V8H46V18" fill="none" stroke="#ccb37c" strokeWidth="3"/>{t.water > 0 && <path d="M34 39Q18 59 35 61Q51 58 34 39" fill="#8cbab8" />}</svg> : torch && !t.tags.includes("burning") ? <svg viewBox="0 0 80 90" aria-hidden="true"><path d="M18 45Q40 70 62 45L56 63H24Z" fill="#675e4b" stroke="#ad9e78" strokeWidth="3"/><path d="M31 64L24 87M49 64L56 87M40 66V88" stroke="#837357" strokeWidth="5"/><path d="M26 45L38 39L47 44L55 40" fill="none" stroke="#414847" strokeWidth="5"/></svg> : <AtlasSprite part={torch ? "brazier" : door ? "exit" : t.id === "conduit" ? "relay" : "bell"} />}
          <small>{torch ? t.tags.includes("burning") ? "LIGHT" : "UNLIT" : door ? gate.tags.includes("open") ? "OPEN" : "CLOSED" : t.id === "conduit" ? t.tags.includes("open") && !t.tags.includes("broken") ? "REPORTS OPEN" : "REPORTS STOPPED" : t.id === "bell" ? t.tags.includes("quiet") ? "MUFFLED" : "BELL" : `WATER ${t.water}`}</small>
        </button>;
      })}
      {conditions.braced && <div className={styles.gateBrace} aria-label="The gate is held open by a support"><span />GATE BRACED</div>}
      {world.lastSound && <div className={styles.soundMark} style={{ left: `${position(world.lastSound.place).left}%`, top: `${position(world.lastSound.place).top - 12}%` }} role="img" aria-label={`Last sound at the ${world.lastSound.place}`}>◎</div>}
      {conditions.fires.map(id => { const t = things.find(t => t.id === id)!; const spot = position(t.place); return <div key={id} className={styles.fireMark} style={{ left: `${spot.left}%`, top: `${spot.top - 10}%` }} role="img" aria-label={`${t.name}: burning`}><span />{t.name}</div>; })}
      {things.filter(t => t.id.startsWith("made-") && ["table", "entry", "gate"].includes(t.place)).map((t, i) => { const spot = position(t.place); return <button key={t.id} className={styles.made} style={{ left: `${spot.left + i % 2 * 12}%`, top: `${spot.top + 15}%` }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`}><span aria-hidden="true">◇</span>{t.name}</button>; })}
    </div>
    <div className={styles.conditions} aria-label="Room conditions"><b>{conditions.dark ? "Dark" : "Lit"}{conditions.smoke ? " · Smoke" : ""}{conditions.braced ? " · Gate braced" : ""}</b><span>{room.goal}</span>{conditions.smoke && <span>A loose fire burns out after {remaining} more {remaining === 1 ? "attempt" : "attempts"}.</span>}</div>
    <div className={styles.roomBottom}>Select a person or object. Looking costs nothing; attempts and travel make time pass.</div>
  </div>;
}

export function JourneyPortrait({ person }: { person: Thing }) {
  const art = person.id === "gary" ? getEnemyArt(1,1) : person.id === "echo" ? getEnemyArt(3,31) : null;
  const src = art?.src ?? (person.id === "kevin" ? "/characters/merchant-quartermaster-kevin.webp" : person.id === "witness" ? WITNESS_SPRITE : person.id === "milo" ? MILO_PORTRAIT : "/dungeon/adventurer-south.webp");
  const box = person.id === "gary" ? "205 25 330 330" : person.id === "echo" ? "650 45 400 400" : person.id === "kevin" ? "585 85 280 280" : person.id === "witness" ? "440 0 450 450" : person.id === "milo" ? "0 0 1254 1254" : "155 15 195 195";
  return <svg className={styles.portrait} viewBox={box} role="img" aria-label={`Portrait of ${person.name}`}><image href={src} width={art?.width ?? (person.id === "kevin" ? 1672 : person.id === "player" ? 480 : 1254)} height={art?.height ?? (person.id === "kevin" ? 941 : person.id === "player" ? 499 : 1254)} /></svg>;
}
