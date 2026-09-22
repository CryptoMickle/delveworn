import { useMemo } from "react";
import { captiveLabel, reportTrail, rescueComparisons, rescueMemory } from "./decisions";
import { entityName } from "./identities";
import { entity } from "./world";
import type { Maneuver, Operation, Plan, Run } from "./types";
import styles from "./decisions.module.css";

export function DecisionStart({ run, onPlan, onInspect }: { run: Run; onPlan: (operations: Operation[]) => void; onInspect: (id: string) => void }) {
  const captive = entity(run.room, "captive"), guardian = entity(run.room, "guardian");
  const rescuing = !run.room.solved && captive?.active && !captive.freed && ["rescue", "escort"].includes(run.room.goal);
  if (!rescuing && run.campaign && ["evidence", "story"].includes(run.room.goal)) return null;
  if (!rescuing) return <p>Select a person, object or destination in the room to decide your next action.</p>;
  return <section className={styles.start} aria-label="Choose your first action">
    <span className={styles.eyebrow}>YOUR APPROACH</span><h3>How do we get {captiveLabel(run)} out?</h3>
    <p>Choose an opening. Add more actions before you approve it.</p>
    {guardian?.active && <p className={styles.rule}>{run.room.index >= run.balanceFromRoom ? `${entityName(run.room, guardian).split(" · ")[0]} will chase you when you are visible and strike when close. Darkness and distractions change what the guard can see.` : "This saved room keeps its original guard behaviour. Check the preview before acting."}</p>}
    <div className={styles.openings}>
      {run.room.light && <button onClick={() => onPlan([{ verb: "EXTINGUISH_LIGHT", target: "light" }])}><b>Start with the light</b><span>Shorten sightlines. Uses time, no energy.</span></button>}
      {entity(run.room, "distraction")?.active && <button disabled={run.relic.energy < 2} onClick={() => onPlan([{ verb: "DISTRACT", target: "distraction" }])}><b>Start with a distraction</b><span>Draw the guard away for 6 turns. Costs 2 energy.</span></button>}
      <button onClick={() => onPlan([{ verb: "RELEASE", target: "captive" }])}><b>Go straight to {captiveLabel(run)}</b><span>Save energy. Check the danger along your route.</span></button>
    </div>
    <button className={styles.link} onClick={() => onInspect("guardian")}>Study the guard first</button>
  </section>;
}

export function RescueComparisons({ run, onPlan }: { run: Run; onPlan: (plan: Plan) => void }) {
  const comparisons = useMemo(() => rescueComparisons(run), [run]);
  if (!comparisons.length) return null;
  return <div className={styles.comparisons}><p>These examples all free {captiveLabel(run)} without attacking the guard. Compare the whole rescue from where you stand now.</p>
    {comparisons.map(({ title, plan, forecast }) => <button key={title} onClick={() => onPlan(plan)}>
      <b>{title}</b><span>{forecast.steps.length} turns · Your health {run.player.hp} → {run.player.hp - forecast.healthCost} · Tilly’s energy {run.relic.energy} → {run.relic.energy - forecast.energyCost}</span>
      <small>{forecast.observations.length ? `Seen by: ${forecast.observations.join(", ")}.` : "No one sees the decisive actions."}</small><small>{forecast.reports?.length ? "A report reaches the dungeon during this plan." : "No report is delivered during this plan."}</small><em>Preview this example →</em>
    </button>)}
  </div>;
}

export function RescueFollowUp({ run, canRemember, onRemember, onReuse, onCorrect }: { run: Run; canRemember: boolean; onRemember: () => void; onReuse: (maneuver: Maneuver) => void; onCorrect: (id: string, boundary: Maneuver["boundary"]) => void }) {
  const memory = rescueMemory(run);
  if (!memory || run.relic.misunderstanding || run.relic.pendingChoice || run.activePlan || run.status !== "playing") return null;
  const { maneuver } = memory;
  const thisRoom = memory.rescue.room === run.room.index;
  const optional = ["evidence", "story"].includes(run.room.goal);
  const canAdapt = maneuver && !thisRoom && !entity(run.room, "captive")?.freed && !run.room.solved;
  return <div className={styles.memory} data-testid="rescue-follow-up">
    {canAdapt && <><p>{optional ? `Freeing ${captiveLabel(run)} is optional here. ${run.room.goal === "evidence" ? "This remembered rescue will not complete the room’s record goal." : "The room ends when its conduit closes or a report arrives."}` : `Reuse our rescue for ${captiveLabel(run)}? These are remembered actions, adapted to this room.`}</p><button onClick={() => onReuse(maneuver)}>{optional ? "Preview the optional rescue →" : "Adapt this rescue →"}</button></>}
    <details key={`${memory.rescue.id}-${!!maneuver}`} open={thisRoom} className={styles.memoryDetails}>
      <summary>{maneuver ? `Saved rescue: ${maneuver.name} · review or change its rule` : `Our rescue in chamber ${memory.rescue.room + 1}`}</summary>
      <p>{memory.summary}</p>
      {maneuver ? <><p>I remember the actions as <b>“{maneuver.name}”</b>. {maneuver.boundary === "no-harm" ? "The guard must stay unharmed." : "The captive must go free; this rule allows fighting."}</p>
        {!maneuver.steps.some(s => ["ATTACK", "STORM"].includes(s.verb)) && <label>What must the next plan respect?<select aria-label="Rescue rule to remember" value={maneuver.boundary} onChange={event => onCorrect(maneuver.id, event.target.value as Maneuver["boundary"])}><option value="no-harm">Free the captive without harming the guard</option><option value="free-target">Free the captive; allow fighting if I choose it</option></select></label>}
      </> : thisRoom && canRemember ? <><p>We can remember the actions you actually used and adapt them in another room.</p><button onClick={onRemember}>Remember this rescue →</button></> : <p>You have not saved this rescue as a reusable maneuver.</p>}
      <small>Private between you and Tilly. This does not send a report.</small>
    </details>
  </div>;
}

export function ReportTrail({ run }: { run: Run }) {
  const rows = reportTrail(run);
  return <section className={styles.trail} aria-label="From action to consequence"><h3>Who told the dungeon?</h3><p>Seeing an action and delivering a report are different steps. Tilly’s private lessons are not part of this chain.</p>
    {!rows.length && <p>No hostile witness has seen an action it can report yet.</p>}
    {rows.slice(0, 8).map(row => <article key={row.id}><span className={styles.eyebrow}>CHAMBER {row.room + 1}</span><ol><li><b>{row.actor}</b><span>{row.action}</span></li><li><b>{row.witness} saw it</b></li><li><b>{row.status}</b><span>{row.effect}</span></li></ol></article>)}
    {rows.length > 8 && <small>Showing 8 observations, with evidence behind this room’s defences first. The history below keeps the other traces.</small>}
  </section>;
}
