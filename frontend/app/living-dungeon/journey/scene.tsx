"use client";
import { getEnemyArt } from "../../dungeon/scene";
import { AtlasSprite, CastSprite, MILO_PORTRAIT, WITNESS_SPRITE, RookSprite } from "../mind/art";
import { here, roomConditions, type Thing, type World } from "./engine";
import { ROOMS } from "./rooms";
import { CHARACTER_SCALE, PROP_SCALE, sceneSize, type SceneCharacter } from "../scene-scale";
import { WaterJugArtwork, WallTorchArtwork, WorkbenchArtwork, WORKBENCH_WIDTH, WORKBENCH_ASPECT } from "../item-art";
import { roomLayout, sceneLocation, hasPaintedProp, shortName, BENCH_POSITION } from "./scene-layout";
import styles from "./journey.module.css";
export function JourneyScene({ world, selected, onSelect, compact = false }: { compact?: boolean; world: World; selected: string | null; onSelect: (id: string) => void }) {
  const conditions = roomConditions(world), room = ROOMS[world.room], things = here(world);
  const layout = roomLayout(world);
  const remaining = Math.min(...things.filter(t => conditions.fires.includes(t.id)).map(t => Math.max(0, (t.litAt ?? world.turn) + 2 - world.turn)));
  const renderProp = (t: Thing, benchIndex?: number) => {
    const bench = benchIndex !== undefined, torch = t.id === room.torch, door = t.id === room.door;
    const spot = bench ? { left: [26, 60, 86][benchIndex], top: 24 + benchIndex * 5 } : layout.pointFor(t.id);
    const size = t.water !== undefined ? PROP_SCALE.jug : torch ? PROP_SCALE.wallTorch : door ? PROP_SCALE.exit : t.id === "conduit" ? PROP_SCALE.relay : PROP_SCALE.bell;
    return <button key={t.id} className={`${styles.roomProp} ${door ? styles.exitProp : ""}`} style={{ ...sceneSize(size, bench ? WORKBENCH_WIDTH : 1000), left: `${spot.left}%`, top: `${spot.top}%`, zIndex: bench ? selected === t.id ? 2 : 1 : Math.round(spot.top * 10) }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
      {t.water !== undefined ? <WaterJugArtwork /> : torch ? <WallTorchArtwork lit={t.tags.includes("burning")} /> : <AtlasSprite part={door ? "exit" : t.id === "conduit" ? "relay" : "bell"} />}
      {door && conditions.braced && <span className={styles.doorBrace} role="img" aria-label="The gate is held open by a support" />}
      <small>{torch ? t.tags.includes("burning") ? "WALL TORCH" : "UNLIT" : door ? conditions.braced ? "BRACED OPEN" : t.tags.includes("open") ? "OPEN" : "CLOSED" : t.id === "conduit" ? <>CONDUIT<br />{t.tags.includes("open") && !t.tags.includes("broken") ? "OPEN" : "STOPPED"}</> : t.id === "bell" ? t.tags.includes("quiet") ? "MUFFLED" : "BELL" : `WATER ${t.water}`}</small>
    </button>;
  };
  const sound = world.lastSound && things.find(t => t.id === world.lastSound!.source);
  const soundPoint = layout.soundPoint;
  return <div className={styles.room} aria-label="The room as it is now">
    <div className={styles.roomTop}><span>{room.name}</span><span>Turn {world.turn} · Suspicion {world.alert}/5</span></div>
    <div className={`${styles.painting} ${conditions.dark ? styles.darkRoom : ""} ${conditions.smoke ? styles.smokyRoom : ""}`} style={{ backgroundImage: `url('${room.art}')` }} data-light={conditions.dark ? "dark" : "lit"}>
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.workspace} style={{ left: `${BENCH_POSITION.left}%`, top: `${BENCH_POSITION.top}%`, width: `${WORKBENCH_WIDTH / 10}%`, aspectRatio: String(WORKBENCH_ASPECT), zIndex: Math.round(BENCH_POSITION.top * 10) }} role="group" aria-label="Worktable">
        <WorkbenchArtwork />{layout.bench.map((t, i) => renderProp(t, i))}
        <span className={styles.zoneTable}>WORKSPACE</span>
      </div>
      {layout.people.map(t => { const spot = layout.pointFor(t.id); return <button key={t.id} className={styles.figure} style={{ ...sceneSize(CHARACTER_SCALE[t.id as SceneCharacter]), margin: 0, left: `${spot.left}%`, top: `${spot.top}%`, zIndex: Math.round(spot.top * 10) }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id}>
        <CastSprite character={t.id as SceneCharacter} />{t.id === "player" && <svg className={styles.companion} viewBox="0 0 1254 1254" aria-hidden="true"><RookSprite x={0} y={0} size={1254} /></svg>}<b>{shortName(t)}</b><small>{t.tags.join(" · ") || (t.id === room.watcher ? t.id === "gary" && world.garyPermission ? "Helping" : "Watching" : "")}</small>
      </button>; })}
      <span className={styles.zoneEntry}>ENTRANCE</span>
      {things.filter(t => t.id === room.torch || t.id === room.door || t.id === "conduit").map(t => renderProp(t))}
      {layout.floor.map(t => { if (hasPaintedProp(t)) return renderProp(t); const spot = layout.pointFor(t.id); return <button key={t.id} className={styles.made} style={{ left: `${spot.left}%`, top: `${spot.top}%`, zIndex: Math.round(spot.top * 10) }} onClick={() => onSelect(t.id)} aria-label={`Inspect ${t.name}`} aria-pressed={selected === t.id} title={t.name}><span aria-hidden="true">◇</span><small>{t.name}</small></button>; })}
      {soundPoint && <div className={styles.soundMark} style={{ left: `${soundPoint.left}%`, top: `${soundPoint.top - 4}%`, zIndex: 1000 }} role="img" aria-label={`Last sound: ${sound?.name ?? "a moved or used-up object"}`}>◎</div>}
      {conditions.fires.map(id => { const t = things.find(t => t.id === id)!; const spot = layout.pointFor(t.id); return <div key={id} className={styles.fireMark} style={{ left: `${spot.left}%`, top: `${spot.top - 4}%`, zIndex: 1000 }} role="img" aria-label={`${t.name}: burning`}><span />{t.name}</div>; })}
    </div>
    <div className={styles.conditions} aria-label="Room conditions"><b>{conditions.dark ? "Dark" : "Lit"}{conditions.smoke ? " · Smoke" : ""}{conditions.braced ? " · Gate braced" : ""}</b><span>{room.goal}</span>{conditions.smoke && <span>A loose fire burns out after {remaining} more {remaining === 1 ? "attempt" : "attempts"}.</span>}</div>
    {!compact && <label className={styles.scenePicker}>Find a person or object
      <select value={selected && things.some(t => t.id === selected) ? selected : ""} onChange={event => { if (event.target.value) onSelect(event.target.value); }}>
        <option value="">Choose something to inspect</option>
        {things.map(t => <option key={t.id} value={t.id}>{t.name} — {sceneLocation(world, t)}</option>)}
      </select>
    </label>}
    {!compact && <div className={styles.roomBottom}>Looking costs nothing. Small belongings and carried items are also in the list.{layout.omitted > 0 && ` ${layout.omitted} more loose ${layout.omitted === 1 ? "object is" : "objects are"} listed here.`}</div>}
  </div>;
}

export function JourneyPortrait({ person }: { person: Thing }) {
  const art = person.id === "gary" ? getEnemyArt(1,1) : person.id === "echo" ? getEnemyArt(3,31) : null;
  const src = art?.src ?? (person.id === "kevin" ? "/characters/merchant-quartermaster-kevin.webp" : person.id === "witness" ? WITNESS_SPRITE : person.id === "milo" ? MILO_PORTRAIT : "/dungeon/adventurer-south.webp");
  const box = person.id === "gary" ? "205 25 330 330" : person.id === "echo" ? "650 45 400 400" : person.id === "kevin" ? "585 85 280 280" : person.id === "witness" ? "440 0 450 450" : person.id === "milo" ? "0 0 1254 1254" : "155 15 195 195";
  return <svg className={styles.portrait} viewBox={box} role="img" aria-label={`Portrait of ${person.name}`}><image href={src} width={art?.width ?? (person.id === "kevin" ? 1672 : person.id === "player" ? 480 : 1254)} height={art?.height ?? (person.id === "kevin" ? 941 : person.id === "player" ? 499 : 1254)} /></svg>;
}
