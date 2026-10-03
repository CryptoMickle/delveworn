import { echoKnowledge, type World } from "./engine";
import {echoReserveView} from "./echo-reserve";
import {LoadingRampArtwork} from "./painted-props";
import styles from "./journey.module.css";

export function CrossingArt({ world, onSelect }: { world: World; onSelect?: (id: string) => void }) {
  if (!world.living || world.room !== 1) return null;
  return <button className={styles.crossing} data-scene-target="stores-door" onClick={() => onSelect?.("stores-door")} aria-label="Examine loading ramp"><LoadingRampArtwork world={world}/></button>;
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
