import { echoKnowledge, type World } from "./engine";
import styles from "./journey.module.css";

export function CrossingArt({ world, onSelect }: { world: World; onSelect?: (id: string) => void }) {
  if (!world.living || world.room !== 1) return null;
  const broken = world.things.find(t=>t.id==="stores-door")!.tags.includes("broken");
  const rope = world.living.links.some(l=>l.target==="stores-door");
  return <button className={styles.crossing} onClick={() => onSelect?.("stores-door")} aria-label="Examine loading ramp"><svg viewBox="0 0 160 90" role="img" aria-label={broken ? "Collapsed loading ramp" : rope ? "Rope secured across the broken ramp" : "Loading ramp repaired with boards"}>
    <path d="m12 12 119-9 24 70L20 86Z" fill="#091110" stroke="#78654c" strokeWidth="4" />
    <path d="m23 14 30-2 7 20-26 10Zm63-5 40-3 9 26-29-10ZM23 68l42-8 8 15-48 9m61-39 46 5 8 19-42 7Z" fill="#72512f" stroke="#a5804c" strokeWidth="3" />
    {!broken && !rope && <g fill="#917044" stroke="#412e1c" strokeWidth="3">{[22,42,62,82,102].map(x=><path key={x} d={`m${x} 12 16-1 19 64-17 2Z`}/>)}</g>}
    {rope && <path d="M14 28q74 55 134 17M12 20q74 55 134 17" fill="none" stroke="#c6a878" strokeWidth="3" />}
  </svg></button>;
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
  const known=echoKnowledge(world);
  if(!known.length)return null;
  return <div className={styles.echoPreparations} aria-label="Echo’s preparations">
    {known.map(kind=><span key={kind} title={counters[kind][1]}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 6 19 17 12 22 5 17 3 6Z" fill="#473f31" stroke="#c6ad76"/><path d={kind==="fire"?"m8 15 4-9 4 9m-8 2h8":kind==="theft"?"M7 11V7q5-8 10 0v4M6 11h12v7H6Z":kind==="restraint"?"M8 5q12 0 6 7T8 20M7 14l10-5":kind==="construction"?"m6 7 12 12M6 19 18 7M6 12h12":"m7 18 10-12M9 17l-4-4"} fill="none" stroke="#e0d1aa" strokeWidth="2"/></svg>
      {counters[kind][0]}</span>)}
  </div>;
}
