import type { World } from "./engine";
import { carriedReports, courierRoute } from "./report-delivery";
import styles from "./journey.module.css";

/** The planned route belongs to the floor; the scroll belongs to the moving actor. */
export function ReportCourierArt({world}:{world:World}) {
  const route=courierRoute(world);
  if(!route||route.length<2)return null;
  return <svg className={styles.reportCourierArt} viewBox="0 0 1000 667" aria-hidden="true"><path d={route.map((p,i)=>`${i?"L":"M"}${p.left*10} ${p.top*6.67}`).join(" ")} fill="none" stroke="#d0b1ed" strokeWidth="2" strokeDasharray="5 8" opacity=".7"/></svg>;
}
export function CarriedReport({world}:{world:World}) {
  if(world.room!==2||!world.courier||!carriedReports(world).length)return null;
  return <svg className={styles.carriedReport} viewBox="-20 -20 40 40" role="img" aria-label="The Witness carries an undelivered report" data-courier-phase={world.courier.phase}>
    <g transform="rotate(12)"><path d="M-11-12H9V12H-11Z" fill="#bda67d" stroke="#544433" strokeWidth="2"/><path d="M-11-12Q-17-12-17-7H7Q7-12 9-12M-11 12Q-11 16-7 16H12Q17 16 16 10H-7Q-7 16-11 12" fill="#e3cfa2" stroke="#544433" strokeWidth="2"/><path d="M-7-3H5M-7 2H5" stroke="#76664e" strokeWidth="1.6"/><circle cy="7" r="3" fill="#866494"/></g>
  </svg>;
}
