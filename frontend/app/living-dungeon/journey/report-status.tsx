"use client";
import type { World } from "./engine";
import { carriedReports, type ReportCourier } from "./report-delivery";
import styles from "./journey.module.css";
const phases: Record<ReportCourier["phase"], string> = {
  queued:"Waiting to be carried", walking:"Witness is carrying it", ready:"Delivery next turn", blocked:"Route blocked",
  distracted:"Witness distracted", fighting:"Fight delays delivery", stopped:"Delivery stopped", delivered:"Waiting to be carried",
  returning:"Waiting to be carried", watching:"Waiting to be carried",
};
export function ReportStatus({world,onSelect,onWait,disabled}:{world:World;onSelect:(id:string)=>void;onWait?:()=>void;disabled:boolean}) {
  const reports=carriedReports(world),courier=world.courier;
  if(world.room!==2||!courier||!reports.length)return null;
  return <section className={styles.courierStatus} aria-label="Report delivery" data-urgent={courier.phase==="ready"||undefined}>
    <details>
      <summary><span role="status"><b>{reports.length===1?"Report pending":`${reports.length} reports pending`}</b><span>{phases[courier.phase]}</span></span><span className={styles.reportToggle}>Details <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg></span></summary>
      <div className={styles.reportDetails}><p>{courier.message}</p><p className={styles.small}>Echo learns this only after delivery. Close the conduit, distract the Witness or block the route.</p><div><button onClick={()=>onSelect("witness")}>Inspect the Witness</button>{onWait&&<button disabled={disabled} onClick={onWait}>Wait and watch</button>}</div></div>
    </details>
  </section>;
}
