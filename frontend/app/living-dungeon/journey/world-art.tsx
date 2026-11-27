import Image from "next/image";
import { echoKnowledge, type Thing, type World } from "./engine";
import { isBridgeMaterial } from "./discovery-rules";
import { RIVER_BRIDGE_ASSET, RIVER_BRIDGE_IMAGE } from "./discovery-scene";
import {echoReserveView} from "./echo-reserve";
import {LoadingRampArtwork} from "./painted-props";
import styles from "./journey.module.css";

export function CrossingArt({ world, onSelect }: { world: World; onSelect?: (id: string) => void }) {
  if (!world.living || world.room !== 1) return null;
  return <button className={styles.crossing} data-scene-target="stores-door" onClick={() => onSelect?.("stores-door")} aria-label="Examine loading ramp"><LoadingRampArtwork world={world}/></button>;
}

export function RiverSupportArt({ supports }: { supports: Thing[] }) {
  const deck = supports.some(isBridgeMaterial);
  const names = supports.map(support => support.name).join(" and ");
  return <span className={styles.riverSupport} data-river-support={deck ? "deck" : "line"}
    role="img" aria-label={`${names} secured across the river`}>
    {deck ? <Image src={RIVER_BRIDGE_ASSET} width={RIVER_BRIDGE_IMAGE.width} height={RIVER_BRIDGE_IMAGE.height}
      alt="" sizes="(max-width: 700px) 40vw, 420px" /> : <span className={styles.riverLine} aria-hidden="true" />}
  </span>;
}
const counters = {
  fire: ["Smoke-proof", "Smoke no longer conceals you from Echo."],
  construction: ["Screen breaker", "A carried barrier will not absorb Echo’s blows."],
  restraint: ["Rope wary", "Echo is harder to restrain."],
  theft: ["Close watch", "Echo guards his belongings more closely."],
  violence: ["Ready stance", "Echo anticipates strikes and disarms."],
};
export function EchoPreparations({world}:{world:World}) {
  if(world.room!==3)return null;
  const known=echoKnowledge(world),reserve=echoReserveView(world);
  if(!known.length)return null;
  return <div className={styles.echoPreparations} data-room-landmark="echo-preparations" aria-label="Echo’s preparations">
    {known.map(kind=><span key={kind} title={kind==="fire"&&reserve?reserve.detail:counters[kind][1]}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 6 19 17 12 22 5 17 3 6Z" fill="#473f31" stroke="#c6ad76"/><path d={kind==="fire"?"m8 15 4-9 4 9m-8 2h8":kind==="theft"?"M7 11V7q5-8 10 0v4M6 11h12v7H6Z":kind==="restraint"?"M8 5q12 0 6 7T8 20M7 14l10-5":kind==="construction"?"m6 7 12 12M6 19 18 7M6 12h12":"m7 18 10-12M9 17l-4-4"} fill="none" stroke="#e0d1aa" strokeWidth="2"/></svg>
      {kind==="fire"&&reserve?reserve.label:counters[kind][0]}</span>)}
  </div>;
}

/** Short, factual state remains visible beside the painting on small screens. */
export function DiscoveryStatus({world}:{world:World}) {
  if (!world.discovery) return null;
  const local=(id:string)=>world.things.find(t=>t.id===id);
  const text=world.room===0 ? "The stairs, cracked wall and carved mouth offer other ways to explore."
    : world.room===12 ? `Password chest: ${local("password-chest")?.tags.includes("open") ? "open · its belongings can be collected" : "locked · a clue is somewhere in this room"}.`
    : world.room===13 ? `${world.discovery.riverSide==="bank" ? "On dry land" : "On the ledge"} · Crocodiles ${world.discovery.crocodilesDistracted ? "distracted" : "watching the water"} · Wildebeest ${world.discovery.riding ? "carrying you" : world.discovery.wildebeestSettled ? "settled" : "restless"}.`
    : world.room===14 ? local("hidden-court-door")?.tags.includes("open") ? "The hidden doorway is open. It leads to a court beyond the passage." : "There is a seam in the wall. Look closely at the carved inscription."
    : world.room===15 ? world.discovery.crown ? `The court recognises you as guest ${world.discovery.crown}. Your promise still matters.` : "Meet the rulers. Real consent earns recognition in their court."
    : null;
  return text ? <p className={styles.deepStatus} role="status" data-discovery-status={world.room}>{text}</p> : null;
}

export function DiscoveryScenery({world}:{world:World}) {
  if (!world.discovery || world.room !== 15) return null;
  return <span className={styles.courtThrone} aria-hidden="true" data-discovery-scenery="throne"><Image src="/living-dungeon/discovery/throne-v1.webp" width={1145} height={1374} alt="" sizes="(max-width: 760px) 18vw, 180px" /></span>;
}
