import type { RescuePreview } from "./types";
import styles from "./mind.module.css";

export function RescuePreviewPanel({ evidence }: { evidence: RescuePreview }) {
  const newlySeen = evidence.witnesses.filter(w => w.newlySeen).map(w => w.name);
  const alreadySeen = evidence.witnesses.filter(w => !w.newlySeen).map(w => w.name);
  const unavailable = evidence.witnesses.filter(w => !w.available).map(w => w.name);
  return <section className={styles.consequence} aria-label="Rescue evidence in this preview">
    <span className={styles.eyebrow}>CHECKED PREVIEW · THE RESCUE</span>
    {newlySeen.length > 0 && <p>Will see the rescue: {newlySeen.join(", ")}.</p>}
    {alreadySeen.length > 0 && <p>Already saw the rescue: {alreadySeen.join(", ")}.</p>}
    {!evidence.witnesses.length && <p>No guard or scribe witnesses this rescue.</p>}
    {unavailable.length > 0 && <p>Cannot report afterwards: {unavailable.join(", ")}.</p>}
    <p>{evidence.deliveredBefore ? "The rescue report was already delivered before this plan." : evidence.deliveredAfter ? "The rescue report will arrive if you execute this plan." : !evidence.witnesses.length ? "There is no witnessed rescue to report." : !evidence.routeOpen ? "The conduit will be closed. The rescue report will not arrive in this plan." : "The dungeon will not have received a report of this rescue when the plan ends."}</p>
  </section>;
}
