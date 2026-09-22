import { COMPONENTS } from "./catalogue";
import { chapterLength, FIRST_EXPEDITION } from "./campaign";
import { entityName } from "./identities";
import { entity } from "./world";
import type { Operation, Run } from "./types";
import styles from "./decisions.module.css";

export function ExpeditionChoices({ run, onPlan }: { run: Run; onPlan: (operations: Operation[], name: string) => void }) {
  if (run.campaign !== FIRST_EXPEDITION || run.room.index >= chapterLength(run) || run.room.escaped || run.status !== "playing") return null;
  if (run.room.goal === "evidence" && run.room.solved) {
    const captive = entity(run.room, "captive");
    if (!captive?.active || captive.freed) return null;
    return <section className={styles.start} aria-label="Nell’s optional rescue">
      <span className={styles.eyebrow}>THE RECORD IS RECOVERED</span><h3>Nell is still here.</h3>
      <p>You can leave with the record now, or free Nell before you go. Her rescue is optional; preview its route and cost before deciding.</p>
      <div className={styles.openings}><button onClick={() => onPlan([{ verb: "RELEASE", target: "captive" }], "Free Nell before leaving")}><b>Plan Nell’s rescue</b><span>The record stays recovered whichever choice you make.</span></button></div>
    </section>;
  }
  if (run.room.solved) return null;
  if (run.room.goal === "evidence") return <section className={styles.start} aria-label="Recover Nell’s record">
    <span className={styles.eyebrow}>THE MISSING RECORD</span><h3>The seal is the goal. Nell is a choice.</h3>
    <p>The seal beside Nell contains the missing record. Read it to complete this room. You can also free Nell, even though the record alone opens your way forward.</p>
    <div className={styles.openings}>
      <button onClick={() => onPlan([{ verb: "REVEAL_EVIDENCE", target: "evidence" }], "Recover the missing record")}><b>Reach and read the seal</b><span>Preview the route and any danger along the way.</span></button>
      {!entity(run.room, "captive")?.freed && <button onClick={() => onPlan([{ verb: "RELEASE", target: "captive" }], "Free Nell first")}><b>Free Nell first</b><span>A rescue you choose, beyond the room’s requirement.</span></button>}
      {run.room.light && <button onClick={() => onPlan([{ verb: "EXTINGUISH_LIGHT", target: "light" }], "Create darkness")}><b>Create darkness first</b><span>Shorten the guard’s and witness’s sightlines.</span></button>}
    </div>
  </section>;
  const reporter = run.room.entities.find(e => e.active && ["observer", "guardian"].includes(e.role) && run.observations.some(o => o.room === run.room.index && o.observer === `${run.room.index}:${e.id}`));
  if (run.room.goal === "story") return <section className={styles.start} aria-label="Choose the report’s fate">
    <span className={styles.eyebrow}>WHO GETS TO TELL IT?</span><h3>Close the route, or choose what is seen.</h3>
    <p>This room ends when you close its conduit or a report arrives. A witness needs to see a real action before it has anything to report. Already delivered reports remain.</p>
    <div className={styles.openings}>
      <button disabled={run.relic.energy < 2} onClick={() => onPlan([{ verb: "INTERRUPT_REPORT", target: "relay" }], "Close the report route")}><b>Close this report route</b><span>Costs 2 energy plus the time to reach it.</span></button>
      {entity(run.room, "guardian")?.active && <button disabled={run.relic.energy < 4} onClick={() => onPlan([{ verb: "STORM", target: "guardian" }], "Let them see Storm")}><b>Let them see Storm</b><span>Spend 4 energy on a real attack. Check who will see it.</span></button>}
      <button disabled={!reporter} onClick={() => reporter && onPlan([{ verb: "REPORT", target: reporter.id }, { verb: "WAIT" }], "Let the witness report")}><b>{reporter ? `Let ${entityName(run.room, reporter).split(" · ")[0]} report` : "No observed action to report yet"}</b><span>Only actions it has actually seen can travel onward.</span></button>
    </div>
  </section>;
  return null;
}

export function ExpeditionEnding({ run }: { run: Run }) {
  if (run.campaign !== FIRST_EXPEDITION || run.room.index !== chapterLength(run) - 1 || !run.room.solved || run.room.escaped || !run.echoes) return null;
  const rescues = new Set(run.facts.filter(f => f.kind === "release").map(f => f.room));
  const reports = run.reports.filter(r => r.delivered !== null && !r.intercepted);
  const reportingRooms = new Set(reports.map(r => r.room)).size;
  return <section className={styles.ending} aria-label="Your expedition’s conclusion">
    <span className={styles.eyebrow}>SIX ROOMS · YOUR FIRST EXPEDITION COMPLETE</span><h3>You reached the other side of its story.</h3>
    <p>You freed someone in {rescues.size} of six rooms. {reports.length ? `${reports.length} ${reports.length === 1 ? "report" : "reports"} reached the dungeon from ${reportingRooms} ${reportingRooms === 1 ? "room" : "rooms"}.` : "No witness reports reached the dungeon."} Your private lessons stayed with Tilly.</p>
    {run.room.components.length ? <><p>The Echo prepared these defences from delivered reports:</p><ul>{run.room.components.map(component => <li key={component.id}><b>{COMPONENTS[component.id].name}</b> · reports from chambers {[...new Set(component.sources.flatMap(id => { const report = reports.find(r => r.id === id); return report ? [report.room + 1] : []; }))].join(", ")}</li>)}</ul></> : <p>It lacked enough consistent evidence from different rooms to build a specialised defence.</p>}
    <p>You can stop here; your expedition is saved. The stairs continue into changing rooms if you want to go deeper.</p>
  </section>;
}
