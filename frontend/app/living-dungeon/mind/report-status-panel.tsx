import { COMPONENTS } from "./catalogue";
import { reportingStatus } from "./report-status";
import type { Run } from "./types";
import styles from "./decisions.module.css";

export function ReportStatusPanel({ run, onTrace, onRead }: { run: Run; onTrace: () => void; onRead?: () => void }) {
  const status = reportingStatus(run);
  if (!status.visible) return null;
  return <section className={styles.reportStatus} aria-label="Report status" data-testid="report-status">
    <span className={styles.eyebrow}>WHAT REACHES THE DUNGEON</span><h3>{status.title}</h3>
    <p>{!status.routeOpen ? `This conduit cannot carry more reports.${status.delivered ? " Already delivered reports remain known." : " No reports have reached the dungeon."}` : status.pending ? "A report exists, but has not arrived. The witness still needs to reach the conduit; waiting alone may not be enough." : status.unreceived ? "Someone saw a meaningful action. Seeing it does not mean the dungeon knows it yet." : status.currentDelivered ? `${status.currentDelivered} ${status.currentDelivered === 1 ? "report from this room has" : "reports from this room have"} arrived. Closing the conduit now cannot recall them.` : "A witness must see a meaningful action before it has a story to send. Walking alone is not a report."}</p>
    {status.witnesses.length > 0 && <p><b>Witnesses:</b> {status.witnesses.map(w => w.name).join(", ")}.</p>}
    {status.exitMayReport && <p className={styles.departure}>Leaving this room with the conduit open lets surviving witnesses report what they saw.</p>}
    <details onToggle={event => { if (event.currentTarget.open) onRead?.(); }}><summary>Witnesses and Echo’s evidence</summary>
      {status.witnesses.map(w => <p key={w.id}><b>{w.name} · {w.status}</b><br />{w.observations} {w.observations === 1 ? "action seen" : "actions seen"} · {w.delivered} {w.delivered === 1 ? "report delivered" : "reports delivered"}{w.delay > 0 && w.delay < 100 ? `. At least ${w.delay} more ${w.delay === 1 ? "turn" : "turns"} before reporting can resume; travel may take longer.` : "."}</p>)}
      <h4>What Echo can learn</h4>
      {!status.evidence.length ? <p>No delivered reports support a theory about you. Tilly’s private lessons do not count.</p> : status.evidence.map(e => <p key={e.claim}><b>“{e.story}”</b><br />{e.reports} {e.reports === 1 ? "report" : "reports"} from {e.rooms.length} {e.rooms.length === 1 ? "independent room" : "independent rooms"} (chambers {e.rooms.join(", ")}). {e.possibleDefence ? `With the evidence available now, a future Echo could build ${COMPONENTS[e.possibleDefence].name}.` : e.rooms.length < 2 ? "One room is not enough for a specialised defence, even with repeated reports." : "The current mix of evidence does not select a specialised defence for this theory."}</p>)}
      {run.room.family === "echo" && <><h4>This Echo’s actual defences</h4>{status.defences.length ? status.defences.map(d => <p key={d.name}>{d.name} · reports from chambers {d.rooms.join(", ")}.</p>) : <p>This Echo has no specialised defence built from reports.</p>}<p>Its defences were chosen when you entered. A new report does not rebuild this Echo.</p></>}
      <button className={styles.link} onClick={onTrace}>Follow the evidence: action → witness → report</button>
    </details>
  </section>;
}
